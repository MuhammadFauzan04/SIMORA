import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity,
  ArrowRight,
  FileText,
  TrendingUp,
  Wrench,
} from "lucide-react";
import { getSessionUser } from "@/lib/session";
import { DashboardShell } from "@/components/dashboard-shell";

export const instant = false;

const POS_ANGGARAN = [
  {
    code: "POS 01",
    title: "Operasi sistem",
    realisasi: "Rp 0",
    persen: "0%",
    progress: 0,
    pagu: "Pagu Rp 8,60 M",
    href: "/user/pos/operasi-sistem",
    icon: Activity,
  },
  {
    code: "POS 02",
    title: "Pemeliharaan aset",
    realisasi: "Rp 160.000.000",
    persen: "2,50%",
    progress: 2.5,
    pagu: "Pagu Rp 6,40 M",
    href: "/user/pos/pemeliharaan-aset",
    icon: Wrench,
  },
  {
    code: "POS 03",
    title: "Investasi & pengembangan",
    realisasi: "Rp 0",
    persen: "0%",
    progress: 0,
    pagu: "Pagu Rp 7,20 M",
    href: "/user/pos/investasi",
    icon: TrendingUp,
  },
  {
    code: "POS 04",
    title: "Administrasi & umum",
    realisasi: "Rp 0",
    persen: "0%",
    progress: 0,
    pagu: "Pagu Rp 2,80 M",
    href: "/user/pos/administrasi",
    icon: FileText,
  },
];

const PIPELINE_PEKERJAAN = [
  { label: "PR", count: 16, highlight: false },
  { label: "PO", count: 12, highlight: false },
  { label: "RID (akhir PO)", count: 8, highlight: false },
  { label: "Nota Dinas", count: 1, highlight: false },
  { label: "Kontrak", count: 1, highlight: false },
  { label: "Invoice (akhir)", count: 1, highlight: false },
  { label: "Total selesai", count: 9, highlight: true },
];

export default async function UserDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tahun?: string }>;
}) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.role === "ADMIN") redirect("/admin");
  if (user.role === "SUPER_ADMIN") redirect("/super-admin");

  const params = await searchParams;
  const searchQuery = params.q?.trim().toLowerCase() ?? "";
  const fiscalYear = params.tahun?.trim() || "2026";
  const filteredPos = POS_ANGGARAN.filter((pos) =>
    `${pos.code} ${pos.title}`.toLowerCase().includes(searchQuery),
  );

  return (
    <DashboardShell unitName="PLN UPB Tello" city="MAKASSAR">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Heading */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-600">
            Pemantauan Anggaran
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#082f49]">
            Dashboard Anggaran
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Pantau anggaran dan status pekerjaan PO serta Non-PO.
          </p>
        </div>

        {/* Hero Summary Card */}
        <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#083358] via-[#0b3e6a] to-[#0a355c] p-6 text-white shadow-sm sm:p-7">
          {/* Dekorasi garis kanan */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 top-6 h-48 w-72 rounded-full border border-sky-400/15 bg-sky-400/5 blur-2xl"
          />

          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-200/80">
              Ikhtisar Tahun Anggaran {fiscalYear}
            </p>
            <span className="rounded-lg bg-white/10 px-3 py-1 text-xs font-medium text-sky-100">
              Posisi 30 Nov 2026
            </span>
          </div>

          <div className="relative mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-sky-200/80">Pos anggaran</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Rp 25,00 M
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-200/80">Realisasi anggaran</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight text-sky-300 sm:text-3xl">
                Rp 160.000.000
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-200/80">Saving</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Rp 24,84 M
              </p>
            </div>
            <div>
              <p className="text-xs text-sky-200/80">Found Available</p>
              <p className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
                Rp 0
              </p>
            </div>
          </div>

          <div className="relative mt-6">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="text-sky-200/80">Realisasi terhadap pagu</span>
              <span className="font-semibold text-white">0,64%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/15">
              <div className="h-full rounded-full bg-sky-400" style={{ width: "2%" }} />
            </div>
          </div>
        </section>

        {/* Quick Links */}
        <section className="grid gap-4 md:grid-cols-2">
          <Link
            href="/user/rekap-bulanan"
            className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-5 py-4 transition hover:border-sky-200 hover:shadow-sm"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <FileText size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Rekap bulanan</h2>
                <p className="text-xs text-slate-500">
                  Realisasi per bulan dan kumulatif per pos
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600">
              Buka <ArrowRight size={14} />
            </span>
          </Link>

          <Link
            href="/user/evaluasi"
            className="flex items-center justify-between rounded-xl border border-slate-200/90 bg-white px-5 py-4 transition hover:border-sky-200 hover:shadow-sm"
          >
            <div className="flex items-center gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                <TrendingUp size={18} />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">Evaluasi</h2>
                <p className="text-xs text-slate-500">
                  Realisasi anggaran, Saving, dan tindak lanjut
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-sky-600">
              Buka <ArrowRight size={14} />
            </span>
          </Link>
        </section>

        {/* Ringkasan anggaran per pos */}
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#082f49]">
              Ringkasan anggaran per pos
            </h2>
            <p className="text-xs text-slate-500">
              Pilih salah satu pos untuk melihat rincian penggunaan anggaran.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredPos.length === 0 ? (
              <div className="col-span-full rounded-xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  Pos anggaran tidak ditemukan
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Coba kata kunci lain atau hapus pencarian pada kolom topbar.
                </p>
              </div>
            ) : filteredPos.map((pos) => {
              const Icon = pos.icon;
              return (
                <div
                  key={pos.code}
                  className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                        <Icon size={17} />
                      </div>
                      <span className="text-[11px] font-semibold tracking-wider text-slate-400">
                        {pos.code}
                      </span>
                    </div>

                    <h3 className="mt-3 text-sm font-bold text-slate-900">
                      {pos.title}
                    </h3>

                    <div className="mt-2 flex items-baseline justify-between gap-2">
                      <p className="text-lg font-extrabold tracking-tight text-slate-900">
                        {pos.realisasi}
                      </p>
                      <span className="text-xs font-semibold text-sky-600">
                        {pos.persen}
                      </span>
                    </div>

                    <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-sky-500"
                        style={{ width: `${pos.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="mt-3.5 flex items-center justify-between text-xs">
                    <span className="text-slate-500">{pos.pagu}</span>
                    <Link
                      href={pos.href}
                      className="inline-flex items-center gap-1 font-semibold text-sky-600 hover:text-sky-700"
                    >
                      Rincian <ArrowRight size={13} />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Rangkuman Pekerjaan */}
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#082f49]">
              Rangkuman Pekerjaan
            </h2>
            <p className="text-xs text-slate-500">
              Tahap PO dan Non-PO dihitung kumulatif. Total selesai = pekerjaan unik di RID atau Invoice.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-5">
            <span className="inline-flex rounded-md bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
              Seluruh pekerjaan
            </span>

            <p className="mt-3 text-2xl font-extrabold text-[#082f49]">
              17 pekerjaan unik
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              16 pekerjaan PO · 1 pekerjaan Non-PO
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {PIPELINE_PEKERJAAN.map((item) => (
                <div
                  key={item.label}
                  className={`flex items-center justify-between rounded-lg px-3 py-2.5 text-xs ${
                    item.highlight
                      ? "bg-[#dbeafe] text-[#083358]"
                      : "bg-[#f1f5f9] text-slate-600"
                  }`}
                >
                  <span className="truncate font-medium">{item.label}</span>
                  <span className="ml-2 text-sm font-extrabold text-[#082f49]">
                    {item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <p className="text-[11px] text-slate-500">
            Data simulasi · Found Available = PO − RID per pekerjaan PO dengan dua nilai tercatat. Contoh: Rp 100 juta − Rp 80 juta = Rp 20 juta.
          </p>
        </section>
      </div>
    </DashboardShell>
  );
}