import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { getSessionUser } from "../../../lib/session";

const globalForPg = globalThis as unknown as { __userAnggaranPgPool?: Pool };

function getPgPool(): Pool {
  if (!globalForPg.__userAnggaranPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    globalForPg.__userAnggaranPgPool = new Pool({ connectionString });
  }
  return globalForPg.__userAnggaranPgPool;
}

export async function GET(request: NextRequest) {
  const pool = getPgPool();

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const yearParam = Number(searchParams.get("year"));
    const queryText = (searchParams.get("q") ?? "").trim().toLowerCase();

    const yearsRes = await pool.query<{ id: number; year: number; isActive: boolean }>(
      `SELECT id, year, "isActive" FROM budget_years ORDER BY year DESC`
    );

    const activeYear =
      yearsRes.rows.find((y) => y.year === yearParam) ??
      yearsRes.rows.find((y) => y.isActive) ??
      yearsRes.rows[0];

    if (!activeYear) {
      return NextResponse.json({
        year: Number.isFinite(yearParam) && yearParam > 0 ? yearParam : 2026,
        availableYears: [],
        totalPagu: 0,
        totalRealisasi: 0,
        serapanPercent: 0,
        items: [],
      });
    }

    // Realisasi dihitung dari alokasi job aktif/non-batal per pos pada tahun anggaran terpilih.
    // Jika kamu punya tabel khusus realisasi/RID per pos, ganti subquery realisasi sesuai skema.
    const rowsRes = await pool.query<{
      allocationId: number;
      budgetPostId: number;
      code: string;
      slug: string;
      name: string;
      paguAmount: string;
      realisasiAmount: string;
      sortOrder: number;
    }>(
      `
      SELECT
        ba.id AS "allocationId",
        bp.id AS "budgetPostId",
        bp.code,
        bp.slug,
        bp.name,
        COALESCE(ba."paguAmount", 0)::text AS "paguAmount",
        COALESCE(realisasi.total, 0)::text AS "realisasiAmount",
        COALESCE(bp."sortOrder", ba.id) AS "sortOrder"
      FROM budget_allocations ba
      JOIN budget_posts bp ON bp.id = ba."budgetPostId"
      LEFT JOIN LATERAL (
        SELECT COALESCE(SUM(jbs.amount), 0) AS total
        FROM job_budget_sources jbs
        JOIN jobs j ON j.id = jbs."jobId"
        WHERE jbs."budgetAllocationId" = ba.id
          AND jbs."isActive" = true
          AND j."budgetYearId" = $1
          AND j.status <> 'CANCELLED'
      ) realisasi ON true
      WHERE ba."budgetYearId" = $1
        AND ba."isActive" = true
        AND bp."isActive" = true
      ORDER BY "sortOrder" ASC, bp.name ASC
      `,
      [activeYear.id]
    );

    const allItems = rowsRes.rows.map((r) => {
      const pagu = Number(r.paguAmount) || 0;
      const realisasi = Number(r.realisasiAmount) || 0;
      return {
        allocationId: r.allocationId,
        budgetPostId: r.budgetPostId,
        code: r.code,
        slug: r.slug,
        name: r.name,
        pagu,
        realisasi,
        serapanPercent: pagu > 0 ? (realisasi / pagu) * 100 : 0,
      };
    });

    const totalPaguAll = allItems.reduce((sum, item) => sum + item.pagu, 0);
    const totalRealisasiAll = allItems.reduce((sum, item) => sum + item.realisasi, 0);

    const filteredItems = (
      queryText
        ? allItems.filter(
            (item) =>
              item.name.toLowerCase().includes(queryText) ||
              item.code.toLowerCase().includes(queryText)
          )
        : allItems
    ).map((item) => ({
      ...item,
      proporsiPercent: totalPaguAll > 0 ? (item.pagu / totalPaguAll) * 100 : 0,
    }));

    return NextResponse.json({
      year: activeYear.year,
      availableYears: yearsRes.rows.map((y) => y.year),
      totalPagu: totalPaguAll,
      totalRealisasi: totalRealisasiAll,
      serapanPercent:
        totalPaguAll > 0 ? (totalRealisasiAll / totalPaguAll) * 100 : 0,
      items: filteredItems,
    });
  } catch (error) {
    console.error("Gagal memuat GET /api/user/anggaran:", error);
    return NextResponse.json(
      { error: "Gagal memuat data alokasi anggaran dari database." },
      { status: 500 }
    );
  }
}