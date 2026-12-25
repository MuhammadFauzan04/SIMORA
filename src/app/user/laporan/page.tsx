import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getSessionUser } from "@/lib/session";
import { DashboardShell } from "@/components/dashboard-shell";

export const instant = false;

interface RekapPos {
  name: string;
  pagu: number;
  alokasi: number;
  realisasi: number;
  serapanBadgeClass: string;
}

const REKAP_POS: RekapPos[] = [
  {
    name: "Operasi sistem",
    pagu: 8.6,
    alokasi: 8.6,
    realisasi: 6.45,
    serapanBadgeClass: "bg-sky-50 text-sky-700",
  },
  {
    name: "Pemeliharaan aset",
    pagu: 6.4,
    alokasi: 6.4,
    realisasi: 4.48,
    serapanBadgeClass: "bg-sky-50 text-sky-700",
  },
  {
    name: "Investasi & pengembangan",
    pagu: 7.2,
    alokasi: 7.2,
    realisasi: 4.32,
    serapanBadgeClass: "bg-indigo-50 text-indigo-700",
  },
  {
    name: "Administrasi & umum",
    pagu: 2.8,
    alokasi: 2.8,
    realisasi: 1.96,
    serapanBadgeClass: "bg-sky-50 text-sky-700",
  },
];

function formatMiliar(value: number) {
  return `Rp ${value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} M`;
}

function formatPersen(part: number, total: number, decimals = 0) {
  if (total <= 0) return "0%";
  const pct = (part / total) * 100;
  return `${pct.toLocaleString("id-ID", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`;
}

export default async function LaporanPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "SUPER_ADMIN") redirect("/super-admin");

  const totalPagu = REKAP_POS.reduce((sum, item) => sum + item.pagu, 0);
  const totalAlokasi = REKAP_POS.reduce((sum, item) => sum + item.alokasi, 0);
  const totalRealisasi = REKAP_POS.reduce(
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

        {/* 3 Summary Cards */}
        <section className="grid gap-4 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Pagu ditetapkan</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
              {formatMiliar(totalPagu)}
            </p>
            <p className="mt-2 text-xs text-slate-500">Tahun anggaran 2026</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">
              Anggaran teralokasi
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
              {formatMiliar(totalAlokasi)}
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
              {formatMiliar(totalRealisasi)}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Posisi 30 November 2026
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
                Seluruh nominal disajikan dalam miliar rupiah.
              </p>
            </div>
            <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
              30 Nov 2026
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
                  {REKAP_POS.map((pos) => {
                    const sisaPagu = pos.pagu - pos.realisasi;
                    return (
                      <tr
                        key={pos.name}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          {pos.name}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatMiliar(pos.pagu)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatMiliar(pos.alokasi)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatMiliar(pos.realisasi)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatMiliar(sisaPagu)}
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
                  })}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-[#f8fbff] font-bold text-[#082f49]">
                    <td className="px-6 py-4">Total</td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatMiliar(totalPagu)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatMiliar(totalAlokasi)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatMiliar(totalRealisasi)}
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      {formatMiliar(totalSisa)}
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
            Rekap ini memakai data simulasi. Pagu dan alokasi bernilai sama
            karena seluruh pagu sudah dialokasikan.
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}