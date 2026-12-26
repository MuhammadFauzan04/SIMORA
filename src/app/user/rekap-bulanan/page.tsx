"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

interface BulanOption {
  month: number;
  year: number;
  label: string;
  shortLabel: string;
  param: string;
}

const BULAN_2026: BulanOption[] = [
  { month: 1, year: 2026, label: "Januari 2026", shortLabel: "Jan", param: "2026-01" },
  { month: 2, year: 2026, label: "Februari 2026", shortLabel: "Feb", param: "2026-02" },
  { month: 3, year: 2026, label: "Maret 2026", shortLabel: "Mar", param: "2026-03" },
  { month: 4, year: 2026, label: "April 2026", shortLabel: "Apr", param: "2026-04" },
  { month: 5, year: 2026, label: "Mei 2026", shortLabel: "Mei", param: "2026-05" },
  { month: 6, year: 2026, label: "Juni 2026", shortLabel: "Jun", param: "2026-06" },
  { month: 7, year: 2026, label: "Juli 2026", shortLabel: "Jul", param: "2026-07" },
  { month: 8, year: 2026, label: "Agustus 2026", shortLabel: "Agu", param: "2026-08" },
  { month: 9, year: 2026, label: "September 2026", shortLabel: "Sep", param: "2026-09" },
  { month: 10, year: 2026, label: "Oktober 2026", shortLabel: "Okt", param: "2026-10" },
  { month: 11, year: 2026, label: "November 2026", shortLabel: "Nov", param: "2026-11" },
  { month: 12, year: 2026, label: "Desember 2026", shortLabel: "Des", param: "2026-12" },
];

interface PosBulanan {
  allocationId?: number;
  code?: string;
  slug: string;
  name: string;
  paguTahunan: number;
  bulanIni: number;
  kumulatif: number;
}

interface ApiAnggaranItem {
  allocationId?: number;
  budgetPostId?: number;
  code?: string;
  slug?: string;
  name?: string;
  pagu?: number | string;
  paguTahunan?: number | string;
  realisasi?: number | string;
  kumulatif?: number | string;
  bulanIni?: number | string;
}

interface ApiAnggaranResponse {
  rows?: ApiAnggaranItem[];
  items?: ApiAnggaranItem[];
  error?: string;
}

function formatRupiahCompact(value: number) {
  if (Math.abs(value) >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} M`;
  }
  if (Math.abs(value) >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })} jt`;
  }
  return `Rp ${value.toLocaleString("id-ID")}`;
}

function normalizeRows(payload: ApiAnggaranResponse): PosBulanan[] {
  const rawList = payload.rows ?? payload.items ?? [];
  return rawList.map((item, idx) => {
    const slug =
      item.slug?.trim() ||
      (item.name
        ? item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")
        : `pos-${idx + 1}`);
    const paguTahunan = Number(item.paguTahunan ?? item.pagu ?? 0) || 0;
    const kumulatif = Number(item.kumulatif ?? item.realisasi ?? 0) || 0;
    const bulanIni = Number(item.bulanIni ?? 0) || 0;

    return {
      allocationId: item.allocationId ?? item.budgetPostId ?? idx + 1,
      code: item.code,
      slug,
      name: item.name ?? `Pos ${idx + 1}`,
      paguTahunan,
      bulanIni,
      kumulatif,
    };
  });
}

function PeriodeBar({
  month,
  onChangeMonth,
  year = 2026,
}: {
  month: number;
  onChangeMonth: (month: number) => void;
  year?: number;
}) {
  const current = BULAN_2026.find((b) => b.month === month) ?? BULAN_2026[10];
  const canPrev = month > 1;
  const canNext = month < 12;

  return (
    <div className="flex flex-wrap items-center gap-2.5">
      <span className="mr-1 text-xs font-medium text-slate-500">Periode</span>

      <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white shadow-2xs">
        <button
          type="button"
          onClick={() => canPrev && onChangeMonth(month - 1)}
          disabled={!canPrev}
          aria-label="Bulan sebelumnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-l-lg text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft size={14} />
        </button>

        <div className="relative flex items-center border-x border-slate-200">
          <Calendar size={13} className="pointer-events-none ml-2.5 text-slate-400" />
          <select
            aria-label="Pilih bulan"
            value={month}
            onChange={(e) => onChangeMonth(Number(e.target.value))}
            className="h-8 cursor-pointer appearance-none bg-transparent py-1 pr-7 pl-2 text-xs font-semibold text-[#083358] focus:outline-none"
          >
            {BULAN_2026.map((b) => (
              <option key={b.month} value={b.month}>
                {b.label.replace("2026", String(year))}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => canNext && onChangeMonth(month + 1)}
          disabled={!canNext}
          aria-label="Bulan berikutnya"
          className="inline-flex h-8 w-8 items-center justify-center rounded-r-lg text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronRight size={14} />
        </button>
      </div>

      <div className="hidden items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-50/70 p-1 xl:flex">
        {BULAN_2026.map((b) => {
          const active = b.month === month;
          return (
            <button
              key={b.month}
              type="button"
              onClick={() => onChangeMonth(b.month)}
              className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                active
                  ? "bg-[#083358] text-white"
                  : "text-slate-600 hover:bg-white hover:text-slate-900"
              }`}
            >
              {b.shortLabel}
            </button>
          );
        })}
      </div>

      <Link
        href={`/user/evaluasi?periode=${year}-${String(month).padStart(2, "0")}`}
        className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-sky-700 transition hover:border-sky-200 hover:bg-sky-50"
      >
        Buka evaluasi {current.label.split(" ")[0]} →
      </Link>
    </div>
  );
}

export function RekapBulananClient() {
  const year = 2026;
  const [month, setMonth] = useState<number>(11);
  const [rows, setRows] = useState<PosBulanan[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const current = BULAN_2026.find((b) => b.month === month) ?? BULAN_2026[10];

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/rekap-bulanan?year=${year}&month=${month}`, {
          cache: "no-store",
          credentials: "include",
        });
        const json = (await res.json()) as ApiAnggaranResponse;

        if (!res.ok) {
          if (active) {
            setError(json.error ?? `Gagal memuat rekap (HTTP ${res.status}).`);
            setRows([]);
          }
          return;
        }

        if (active) {
          setRows(normalizeRows(json));
        }
      } catch {
        if (active) {
          setError("Terjadi gangguan jaringan saat memuat rekap.");
          setRows([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [year, month]);

  const totalPagu = rows.reduce((sum, r) => sum + r.paguTahunan, 0);
  const totalBulanIni = rows.reduce((sum, r) => sum + r.bulanIni, 0);
  const totalKumulatif = rows.reduce((sum, r) => sum + r.kumulatif, 0);
  const totalSisa = totalPagu - totalKumulatif;
  const serapanKumulatif =
    totalPagu > 0
      ? ((totalKumulatif / totalPagu) * 100).toLocaleString("id-ID", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : "0,00";

  const bulanIniSubtitle = `Tambahan realisasi pada ${current.label}`;
  const kumulatifSubtitle =
    month === 1 ? "Januari 2026" : `Januari – ${current.label}`;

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
          Lihat realisasi pada bulan berjalan dan angka kumulatif tahun anggaran{" "}
          {year}.
        </p>
      </div>

      {/* Period Switcher + Evaluasi Link */}
      <PeriodeBar month={month} onChangeMonth={setMonth} year={year} />

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* 3 Summary Cards */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Realisasi bulan ini
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
            {loading ? "Memuat..." : formatRupiahCompact(totalBulanIni)}
          </p>
          <p className="mt-2 text-xs text-slate-500">{bulanIniSubtitle}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Realisasi kumulatif
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
            {loading ? "Memuat..." : formatRupiahCompact(totalKumulatif)}
          </p>
          <p className="mt-2 text-xs text-slate-500">{kumulatifSubtitle}</p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-xs font-medium text-slate-500">
            Serapan kumulatif
          </p>
          <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] sm:text-3xl">
            {serapanKumulatif}%
          </p>
          <p className="mt-2 text-xs text-slate-500">
            Dari pagu tahunan {formatRupiahCompact(totalPagu)}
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
            {current.label}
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
                {rows.length === 0 && !loading ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-8 text-center text-sm text-slate-500"
                    >
                      Belum ada data rekap untuk {current.label}.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => {
                    const sisaPagu = row.paguTahunan - row.kumulatif;
                    return (
                      <tr
                        key={`${row.allocationId ?? row.slug}-${row.slug}`}
                        className="transition hover:bg-slate-50/80"
                      >
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          <div>{row.name}</div>
                          {row.code && (
                            <div className="text-[11px] font-normal text-slate-400">
                              {row.code}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahCompact(row.paguTahunan)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahCompact(row.bulanIni)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahCompact(row.kumulatif)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahCompact(sisaPagu)}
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
                    {formatRupiahCompact(totalBulanIni)}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums">
                    {formatRupiahCompact(totalKumulatif)}
                  </td>
                  <td className="px-4 py-4 text-right tabular-nums">
                    {formatRupiahCompact(totalSisa)}
                  </td>
                  <td className="px-6 py-4" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Info Callout */}
        <div className="rounded-xl bg-sky-50/90 px-5 py-3.5 text-xs text-sky-800">
          Realisasi bulanan dan kumulatif diambil dari endpoint /api/anggaran
          (TA {year}). Sisa pagu dihitung terhadap realisasi kumulatif.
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