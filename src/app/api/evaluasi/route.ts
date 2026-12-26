import { NextRequest, NextResponse } from "next/server";
import { Pool } from "pg";
import { getSessionUser } from "@/lib/session";

const globalForPg = globalThis as unknown as { __evaluasiPgPool?: Pool };

function getPgPool(): Pool {
  if (!globalForPg.__evaluasiPgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    globalForPg.__evaluasiPgPool = new Pool({ connectionString });
  }
  return globalForPg.__evaluasiPgPool;
}

function normalizeStageLabel(rawStage: string | null): string {
  const value = (rawStage ?? "PR").trim().toUpperCase();
  if (!value || value === "DRAFT") return "PR";
  return value;
}

function buildTindakLanjut(stage: string, persen: number): string {
  const normalized = stage.toUpperCase();
  if (normalized.includes("INVOICE") || normalized.includes("RID")) {
    return "Tahap akhir tercatat; lakukan verifikasi realisasi dan tutup pekerjaan.";
  }
  if (normalized.includes("PO")) {
    return "Siapkan dokumen RID sebagai tahap realisasi akhir.";
  }
  if (normalized.includes("PR")) {
    if (persen < 50) {
      return "Prioritaskan percepatan PR dan cek kelengkapan dokumen.";
    }
    return "Cek kelengkapan PR sebelum memulai proses PO.";
  }
  return persen < 50
    ? "Percepat dokumen dan tindak lanjuti status pekerjaan."
    : "Monitor progres dan pastikan dokumen final lengkap.";
}

export async function GET(request: NextRequest) {
  const pool = getPgPool();

  try {
    const sessionUser = await getSessionUser();
    if (!sessionUser) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const periode = request.nextUrl.searchParams.get("periode") ?? "2026-11";
    const [yearStr, monthStr] = periode.split("-");
    const year = Number(yearStr) || 2026;
    const month = Math.min(12, Math.max(1, Number(monthStr) || 11));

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
        periode: `${year}-${String(month).padStart(2, "0")}`,
        totalPagu: 0,
        totalRealisasi: 0,
        saving: 0,
        foundAvailable: 0,
        historis: [],
        prioritas: null,
        tindakLanjut: [],
      });
    }

    const rowsRes = await pool.query<{
      allocationId: number;
      code: string;
      slug: string;
      name: string;
      paguAmount: string;
      realisasiKumulatif: string;
      realisasiPeriode: string;
      latestStage: string | null;
      poAmount: string;
      ridAmount: string;
      jobCount: string;
      completedJobCount: string;
    }>(
      `
      SELECT
        ba.id AS "allocationId",
        bp.code,
        bp.slug,
        bp.name,
        COALESCE(ba."paguAmount", 0)::text AS "paguAmount",
        COALESCE(agg.kumulatif, 0)::text AS "realisasiKumulatif",
        COALESCE(agg.periode_ini, 0)::text AS "realisasiPeriode",
        COALESCE(agg.latest_stage, 'PR') AS "latestStage",
        COALESCE(agg.po_amount, 0)::text AS "poAmount",
        COALESCE(agg.rid_amount, 0)::text AS "ridAmount",
        COALESCE(agg.job_count, 0)::text AS "jobCount",
        COALESCE(agg.completed_job_count, 0)::text AS "completedJobCount"
      FROM budget_allocations ba
      JOIN budget_posts bp ON bp.id = ba."budgetPostId"
      JOIN budget_years by_year ON by_year.id = ba."budgetYearId"
      LEFT JOIN LATERAL (
        SELECT
          SUM(
            CASE
              WHEN COALESCE(j."updatedAt", j."createdAt") IS NULL
                OR COALESCE(j."updatedAt", j."createdAt") < (make_date(by_year.year, $2, 1) + INTERVAL '1 month')
              THEN
                CASE
                  WHEN rid.amount IS NOT NULL THEN rid.amount
                  WHEN po.amount IS NOT NULL THEN po.amount
                  ELSE pr.amount
                END * jbs.amount / NULLIF(j."targetAmount", 0)
              ELSE 0
            END
          ) AS kumulatif,
          SUM(
            CASE
              WHEN COALESCE(j."updatedAt", j."createdAt") >= make_date(by_year.year, $2, 1)
                AND COALESCE(j."updatedAt", j."createdAt") < (make_date(by_year.year, $2, 1) + INTERVAL '1 month')
              THEN
                CASE
                  WHEN rid.amount IS NOT NULL THEN rid.amount
                  WHEN po.amount IS NOT NULL THEN po.amount
                  ELSE pr.amount
                END * jbs.amount / NULLIF(j."targetAmount", 0)
              ELSE 0
            END
          ) AS periode_ini,
          SUM(po.amount * jbs.amount / NULLIF(j."targetAmount", 0)) AS po_amount,
          SUM(rid.amount * jbs.amount / NULLIF(j."targetAmount", 0)) AS rid_amount,
          COUNT(DISTINCT j.id) AS job_count,
          COUNT(DISTINCT j.id) FILTER (WHERE j.status = 'COMPLETED') AS completed_job_count,
          (
            ARRAY_AGG(progress."stageLabel" ORDER BY progress."createdAt" DESC, progress.id DESC)
          )[1] AS latest_stage
        FROM job_budget_sources jbs
        JOIN jobs j ON j.id = jbs."jobId"
        LEFT JOIN pr_documents pr ON pr."jobId" = j.id
        LEFT JOIN LATERAL (
          SELECT po.amount, po.id
          FROM po_documents po
          WHERE po."jobId" = j.id
          ORDER BY po."createdAt" DESC, po.id DESC
          LIMIT 1
        ) po ON true
        LEFT JOIN LATERAL (
          SELECT ri.amount
          FROM rid_documents ri
          WHERE ri."poDocumentId" = po.id
          ORDER BY ri."createdAt" DESC, ri.id DESC
          LIMIT 1
        ) rid ON true
        LEFT JOIN LATERAL (
          SELECT pu."stageLabel", pu."createdAt", pu.id
          FROM job_progress_updates pu
          WHERE pu."jobId" = j.id
          ORDER BY pu."createdAt" DESC, pu.id DESC
          LIMIT 1
        ) progress ON true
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
      [budgetYear.id, month],
    );

    const parsed = rowsRes.rows.map((r) => {
      const pagu = Number(r.paguAmount) || 0;
      const kumulatif = Number(r.realisasiKumulatif) || 0;
      const periodeIni = Number(r.realisasiPeriode) || 0;
      const poAmount = Number(r.poAmount) || 0;
      const ridAmount = Number(r.ridAmount) || 0;
      const jobCount = Number(r.jobCount) || 0;
      const completedJobCount = Number(r.completedJobCount) || 0;
      const persen = pagu > 0 ? Math.round((kumulatif / pagu) * 100) : 0;
      const tahapSaatIni = normalizeStageLabel(r.latestStage);

      return {
        allocationId: r.allocationId,
        code: r.code,
        slug: r.slug,
        name: r.name,
        pagu,
        kumulatif,
        periodeIni,
        persen,
        tahapSaatIni,
        poAmount,
        ridAmount,
        jobCount,
        completedJobCount,
        tindakLanjut: buildTindakLanjut(tahapSaatIni, persen),
      };
    });

    const totalPagu = parsed.reduce((sum, item) => sum + item.pagu, 0);
    const totalRealisasi = parsed.reduce(
      (sum, item) => sum + item.kumulatif,
      0,
    );
    const saving = Math.max(0, totalPagu - totalRealisasi);
    const totalPo = parsed.reduce((sum, item) => sum + item.poAmount, 0);
    const totalRid = parsed.reduce((sum, item) => sum + item.ridAmount, 0);
    const foundAvailable = Math.max(0, totalPo - totalRid);
    const jobCount = parsed.reduce((sum, item) => sum + item.jobCount, 0);
    const completedJobCount = parsed.reduce(
      (sum, item) => sum + item.completedJobCount,
      0,
    );
    const serapanPercent =
      totalPagu > 0 ? (totalRealisasi / totalPagu) * 100 : 0;
    const posCount = parsed.length;

    const lowest = [...parsed].sort((a, b) => a.persen - b.persen)[0] ?? null;

    return NextResponse.json({
      periode: `${budgetYear.year}-${String(month).padStart(2, "0")}`,
      totalPagu,
      totalRealisasi,
      saving,
      foundAvailable,
      serapanPercent,
      jobCount,
      completedJobCount,
      posCount,
      historis: parsed.map((item) => ({
        slug: item.slug,
        name: item.name,
        persen: item.persen,
      })),
      prioritas: lowest
        ? {
            badge: "Serapan terendah",
            title: lowest.name,
            description: `Serapan ${lowest.persen}%, terendah di antara pos aktif. ${lowest.tindakLanjut}`,
            href: `/user/pos/${lowest.slug}`,
          }
        : null,
      tindakLanjut: parsed.map((item) => ({
        slug: item.slug,
        name: item.name,
        realisasi: item.periodeIni,
        tahapSaatIni: item.tahapSaatIni,
        tindakLanjut: item.tindakLanjut,
        pagu: item.pagu,
        persen: item.persen,
        jobCount: item.jobCount,
        completedJobCount: item.completedJobCount,
      })),
    });
  } catch (error) {
    console.error("Gagal memuat GET /api/user/evaluasi:", error);
    const message =
      error instanceof Error ? error.message : "Unknown database error";
    return NextResponse.json(
      {
        error: "Gagal memuat data evaluasi dari database.",
        ...(process.env.NODE_ENV !== "production" ? { detail: message } : {}),
      },
      { status: 500 },
    );
  }
}