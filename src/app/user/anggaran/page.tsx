import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { Pool } from "pg";
import { getSessionUser } from "@/lib/session";
import { DashboardShell } from "@/components/dashboard-shell";


interface PosAlokasi {
  id: number;
  code: string;
  slug: string;
  name: string;
  paguValue: number;
  realisasiValue: number;
  proporsiValue: number;
  serapanValue: number;
  href: string;
  barClass: string;
}

const BAR_CLASSES = [
  "bg-sky-300",
  "bg-sky-500",
  "bg-indigo-400",
  "bg-slate-300",
];

const SLUG_TO_POS_HREF: Record<string, string> = {
  "operasi-sistem": "/user/pos/operasi-sistem",
  "pemeliharaan-aset": "/user/pos/pemeliharaan-aset",
  "pemeliharaan-ti": "/user/pos/pemeliharaan-aset",
  "investasi-pengembangan": "/user/pos/investasi",
  investasi: "/user/pos/investasi",
  "administrasi-umum": "/user/pos/administrasi",
  administrasi: "/user/pos/administrasi",
  "jaringan-scada": "/user/pos/investasi",
};

const globalForPg = globalThis as unknown as { __userAnggaranPagePgPool?: Pool };

function getPgPool(): Pool {
  if (!globalForPg.__userAnggaranPagePgPool) {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL belum dikonfigurasi.");
    }
    globalForPg.__userAnggaranPagePgPool = new Pool({ connectionString });
  }
  return globalForPg.__userAnggaranPagePgPool;
}

function formatRupiahCompact(amount: number): string {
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

function resolvePosHref(slug: string, allocationId: number): string {
  return SLUG_TO_POS_HREF[slug] ?? `/user/pos/${slug || allocationId}`;
}

async function loadAnggaranFromDb(
  requestedYear?: number,
  searchQuery = ""
): Promise<{
  year: number;
  items: PosAlokasi[];
  totalPagu: number;
  totalRealisasi: number;
}> {
  const pool = getPgPool();

  const yearRes = await pool.query<{
    id: number;
    year: number;
  }>(
    `SELECT id, year
     FROM budget_years
     WHERE ($1::int IS NULL OR year = $1)
     ORDER BY "isActive" DESC, id DESC
     LIMIT 1`,
    [Number.isInteger(requestedYear) ? requestedYear : null]
  );

  const budgetYear = yearRes.rows[0];
  if (!budgetYear) {
    return {
      year: Number.isInteger(requestedYear) ? requestedYear! : 2026,
      items: [],
      totalPagu: 0,
      totalRealisasi: 0,
    };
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

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const rawItems = rowsRes.rows
    .filter(
      (row) =>
        !normalizedQuery ||
        row.name.toLowerCase().includes(normalizedQuery) ||
        row.code.toLowerCase().includes(normalizedQuery)
    )
    .map((row) => ({
      id: row.allocationId,
      code: row.code,
      slug: row.slug,
      name: row.name,
      paguValue: Number(row.paguAmount) || 0,
      realisasiValue: Number(row.realisasiAmount) || 0,
    }));

  const totalPagu = rawItems.reduce((sum, item) => sum + item.paguValue, 0);
  const totalRealisasi = rawItems.reduce(
    (sum, item) => sum + item.realisasiValue,
    0
  );

  const items: PosAlokasi[] = rawItems.map((item, idx) => ({
    id: item.id,
    code: item.code,
    slug: item.slug,
    name: item.name,
    paguValue: item.paguValue,
    realisasiValue: item.realisasiValue,
    proporsiValue: totalPagu > 0 ? (item.paguValue / totalPagu) * 100 : 0,
    serapanValue:
      item.paguValue > 0 ? (item.realisasiValue / item.paguValue) * 100 : 0,
    href: resolvePosHref(item.slug, item.id),
    barClass: BAR_CLASSES[idx % BAR_CLASSES.length],
  }));

  return {
    year: budgetYear.year,
    items,
    totalPagu,
    totalRealisasi,
  };
}

export default async function AnggaranPage({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string; q?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "SUPER_ADMIN") redirect("/super-admin");

  const params = await searchParams;
  const requestedYear = Number(params.tahun);
  const searchQuery = params.q?.trim() ?? "";

  let dbError: string | null = null;
  let anggaranData: {
    year: number;
    items: PosAlokasi[];
    totalPagu: number;
    totalRealisasi: number;
  } = {
    year:
      Number.isInteger(requestedYear) && requestedYear > 0
        ? requestedYear
        : 2026,
    items: [],
    totalPagu: 0,
    totalRealisasi: 0,
  };

  try {
    anggaranData = await loadAnggaranFromDb(
      Number.isInteger(requestedYear) && requestedYear > 0
        ? requestedYear
        : undefined,
      searchQuery
    );
  } catch {
    dbError = "Gagal memuat data alokasi anggaran dari database.";
  }

  const { year, items, totalPagu, totalRealisasi } = anggaranData;
  const totalSerapan =
    totalPagu > 0
      ? ((totalRealisasi / totalPagu) * 100).toLocaleString("id-ID", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "0,00";

  return (
    <DashboardShell currentPage="Anggaran" unitName="PLN UPB Tello" city="MAKASSAR">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Heading */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-600">
            Pemantauan / Anggaran
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#082f49]">
            Alokasi Anggaran
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Lihat pembagian pagu tahun anggaran {year} ke pos utama PLN UPB
            Tello Makassar.
          </p>
        </div>

        {dbError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3.5 text-xs font-medium text-red-700">
            {dbError}
          </div>
        )}

        {/* Hero Total Pagu Card */}
        <section className="rounded-2xl bg-gradient-to-br from-[#083358] via-[#0b3e6a] to-[#083358] p-6 text-white shadow-sm sm:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200/80">
            Total Pagu {year}
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            {formatRupiahCompact(totalPagu)}
          </p>
          <p className="mt-2 text-sm text-sky-100/90">
            {totalPagu > 0 ? "100% pagu teralokasi" : "0% pagu teralokasi"} ke{" "}
            {items.length} pos anggaran
          </p>

          {/* Segmented Proportion Bar */}
          <div className="mt-5 flex h-2 w-full gap-1 overflow-hidden rounded-full">
            {items.map((pos) => (
              <div
                key={pos.id}
                className={`h-full rounded-full ${pos.barClass}`}
                style={{ width: `${Math.max(pos.proporsiValue, 0)}%` }}
                title={`${pos.name}: ${pos.proporsiValue.toFixed(1).replace(".", ",")}%`}
              />
            ))}
          </div>
        </section>

        {/* Table Section */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-[#082f49]">
                Pembagian pagu per pos
              </h2>
              <p className="text-xs text-slate-500">
                Alokasi, proporsi, dan serapan masing-masing pos.
              </p>
            </div>
            <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
              {items.length} pos anggaran
            </span>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                    <th className="px-6 py-4">Pos anggaran</th>
                    <th className="px-4 py-4 text-right">Pagu</th>
                    <th className="px-4 py-4 text-right">Proporsi pagu</th>
                    <th className="px-4 py-4 text-right">Realisasi</th>
                    <th className="px-4 py-4 text-right">Serapan</th>
                    <th className="px-6 py-4 text-right">Rincian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-sm text-slate-500"
                      >
                        Belum ada data alokasi anggaran untuk tahun {year}.
                      </td>
                    </tr>
                  ) : (
                    items.map((pos) => (
                      <tr
                        key={pos.id}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          <div>{pos.name}</div>
                          <div className="mt-0.5 text-[11px] font-medium text-slate-400">
                            {pos.code}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahCompact(pos.paguValue)}
                        </td>
                        <td className="px-4 py-4 text-right text-slate-600 tabular-nums">
                          {pos.proporsiValue.toFixed(1).replace(".", ",")}%
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahCompact(pos.realisasiValue)}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-slate-800 tabular-nums">
                          {pos.serapanValue.toFixed(0)}%
                        </td>
                        <td className="px-6 py-4 text-right">
                          <Link
                            href={pos.href}
                            className="inline-flex items-center gap-1 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
                          >
                            Lihat <ArrowRight size={13} />
                          </Link>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-[#f8fbff] font-bold text-[#082f49]">
                    <td className="px-6 py-4">Total</td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiahCompact(totalPagu)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {totalPagu > 0 ? "100%" : "0%"}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatRupiahCompact(totalRealisasi)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {totalSerapan}%
                    </td>
                    <td className="px-6 py-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          {/* Info Callout */}
          <div className="rounded-xl bg-sky-50/90 px-5 py-3.5 text-xs text-sky-800">
            Serapan adalah persentase realisasi terhadap pagu. Anggota dengan
            peran Pengguna hanya dapat melihat alokasi.
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}