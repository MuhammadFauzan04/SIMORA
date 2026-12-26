"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar } from "lucide-react";
import { DashboardShell } from "@/components/dashboard-shell";

type PeriodeKey = `${number}-${"01" | "02" | "03" | "04" | "05" | "06" | "07" | "08" | "09" | "10" | "11" | "12"}`;

interface SerapanHistorisItem {
  slug: string;
  name: string;
  persen: number;
}

interface TindakLanjutApiRow {
  slug: string;
  name: string;
  realisasi: number;
  tahapSaatIni: string;
  tindakLanjut: string;
  pagu?: number;
  persen?: number;
  jobCount?: number;
  completedJobCount?: number;
}

interface EvaluasiApiResponse {
  periode: string;
  totalPagu: number;
  totalRealisasi: number;
  saving: number;
  foundAvailable: number;
  serapanPercent?: number;
  jobCount?: number;
  completedJobCount?: number;
  posCount?: number;
  historis: SerapanHistorisItem[];
  prioritas: {
    badge: string;
    title: string;
    description: string;
    href: string;
  } | null;
  tindakLanjut: TindakLanjutApiRow[];
  error?: string;
}

const MONTHS = [
  { value: "01", label: "Januari", short: "Jan" },
  { value: "02", label: "Februari", short: "Feb" },
  { value: "03", label: "Maret", short: "Mar" },
  { value: "04", label: "April", short: "Apr" },
  { value: "05", label: "Mei", short: "Mei" },
  { value: "06", label: "Juni", short: "Jun" },
  { value: "07", label: "Juli", short: "Jul" },
  { value: "08", label: "Agustus", short: "Agu" },
  { value: "09", label: "September", short: "Sep" },
  { value: "10", label: "Oktober", short: "Okt" },
  { value: "11", label: "November", short: "Nov" },
  { value: "12", label: "Desember", short: "Des" },
] as const;

type MonthValue = (typeof MONTHS)[number]["value"];

const DEFAULT_YEAR = "2026";
const DEFAULT_PERIOD: PeriodeKey = "2026-11";

function isValidPeriode(value: string | null): value is PeriodeKey {
  return Boolean(value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value));
}

function parsePeriode(periode: string): { year: string; month: MonthValue } {
  if (!isValidPeriode(periode)) {
    return { year: DEFAULT_YEAR, month: "11" };
  }
  const [year, month] = periode.split("-") as [string, MonthValue];
  return { year, month };
}

function formatPeriodeLabel(periode: string): string {
  const { year, month } = parsePeriode(periode);
  const found = MONTHS.find((m) => m.value === month);
  return `${found?.label ?? month} ${year}`;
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

function formatRupiahPenuh(amount: number): string {
  return `Rp ${amount.toLocaleString("id-ID")}`;
}

export default function EvaluasiAnggaranPage() {
  const [periode, setPeriode] = useState<PeriodeKey>(() => {
    if (typeof window === "undefined") return DEFAULT_PERIOD;
    const param = new URLSearchParams(window.location.search).get("periode");
    return isValidPeriode(param) ? param : DEFAULT_PERIOD;
  });
  const [data, setData] = useState<EvaluasiApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const { year: activeYear, month: activeMonth } = useMemo(
    () => parsePeriode(data?.periode ?? periode),
    [data?.periode, periode],
  );
  const selectedMonth = parsePeriode(periode).month;
  const periodeLabel = formatPeriodeLabel(periode);
  const rekapHref = `/user/rekap-bulanan?periode=${periode}`;

  function updatePeriode(next: PeriodeKey) {
    setPeriode(next);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("periode", next);
      window.history.replaceState({}, "", url);
    }
  }

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/evaluasi?periode=${periode}`, {
          cache: "no-store",
          credentials: "include",
        });
        const json = (await res.json()) as EvaluasiApiResponse;

        if (!res.ok) {
          if (active) {
            setError(json.error ?? `Gagal memuat evaluasi (HTTP ${res.status}).`);
            setData(null);
          }
          return;
        }

        if (active) {
          setData(json);
        }
      } catch {
        if (active) {
          setError("Terjadi gangguan jaringan saat memuat evaluasi.");
          setData(null);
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
  }, [periode]);

  const posAnggaranLabel = loading
    ? "Memuat..."
    : formatRupiahCompact(data?.totalPagu ?? 0);
  const realisasiAnggaranLabel = loading
    ? "Memuat..."
    : formatRupiahPenuh(data?.totalRealisasi ?? 0);
  const savingLabel = loading
    ? "Memuat..."
    : formatRupiahCompact(data?.saving ?? 0);
  const foundAvailableLabel = loading
    ? "Memuat..."
    : formatRupiahCompact(data?.foundAvailable ?? 0);

  const serapanKumulatif = useMemo(() => {
    if (typeof data?.serapanPercent === "number") return data.serapanPercent;
    const pagu = data?.totalPagu ?? 0;
    if (pagu <= 0) return 0;
    return Math.round(((data?.totalRealisasi ?? 0) / pagu) * 100);
  }, [data?.serapanPercent, data?.totalPagu, data?.totalRealisasi]);

  const historis = data?.historis ?? [];
  const prioritas = data?.prioritas ?? {
    badge: "Serapan terendah",
    title: "Belum ada data prioritas",
    description: "Belum ada pos anggaran aktif untuk periode ini.",
    href: "/user/anggaran",
  };
  const tindakLanjut = data?.tindakLanjut ?? [];

  return (
    <DashboardShell
      currentPage="Evaluasi"
      unitName="PLN UPB Tello"
      city="MAKASSAR"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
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

          <div className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <Calendar size={14} className="text-sky-700" />
            <span>Periode aktif:</span>
            <strong className="font-bold text-[#082f49]">{periodeLabel}</strong>
            <span className="text-slate-300">·</span>
            <span className="font-semibold text-sky-700 tabular-nums">
              Serapan {serapanKumulatif}%
            </span>
          </div>
        </div>

        {/* Period Switcher (Januari - Desember) */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="periode-bulan-select"
                className="text-xs font-semibold text-slate-600"
              >
                Bulan evaluasi
              </label>
              <select
                id="periode-bulan-select"
                value={selectedMonth}
                onChange={(e) =>
                  updatePeriode(`${activeYear}-${e.target.value}` as PeriodeKey)
                }
                className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-[#082f49] outline-none transition focus:border-sky-500 focus:bg-white"
              >
                {MONTHS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label} {activeYear}
                  </option>
                ))}
              </select>

              <div className="hidden items-center gap-1 sm:flex">
                {(["01", "03", "06", "09", "11", "12"] as MonthValue[]).map(
                  (m) => {
                    const candidate = `${activeYear}-${m}` as PeriodeKey;
                    const isCurrent = selectedMonth === m;
                    const label = MONTHS.find((item) => item.value === m)?.short;
                    return (
                      <button
                        key={m}
                        type="button"
                        onClick={() => updatePeriode(candidate)}
                        className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                          isCurrent
                            ? "bg-[#083358] text-white"
                            : "text-slate-600 hover:bg-slate-100"
                        }`}
                      >
                        {label}
                      </button>
                    );
                  },
                )}
              </div>
            </div>

            <Link
              href={rekapHref}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-sky-700 transition hover:border-sky-200 hover:bg-sky-50"
            >
              Buka rekap bulanan <ArrowRight size={13} />
            </Link>
          </div>

          {/* Strip 12 bulan untuk akses cepat */}
          <div className="grid grid-cols-4 gap-1.5 border-t border-slate-100 pt-2.5 sm:grid-cols-6 lg:grid-cols-12">
            {MONTHS.map((m) => {
              const isSelected = m.value === selectedMonth;
              const isDbPeriod = m.value === activeMonth && data?.periode === periode;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() =>
                    updatePeriode(`${activeYear}-${m.value}` as PeriodeKey)
                  }
                  className={`relative rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? "bg-[#083358] text-white shadow-sm"
                      : "bg-slate-50 text-slate-700 hover:bg-slate-100"
                  }`}
                >
                  {m.short}
                  {isDbPeriod && (
                    <span
                      aria-hidden="true"
                      className={`ml-1 inline-block h-1.5 w-1.5 rounded-full ${
                        isSelected ? "bg-sky-300" : "bg-sky-600"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* 4 KPI Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">
              Pos anggaran aktif
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49]">
              {posAnggaranLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {loading
                ? "Memuat..."
                : `${data?.posCount ?? 0} pos · ${data?.jobCount ?? 0} pekerjaan`}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">
              Realisasi anggaran
            </p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49] tabular-nums">
              {realisasiAnggaranLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              {loading
                ? "Memuat..."
                : `Selesai ${data?.completedJobCount ?? 0}/${data?.jobCount ?? 0} pekerjaan`}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Saving</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49]">
              {savingLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Pagu dikurangi realisasi kumulatif
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <p className="text-xs font-medium text-slate-500">Found Available</p>
            <p className="mt-2 text-2xl font-extrabold tracking-tight text-[#082f49]">
              {foundAvailableLabel}
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Selisih PO dan RID pada pekerjaan terkait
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
              {historis.length === 0 ? (
                <p className="text-xs text-slate-500">
                  {loading
                    ? "Memuat serapan..."
                    : "Belum ada data serapan untuk periode ini."}
                </p>
              ) : (
                historis.map((item) => (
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
                        style={{
                          width: `${Math.max(0, Math.min(100, item.persen))}%`,
                        }}
                      />
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Prioritas evaluasi */}
          <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
            <div className="space-y-3">
              <h2 className="text-base font-extrabold text-[#082f49]">
                Prioritas evaluasi
              </h2>
              <span className="inline-flex rounded-md bg-sky-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-sky-700">
                {prioritas.badge}
              </span>
              <h3 className="text-lg font-extrabold text-[#082f49]">
                {prioritas.title}
              </h3>
              <p className="text-sm leading-relaxed text-slate-600">
                {prioritas.description}
              </p>
            </div>

            <div className="mt-5">
              <Link
                href={prioritas.href}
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
                    <th className="px-4 py-4 text-right">Pagu</th>
                    <th className="px-4 py-4 text-right">Realisasi anggaran</th>
                    <th className="px-4 py-4 text-right">Serapan</th>
                    <th className="px-4 py-4">Tahap saat ini</th>
                    <th className="px-6 py-4">Tindak lanjut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tindakLanjut.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-8 text-center text-sm text-slate-500"
                      >
                        {loading
                          ? "Memuat data tindak lanjut..."
                          : `Belum ada data tindak lanjut untuk ${periodeLabel}.`}
                      </td>
                    </tr>
                  ) : (
                    tindakLanjut.map((row) => (
                      <tr
                        key={row.slug}
                        className="transition hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-4 font-semibold text-slate-900">
                          {row.name}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-600 tabular-nums">
                          {formatRupiahPenuh(row.pagu ?? 0)}
                        </td>
                        <td className="px-4 py-4 text-right font-medium text-slate-700 tabular-nums">
                          {formatRupiahPenuh(row.realisasi)}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-sky-700 tabular-nums">
                          {row.persen ?? 0}%
                        </td>
                        <td className="px-4 py-4 text-xs font-semibold text-slate-700">
                          {row.tahapSaatIni}
                        </td>
                        <td className="px-6 py-4 text-xs text-slate-600">
                          {row.tindakLanjut}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </div>
    </DashboardShell>
  );
}