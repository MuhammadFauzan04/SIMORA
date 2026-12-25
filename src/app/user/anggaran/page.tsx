import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getSessionUser } from "@/lib/session";
import { DashboardShell } from "@/components/dashboard-shell";

export const instant = false;

interface PosAlokasi {
  name: string;
  paguLabel: string;
  paguValue: number;
  proporsiLabel: string;
  realisasiLabel: string;
  realisasiValue: number;
  serapanLabel: string;
  href: string;
  barClass: string;
}

const POS_ALOKASI: PosAlokasi[] = [
  {
    name: "Operasi sistem",
    paguLabel: "Rp 8,60 M",
    paguValue: 8.6,
    proporsiLabel: "34,4%",
    realisasiLabel: "Rp 6,45 M",
    realisasiValue: 6.45,
    serapanLabel: "75%",
    href: "/user/pos/operasi-sistem",
    barClass: "bg-sky-300",
  },
  {
    name: "Pemeliharaan aset",
    paguLabel: "Rp 6,40 M",
    paguValue: 6.4,
    proporsiLabel: "25,6%",
    realisasiLabel: "Rp 4,48 M",
    realisasiValue: 4.48,
    serapanLabel: "70%",
    href: "/user/pos/pemeliharaan-aset",
    barClass: "bg-sky-500",
  },
  {
    name: "Investasi & pengembangan",
    paguLabel: "Rp 7,20 M",
    paguValue: 7.2,
    proporsiLabel: "28,8%",
    realisasiLabel: "Rp 4,32 M",
    realisasiValue: 4.32,
    serapanLabel: "60%",
    href: "/user/pos/investasi",
    barClass: "bg-indigo-400",
  },
  {
    name: "Administrasi & umum",
    paguLabel: "Rp 2,80 M",
    paguValue: 2.8,
    proporsiLabel: "11,2%",
    realisasiLabel: "Rp 1,96 M",
    realisasiValue: 1.96,
    serapanLabel: "70%",
    href: "/user/pos/administrasi",
    barClass: "bg-slate-300",
  },
];

export default async function AnggaranPage() {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "SUPER_ADMIN") redirect("/super-admin");

  const totalPagu = POS_ALOKASI.reduce((sum, item) => sum + item.paguValue, 0);
  const totalRealisasi = POS_ALOKASI.reduce(
    (sum, item) => sum + item.realisasiValue,
    0,
  );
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
            Lihat pembagian pagu tahun anggaran 2026 ke empat pos utama PLN UPB
            Tello Makassar.
          </p>
        </div>

        {/* Hero Total Pagu Card */}
        <section className="rounded-2xl bg-gradient-to-br from-[#083358] via-[#0b3e6a] to-[#083358] p-6 text-white shadow-sm sm:p-7">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-sky-200/80">
            Total Pagu 2026
          </p>
          <p className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Rp 25,00 M
          </p>
          <p className="mt-2 text-sm text-sky-100/90">
            100% pagu teralokasi ke 4 pos anggaran
          </p>

          {/* Segmented Proportion Bar */}
          <div className="mt-5 flex h-2 w-full gap-1 overflow-hidden rounded-full">
            {POS_ALOKASI.map((pos) => {
              const widthPercent =
                totalPagu > 0 ? (pos.paguValue / totalPagu) * 100 : 0;
              return (
                <div
                  key={pos.name}
                  className={`h-full rounded-full ${pos.barClass}`}
                  style={{ width: `${widthPercent}%` }}
                  title={`${pos.name}: ${pos.proporsiLabel}`}
                />
              );
            })}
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
              {POS_ALOKASI.length} pos anggaran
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
                  {POS_ALOKASI.map((pos) => (
                    <tr
                      key={pos.name}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {pos.name}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {pos.paguLabel}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-600 tabular-nums">
                        {pos.proporsiLabel}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {pos.realisasiLabel}
                      </td>
                      <td className="px-4 py-4 text-right font-semibold text-slate-800 tabular-nums">
                        {pos.serapanLabel}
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
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-slate-200 bg-[#f8fbff] font-bold text-[#082f49]">
                    <td className="px-6 py-4">Total</td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      Rp 25,00 M
                    </td>
                    <td className="px-4 py-4 text-right tabular-nums">100%</td>
                    <td className="px-4 py-4 text-right tabular-nums">
                      Rp 17,21 M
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