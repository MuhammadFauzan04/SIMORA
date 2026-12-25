"use client";

import { useRouter } from "next/navigation";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { FormEvent } from "react";
import { Calendar, ChevronRight, Info, LogOut, Search } from "lucide-react";

export function Topbar({
  sectionLabel = "Keuangan & Anggaran",
  currentPage = "Dashboard",
  fiscalYear = "Tahun anggaran 2026",
  showSimulationBadge = true,
}: {
  sectionLabel?: string;
  currentPage?: string;
  fiscalYear?: string;
  showSimulationBadge?: boolean;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [loggingOut, setLoggingOut] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [searchQuery, setSearchQuery] = useState(searchParams.get("q") ?? "");
  const fiscalYearValue = searchParams.get("tahun") ?? fiscalYear.replace(/\D/g, "") ?? "2026";
  const years = ["2024", "2025", "2026", "2027"];

  function updateQuery(key: "q" | "tahun", value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    return params.toString();
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const query = searchQuery.trim();
    const target = pathname.startsWith("/user/")
      ? pathname
      : "/user/dashboard";
    const params = new URLSearchParams(searchParams.toString());
    if (query) {
      params.set("q", query);
    } else {
      params.delete("q");
    }
    router.replace(`${target}?${params.toString()}`);
  }

  function handleYearChange(year: string) {
    const query = updateQuery("tahun", year);
    router.replace(`${pathname}?${query}`);
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoggingOut(false);
      setShowLogoutConfirm(false);
    }
  }

  function confirmLogout() {
    void handleLogout();
  }

  function closeLogoutConfirm() {
    if (!loggingOut) {
      setShowLogoutConfirm(false);
    }
  }

  return (
    <header className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-6 py-3.5 lg:px-8">
      <div className="flex items-center gap-2 text-sm">
        <span className="text-slate-500">{sectionLabel}</span>
        <ChevronRight size={14} className="text-slate-400" />
        <span className="font-semibold text-slate-900">{currentPage}</span>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <form
          onSubmit={handleSearch}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1"
        >
          <Search size={14} className="ml-1 shrink-0 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="Cari pos anggaran"
            aria-label="Cari pos anggaran"
            className="w-28 bg-transparent py-0.5 text-xs text-slate-700 outline-none placeholder:text-slate-400 sm:w-40"
          />
          <button
            type="submit"
            className="rounded-md px-2 py-1 text-xs font-semibold text-sky-700 transition hover:bg-sky-100"
          >
            Cari
          </button>
        </form>

        {showSimulationBadge && (
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700">
            <Info size={14} />
            Data simulasi
          </span>
        )}

        <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-medium text-slate-700">
          <Calendar size={14} className="text-slate-500" />
          <span className="sr-only">Tahun anggaran</span>
          <select
            value={fiscalYearValue}
            onChange={(event) => handleYearChange(event.target.value)}
            aria-label="Tahun anggaran"
            className="cursor-pointer bg-transparent pr-1 outline-none"
          >
            {years.map((year) => (
              <option key={year} value={year}>
                Tahun anggaran {year}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          onClick={() => setShowLogoutConfirm(true)}
          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition hover:bg-sky-100 disabled:opacity-60"
        >
          <LogOut size={14} />
          Keluar
        </button>
      </div>

      {showLogoutConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-[2px]"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeLogoutConfirm();
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-sky-50 text-sky-700">
              <LogOut size={20} />
            </div>
            <h2 id="logout-title" className="mt-4 text-lg font-bold text-slate-900">
              Keluar dari akun?
            </h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">
              Anda akan keluar dari portal. Pastikan data yang sedang dikerjakan sudah tersimpan.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={closeLogoutConfirm}
                disabled={loggingOut}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={confirmLogout}
                disabled={loggingOut}
                className="rounded-lg bg-sky-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-sky-700 disabled:opacity-60"
              >
                {loggingOut ? "Keluar..." : "Ya, keluar"}
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}