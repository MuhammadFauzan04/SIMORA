import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Pool } from "pg";
import { getSessionUser } from "@/lib/session";
import { DashboardShell } from "@/components/dashboard-shell";

interface RekapPos {
  id: number;
  code: string;
  slug: string;
  name: string;
  pagu: number;
  alokasi: number;
  realisasi: number;
  serapanBadgeClass: string;
}

const SERAPAN_BADGE_CLASSES = [
  "bg-sky-50 text-sky-700",
  "bg-sky-50 text-sky-700",
  "bg-indigo-50 text-indigo-700",
  "bg-sky-50 text-sky-700",
];

const globalForPg = globalThis as unknown as { __userLaporanPagePgPool?: Pool };

function getPgPool(): Pool {
  if (!globalForPg.__userLaporanPagePgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    globalForPg.__userLaporanPagePgPool = new Pool({ connectionString });
  }
  return globalForPg.__userLaporanPagePgPool;
}

function formatRupiahCompact(amount: number) {
  if (Math.abs(amount) >= 1_000_000_000) {
    return `Rp ${(amount / 1_000_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} M`;
  }
  if (Math.abs(amount) >= 1_000_000) {
    return `Rp ${(amount / 1_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} jt`;
  }
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

function formatPersen(part: number, total: number, decimals = 0) {
  if (total <= 0) return "0%";
  const pct = (part / total) * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

async function loadRekapFromDb(year = 2026): Promise<{
  year: number;
  items: RekapPos[];
}> {
  const pool = getPgPool();

  const yearRes = await pool.query<{ id: number; year: number }>(
    `SELECT id, year
     FROM budget_years
     WHERE year = $1
     ORDER BY "isActive" DESC, id DESC
     LIMIT 1`,
    [year]
  );

  const budgetYear = yearRes.rows[0];
  if (!budgetYear) {
    return { year, items: [] };
  }

  const rowsRes = await pool.query<{
    allocationId: number;
    code: string;
    slug: string;
    name: string;
    paguAmount: string;
    realisasiAmount: string;
  }>(
    `
    SELECT
      ba.id AS "allocationId",
      bp.code,
      bp.slug,
      bp.name,
      COALESCE(ba."paguAmount", 0)::text AS "paguAmount",
      COALESCE(realisasi.total, 0)::text AS "realisasiAmount"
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
    ORDER BY COALESCE(bp."sortOrder", ba.id) ASC, bp.name ASC
    `,
    [budgetYear.id]
  );

  const items: RekapPos[] = rowsRes.rows.map((row, idx) => {
    const pagu = Number(row.paguAmount) || 0;
    const realisasi = Number(row.realisasiAmount) || 0;
    return {
      id: row.allocationId,
      code: row.code,
      slug: row.slug,
      name: row.name,
      pagu,
      alokasi: pagu,
      realisasi,
      serapanBadgeClass:
        SERAPAN_BADGE_CLASSES[idx % SERAPAN_BADGE_CLASSES.length],
    };
  });

  return { year: budgetYear.year, items };
}

export default async function LaporanPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "SUPER_ADMIN") redirect("/super-admin");

  let dbError: string | null = null;
  let rekapData: { year: number; items: RekapPos[] } = {
    year: 2026,
    items: [],
  };

  try {
    rekapData = await loadRekapFromDb(2026);
  } catch {
    dbError = "Gagal memuat rekap anggaran & realisasi dari database.";
  }

  const { year, items: rekapPos } = rekapData;

  const totalPagu = rekapPos.reduce((sum, item) => sum + item.pagu, 0);
  const totalAlokasi = rekapPos.reduce((sum, item) => sum + item.alokasi, 0);
  const totalRealisasi = rekapPos.reduce(
    (sum, item) => sum + item.realisasi,
    0,
  );
  const totalSisa = totalPagu - totalRealisasi;
  const persenTeralokasi =
    totalPagu > 0 ? Math.round((totalAlokasi / totalPagu) * 100) : 0;

  return (
    <DashboardShell
      currentPage="Laporan"
      unitName="PLN UPB Tello"
      city="MAKASSAR"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Heading */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-600">
            Pemantauan / Laporan
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#082f49]">
            Rekap Anggaran &amp; Realisasi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Lihat rekap pagu, alokasi anggaran, dan realisasi untuk periode yang
            sama.
          </p>
        </div>

        {dbError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs font-medium text-red-700">
            {dbError}
          </div>
        )}

        {/* 3 Summary Cards */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Pagu ditetapkan</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
              {formatRupiahCompact(totalPagu)}
            </p>
            <p className="mt-2 text-xs text-slate-500">Tahun anggaran {year}</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">
              Anggaran teralokasi
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
              {formatRupiahCompact(totalAlokasi)}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {persenTeralokasi}% dari total pagu
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">
              Realisasi tercatat
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
              {formatRupiahCompact(totalRealisasi)}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Data live PostgreSQL · TA {year}
            </p>
          </div>
        </section>

        {/* Table Section */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#082f49]">
                Rekap per pos
              </h2>
              <p className="text-xs text-slate-500">
                Nominal otomatis menyesuaikan skala (jt / M) dari database.
              </p>
            </div>
            <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
              TA {year} · {rekapPos.length} pos
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                    <th className="px-6 py-4">Pos anggaran</th>
                    <th className="px-4 py-4 text-right">Pagu</th>
                    <th className="px-4 py-4 text-right">Alokasi</th>
                    <th className="px-4 py-4 text-right">Realisasi</th>
                    <th className="px-4 py-4 text-right">Sisa pagu</th>
                    <th className="px-6 py-4 text-right">Serapan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rekapPos.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-sm text-slate-500"
                      >
                        Belum ada data alokasi anggaran untuk tahun {year}.
                      </td>
                    </tr>
                  ) : (
                    rekapPos.map((pos) => {
                      const sisaPagu = pos.pagu - pos.realisasi;
                      return (
                        <tr
                          key={pos.id}
                          className="transition hover:bg-slate-50/80"
                        >
                          <td className="px-6 py-4 font-semibold text-slate-900">
                            <div>{pos.name}</div>
                            <div className="text-[11px] font-normal text-slate-400">
                              {pos.code}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                            {formatRupiahCompact(pos.pagu)}
                          </td>
                          <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                            {formatRupiahCompact(pos.alokasi)}
                          </td>
                          <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                            {formatRupiahCompact(pos.realisasi)}
                          </td>
                          <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                            {formatRupiahCompact(sisaPagu)}
                          </td>
                          <td className="px-6 py-4 text-right tabular-nums">
                            <span
                              className={`inline-flex rounded-md px-2.5 py-1 text-xs font-bold ${pos.serapanBadgeClass}`}
                            >
                              {formatPersen(pos.realisasi, pos.pagu, 0)}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-[#f8fbff] font-bold text-[#082f49]">
                    <td className="px-6 py-4">Total</td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiahCompact(totalPagu)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiahCompact(totalAlokasi)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiahCompact(totalRealisasi)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiahCompact(totalSisa)}
                    </td>
                    <td className="px-6 py-4 text-right tabular-nums">
                      {formatPersen(totalRealisasi, totalPagu, 2)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href="/user/anggaran"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-sky-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-sky-200 hover:bg-sky-50"
            >
              Lihat alokasi anggaran <ArrowRight size={13} />
            </Link>
            <Link
              href="/user/rekap-status"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-sky-700 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition hover:border-sky-200 hover:bg-sky-50"
            >
              Lihat status kegiatan <ArrowRight size={13} />
            </Link>
          </div>

          {/* Info Callout */}
          <div className="rounded-xl bg-sky-50/90 px-5 py-3.5 text-xs text-sky-800">
            Rekap ini membaca pagu dan realisasi langsung dari database
            PostgreSQL (TA {year}). Serapan adalah persentase realisasi terhadap
            pagu.
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}