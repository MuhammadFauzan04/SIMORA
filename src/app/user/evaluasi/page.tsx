"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

type PeriodeKey = "2026-10" | "2026-11";

interface SerapanHistorisItem {
  slug: string;
  name: string;
  persen: number;
}

interface TindakLanjutRow {
  slug: string;
  name: string;
  realisasiLabel: string;
  tahapSaatIni: string;
  tindakLanjut: string;
}

interface EvaluasiDataset {
  label: string;
  rekapHref: string;
  posAnggaranLabel: string;
  realisasiAnggaranLabel: string;
  savingLabel: string;
  foundAvailableLabel: string;
  historis: SerapanHistorisItem[];
  prioritas: {
    badge: string;
    title: string;
    description: string;
    href: string;
  };
  tindakLanjut: TindakLanjutRow[];
}

const DATA_EVALUASI: Record<PeriodeKey, EvaluasiDataset> = {
  "2026-10": {
    label: "Oktober 2026",
    rekapHref: "/user/rekap-bulanan",
    posAnggaranLabel: "Rp 25,00 M",
    realisasiAnggaranLabel: "Rp 120.000.000",
    savingLabel: "Rp 24,88 M",
    foundAvailableLabel: "Rp 0",
    historis: [
      { slug: "operasi-sistem", name: "Operasi sistem", persen: 69 },
      { slug: "pemeliharaan-aset", name: "Pemeliharaan aset", persen: 63 },
      {
        slug: "investasi-pengembangan",
        name: "Investasi & pengembangan",
        persen: 53,
      },
      { slug: "administrasi-umum", name: "Administrasi & umum", persen: 63 },
    ],
    prioritas: {
      badge: "Serapan terendah",
      title: "Investasi & pengembangan",
      description:
        "Serapan 53%, terendah di antara empat pos. Cek kelengkapan PR sebelum lanjut ke tahap PO.",
      href: "/user/pos/investasi-pengembangan",
    },
    tindakLanjut: [
      {
        slug: "operasi-sistem",
        name: "Operasi sistem",
        realisasiLabel: "Rp 0",
        tahapSaatIni: "PO",
        tindakLanjut: "Siapkan dokumen untuk tahap RID.",
      },
      {
        slug: "pemeliharaan-aset",
        name: "Pemeliharaan aset",
        realisasiLabel: "Rp 120.000.000",
        tahapSaatIni: "RID / Invoice",
        tindakLanjut: "PO selesai di RID; Non-PO selesai di Invoice.",
      },
      {
        slug: "investasi-pengembangan",
        name: "Investasi & pengembangan",
        realisasiLabel: "Rp 0",
        tahapSaatIni: "PR",
        tindakLanjut: "Cek kelengkapan PR sebelum masuk tahap PO.",
      },
      {
        slug: "administrasi-umum",
        name: "Administrasi & umum",
        realisasiLabel: "Rp 0",
        tahapSaatIni: "PO",
        tindakLanjut: "Siapkan dokumen untuk tahap RID.",
      },
    ],
  },
  "2026-11": {
    label: "November 2026",
    rekapHref: "/user/rekap-bulanan",
    posAnggaranLabel: "Rp 25,00 M",
    realisasiAnggaranLabel: "Rp 160.000.000",
    savingLabel: "Rp 24,84 M",
    foundAvailableLabel: "Rp 0",
    historis: [
      { slug: "operasi-sistem", name: "Operasi sistem", persen: 75 },
      { slug: "pemeliharaan-aset", name: "Pemeliharaan aset", persen: 70 },
      {
        slug: "investasi-pengembangan",
        name: "Investasi & pengembangan",
        persen: 60,
      },
      { slug: "administrasi-umum", name: "Administrasi & umum", persen: 70 },
    ],
    prioritas: {
      badge: "Serapan terendah",
      title: "Investasi & pengembangan",
      description:
        "Serapan 60%, terendah di antara empat pos. Cek kelengkapan PR sebelum lanjut ke tahap PO.",
      href: "/user/pos/investasi-pengembangan",
    },
    tindakLanjut: [
      {
        slug: "operasi-sistem",
        name: "Operasi sistem",
        realisasiLabel: "Rp 0",
        tahapSaatIni: "PO",
        tindakLanjut: "Siapkan dokumen untuk tahap RID.",
      },
      {
        slug: "pemeliharaan-aset",
        name: "Pemeliharaan aset",
        realisasiLabel: "Rp 160.000.000",
        tahapSaatIni: "RID / Invoice",
        tindakLanjut: "PO selesai di RID; Non-PO selesai di Invoice.",
      },
      {
        slug: "investasi-pengembangan",
        name: "Investasi & pengembangan",
        realisasiLabel: "Rp 0",
        tahapSaatIni: "PR",
        tindakLanjut: "Cek kelengkapan PR sebelum masuk tahap PO.",
      },
      {
        slug: "administrasi-umum",
        name: "Administrasi & umum",
        realisasiLabel: "Rp 0",
        tahapSaatIni: "PO",
        tindakLanjut: "Siapkan dokumen untuk tahap RID.",
      },
    ],
  },
};

export default function EvaluasiAnggaranPage() {
  const [periode, setPeriode] = useState<PeriodeKey>("2026-11");
  const current = DATA_EVALUASI[periode];

  return (
    <DashboardShell
      currentPage="Evaluasi"
      unitName="PLN UPB Tello"
      city="MAKASSAR"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-600">
            Pemantauan / Evaluasi
          </p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#082f49]">
            Evaluasi Anggaran
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Tinjau realisasi berdasarkan tahap dokumen terakhir dan bandingkan
            dengan histori serapan.
          </p>
        </div>

        {/* Period Switcher */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="mr-1 text-xs font-medium text-slate-500">
            Periode
          </span>
          {(["2026-11", "2026-10"] as PeriodeKey[]).map((key) => {
            const active = periode === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setPeriode(key)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#083358] text-white shadow-sm"
                    : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {DATA_EVALUASI[key].label}
              </button>
            );
          })}

          <Link
            href={current.rekapHref}
            className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-200 hover:bg-sky-50"
          >
            Buka rekap bulanan <ArrowRight size={13} />
          </Link>
        </div>

        {/* 4 KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Pos anggaran</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49]">
              {current.posAnggaranLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">Total pagu empat pos</p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">
              Realisasi anggaran
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] tabular-nums">
              {current.realisasiAnggaranLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Nilai dokumen tahap terakhir
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Saving</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49]">
              {current.savingLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Pagu dikurangi realisasi
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Found Available</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49]">
              {current.foundAvailableLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              PO - RID dari pekerjaan yang sama
            </p>
          </div>
        </section>

        {/* 2-Column Evaluation Grid */}
        <section className="grid gap-4 lg:grid-cols-2">
          {/* Serapan historis per pos */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <h2 className="text-base font-extrabold text-[#082f49]">
              Serapan historis per pos
            </h2>

            <div className="mt-5 space-y-4">
              {current.historis.map((item) => (
                <div key={item.slug} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {item.name}
                    </span>
                    <span className="font-bold text-sky-700 tabular-nums">
                      {item.persen}%
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#0c4a6e] transition-all"
                      style={{ width: `${Math.min(100, item.persen)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Prioritas evaluasi */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="space-y-3">
              <h2 className="text-base font-extrabold text-[#082f49]">
                Prioritas evaluasi
              </h2>
              <span className="inline-flex rounded-md bg-sky-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-700">
                {current.prioritas.badge}
              </span>
              <h3 className="text-lg font-extrabold text-[#082f49]">
                {current.prioritas.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {current.prioritas.description}
              </p>
            </div>

            <div className="mt-5">
              <Link
                href={current.prioritas.href}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-sky-700 transition hover:border-sky-200 hover:bg-sky-50"
              >
                Lihat progres pos <ArrowRight size={13} />
              </Link>
            </div>
          </div>
        </section>

        {/* Saran tindak lanjut */}
        <section className="space-y-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#082f49]">
              Saran tindak lanjut
            </h2>
            <p className="text-xs text-slate-500">
              Realisasi menjumlahkan satu nilai tahap terakhir per pekerjaan PO
              dan Non-PO.
            </p>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                    <th className="px-6 py-4">Pos anggaran</th>
                    <th className="px-4 py-4 text-right">Realisasi anggaran</th>
                    <th className="px-4 py-4">Tahap saat ini</th>
                    <th className="px-6 py-4">Tindak lanjut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {current.tindakLanjut.map((row) => (
                    <tr
                      key={row.slug}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {row.name}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {row.realisasiLabel}
                      </td>
                      <td className="px-4 py-4 text-xs font-semibold text-slate-700">
                        {row.tahapSaatIni}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {row.tindakLanjut}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}