import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { getSessionUser } from "@/lib/session";

const globalForPg = globalThis as unknown as { __rekapBulananPgPool?: Pool };

function getPgPool(): Pool {
  if (!globalForPg.__rekapBulananPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    globalForPg.__rekapBulananPgPool = new Pool({ connectionString });
  }
  return globalForPg.__rekapBulananPgPool;
}

export async function GET(request: NextRequest) {
  const pool = getPgPool();

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const year = Number(searchParams.get("year") ?? "2026") || 2026;
    const month = Math.min(
      12,
      Math.max(1, Number(searchParams.get("month") ?? "11") || 11),
    );

    const yearRes = await pool.query<{ id: number; year: number }>(
      `SELECT id, year
       FROM budget_years
       WHERE year = $1
       ORDER BY "isActive" DESC, id DESC
       LIMIT 1`,
      [year],
    );

    const budgetYear = yearRes.rows[0];
    if (!budgetYear) {
      return NextResponse.json({
        year,
        month,
        rows: [],
      });
    }

    // Menggunakan COALESCE(j."updatedAt", j."createdAt") sebagai fallback tanggal realisasi
    // jika tabel jobs belum punya kolom tanggal PR/PO/RID khusus di query ini.
    const rowsRes = await pool.query<{
      allocationId: number;
      code: string;
      slug: string;
      name: string;
      paguTahunan: string;
      bulanIni: string;
      kumulatif: string;
    }>(
      `
      SELECT
        ba.id AS "allocationId",
        bp.code,
        bp.slug,
        bp.name,
        COALESCE(ba."paguAmount", 0)::text AS "paguTahunan",
        COALESCE(agg.bulan_ini, 0)::text AS "bulanIni",
        COALESCE(agg.kumulatif, 0)::text AS "kumulatif"
      FROM budget_allocations ba
      JOIN budget_posts bp ON bp.id = ba."budgetPostId"
      LEFT JOIN LATERAL (
        SELECT
          COALESCE(SUM(
            CASE
              WHEN EXTRACT(MONTH FROM COALESCE(j."updatedAt", j."createdAt")) = $2
                AND EXTRACT(YEAR FROM COALESCE(j."updatedAt", j."createdAt")) = $3
              THEN jbs.amount
              ELSE 0
            END
          ), 0) AS bulan_ini,
          COALESCE(SUM(
            CASE
              WHEN EXTRACT(MONTH FROM COALESCE(j."updatedAt", j."createdAt")) <= $2
                AND EXTRACT(YEAR FROM COALESCE(j."updatedAt", j."createdAt")) = $3
              THEN jbs.amount
              ELSE 0
            END
          ), 0) AS kumulatif
        FROM job_budget_sources jbs
        JOIN jobs j ON j.id = jbs."jobId"
        WHERE jbs."budgetAllocationId" = ba.id
          AND jbs."isActive" = true
          AND j."budgetYearId" = $1
          AND j.status <> 'CANCELLED'
      ) agg ON true
      WHERE ba."budgetYearId" = $1
        AND ba."isActive" = true
        AND bp."isActive" = true
      ORDER BY COALESCE(bp."sortOrder", ba.id) ASC, bp.name ASC
      `,
      [budgetYear.id, month, budgetYear.year],
    );

    return NextResponse.json({
      year: budgetYear.year,
      month,
      rows: rowsRes.rows.map((r) => ({
        allocationId: r.allocationId,
        code: r.code,
        slug: r.slug,
        name: r.name,
        paguTahunan: Number(r.paguTahunan) || 0,
        bulanIni: Number(r.bulanIni) || 0,
        kumulatif: Number(r.kumulatif) || 0,
      })),
    });
  } catch (error) {
    console.error("Gagal memuat GET /api/user/rekap-bulanan:", error);
    return NextResponse.json(
      { error: "Gagal memuat rekap bulanan dari database." },
      { status: 500 },
    );
  }
}