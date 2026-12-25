"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

export type PeriodeKey = "oktober-2026" | "november-2026";

interface PosBulanan {
  slug: string;
  name: string;
  paguTahunan: number;
  bulanIni: number;
  kumulatif: number;
}

interface PeriodeDataset {
  key: PeriodeKey;
  label: string;
  shortLabel: string;
  evaluasiHref: string;
  evaluasiLabel: string;
  bulanIniSubtitle: string;
  kumulatifSubtitle: string;
  rows: PosBulanan[];
}

const DATA_PER_PERIODE: Record<PeriodeKey, PeriodeDataset> = {
  "oktober-2026": {
    key: "oktober-2026",
    label: "Oktober 2026",
    shortLabel: "Oktober 2026",
    evaluasiHref: "/user/evaluasi?periode=2026-10",
    evaluasiLabel: "Buka evaluasi Oktober →",
    bulanIniSubtitle: "Tambahan realisasi pada Oktober 2026",
    kumulatifSubtitle: "Sejak Januari 2026",
    rows: [
      {
        slug: "operasi-sistem",
        name: "Operasi sistem",
        paguTahunan: 8.6,
        bulanIni: 0.62,
        kumulatif: 5.9,
      },
      {
        slug: "pemeliharaan-aset",
        name: "Pemeliharaan aset",
        paguTahunan: 6.4,
        bulanIni: 0.45,
        kumulatif: 4.0,
      },
      {
        slug: "investasi-pengembangan",
        name: "Investasi & pengembangan",
        paguTahunan: 7.2,
        bulanIni: 0.52,
        kumulatif: 3.82,
      },
      {
        slug: "administrasi-umum",
        name: "Administrasi & umum",
        paguTahunan: 2.8,
        bulanIni: 0.21,
        kumulatif: 1.76,
      },
    ],
  },
  "november-2026": {
    key: "november-2026",
    label: "November 2026",
    shortLabel: "November 2026",
    evaluasiHref: "/user/evaluasi?periode=2026-11",
    evaluasiLabel: "Buka evaluasi November →",
    bulanIniSubtitle: "Tambahan realisasi pada November 2026",
    kumulatifSubtitle: "Sejak Januari 2026",
    rows: [
      {
        slug: "operasi-sistem",
        name: "Operasi sistem",
        paguTahunan: 8.6,
        bulanIni: 0.55,
        kumulatif: 6.45,
      },
      {
        slug: "pemeliharaan-aset",
        name: "Pemeliharaan aset",
        paguTahunan: 6.4,
        bulanIni: 0.48,
        kumulatif: 4.48,
      },
      {
        slug: "investasi-pengembangan",
        name: "Investasi & pengembangan",
        paguTahunan: 7.2,
        bulanIni: 0.5,
        kumulatif: 4.32,
      },
      {
        slug: "administrasi-umum",
        name: "Administrasi & umum",
        paguTahunan: 2.8,
        bulanIni: 0.2,
        kumulatif: 1.96,
      },
    ],
  },
};

function formatMiliar(value: number) {
  return `Rp ${value.toLocaleString("id-ID", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })} M`;
}

export function RekapBulananClient() {
  const [periode, setPeriode] = useState<PeriodeKey>("november-2026");
  const current = DATA_PER_PERIODE[periode];

  const totalPagu = current.rows.reduce((sum, r) => sum + r.paguTahunan, 0);
  const totalBulanIni = current.rows.reduce((sum, r) => sum + r.bulanIni, 0);
  const totalKumulatif = current.rows.reduce((sum, r) => sum + r.kumulatif, 0);
  const totalSisa = totalPagu - totalKumulatif;
  const serapanKumulatif =
    totalPagu > 0
      ? ((totalKumulatif / totalPagu) * 100).toLocaleString("id-ID", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "0,00";

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Heading */}
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-sky-600">
          Pemantauan / Rekap bulanan
        </p>
        <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-[#082f49]">
          Rekap Bulanan
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Lihat realisasi pada bulan berjalan dan angka kumulatif tahun anggaran
          2026.
        </p>
      </div>

      {/* Period Switcher + Evaluasi Link */}
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="mr-1 text-xs font-medium text-slate-500">Periode</span>
        {(["oktober-2026", "november-2026"] as PeriodeKey[]).map((key) => {
          const item = DATA_PER_PERIODE[key];
          const active = periode === key;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setPeriode(key)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[#083358] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          );
        })}

        <Link
          href={current.evaluasiHref}
          className="ml-1 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-200 hover:bg-sky-50"
        >
          {current.evaluasiLabel}
        </Link>
      </div>

      {/* 3 Summary Cards */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Realisasi bulan ini
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
            {formatMiliar(totalBulanIni)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {current.bulanIniSubtitle}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Realisasi kumulatif
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
            {formatMiliar(totalKumulatif)}
          </p>
          <p className="mt-2 text-xs text-slate-500">
            {current.kumulatifSubtitle}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Serapan kumulatif
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
            {serapanKumulatif}%
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Dari pagu tahunan {formatMiliar(totalPagu)}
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
              Bandingkan belanja bulan ini, realisasi kumulatif, dan sisa pagu
              tahunan.
            </p>
          </div>
          <span className="rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700">
            {current.shortLabel}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-xs font-semibold text-slate-500">
                  <th className="px-6 py-4">Pos anggaran</th>
                  <th className="px-4 py-4 text-right">Pagu tahunan</th>
                  <th className="px-4 py-4 text-right">Bulan ini</th>
                  <th className="px-4 py-4 text-right">Kumulatif</th>
                  <th className="px-4 py-4 text-right">Sisa pagu</th>
                  <th className="px-6 py-4 text-right">Rincian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {current.rows.map((row) => {
                  const sisaPagu = row.paguTahunan - row.kumulatif;
                  return (
                    <tr
                      key={row.slug}
                      className="transition hover:bg-slate-50/80"
                    >
                      <td className="px-6 py-4 font-semibold text-slate-900">
                        {row.name}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {formatMiliar(row.paguTahunan)}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {formatMiliar(row.bulanIni)}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {formatMiliar(row.kumulatif)}
                      </td>
                      <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                        {formatMiliar(sisaPagu)}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          href={`/user/pos/${row.slug}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 transition hover:text-sky-900"
                        >
                          Lihat <ArrowRight size={13} />
                        </Link>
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
                    {formatMiliar(totalBulanIni)}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums">
                    {formatMiliar(totalKumulatif)}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums">
                    {formatMiliar(totalSisa)}
                  </td>
                  <td className="px-6 py-4" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Info Callout */}
        <div className="rounded-xl bg-sky-50/90 px-5 py-3.5 text-xs text-sky-800">
          M = miliar rupiah. Rincian bulanan adalah data simulasi; angka
          kumulatif November mengikuti ringkasan dashboard.
        </div>
      </section>
    </div>
  );
}

export default function RekapBulananPage() {
  return (
    <DashboardShell
      currentPage="Rekap bulanan"
      unitName="PLN UPB Tello"
      city="MAKASSAR"
    >
      <RekapBulananClient />
    </DashboardShell>
  );
}