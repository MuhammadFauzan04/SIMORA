"use client";

import { useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/sidebar";
import NonPoForm from "@/components/admin/non-po-form";

interface NonPoJobSummary {
  id: number;
  code: string;
  name: string;
  status: string;
  contractNumber?: string | null;
  invoiceNumber?: string | null;
}

export default function InisiasiPekerjaanNonPoPage() {
  const [jobs, setJobs] = useState<NonPoJobSummary[]>([]);
  const [search, setSearch] = useState("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);

  useEffect(() => {
    void fetch("/api/jobs/non-po", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => setJobs(Array.isArray(data.jobs) ? data.jobs : []));
  }, []);

  const filteredJobs = jobs.filter((job) =>
    `${job.code} ${job.name} ${job.status}`
      .toLowerCase()
      .includes(search.trim().toLowerCase())
  );

  function startNewJob() {
    setSelectedJobId(null);
    setSearch("");
    setPickerOpen(false);
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f4f7fa] text-slate-900">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex h-13 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Keuangan &amp; Anggaran</span>
            <span>›</span>
            <span className="font-medium text-slate-700">
              Inisiasi Pekerjaan Non-PO
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-[#084c7e]">
              Mode Admin
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              Tahun anggaran 2026
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto space-y-4 px-6 py-6">
          <div className="mx-auto max-w-6xl space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-[#084c7e]">
                Administrasi / Pekerjaan
              </p>
              <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                Inisiasi Pekerjaan Non-PO
              </h1>
              <p className="text-xs text-slate-500">
                Catat dokumen secara berurutan: Nota Dinas, Kontrak, lalu Invoice.
              </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative w-80">
                  <input
                    type="search"
                    aria-label="Cari dan pilih pekerjaan Non-PO"
                    value={search}
                    onFocus={() => setPickerOpen(true)}
                    onChange={(event) => {
                      setSearch(event.target.value);
                      setPickerOpen(true);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") setPickerOpen(false);
                      if (event.key === "Enter" && filteredJobs.length > 0) {
                        event.preventDefault();
                        setSelectedJobId(filteredJobs[0].id);
                        setSearch(`${filteredJobs[0].code} - ${filteredJobs[0].name}`);
                        setPickerOpen(false);
                      }
                    }}
                    placeholder="Cari kode, nama, atau status..."
                    className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-xs text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100"
                  />
                  <button
                    type="button"
                    aria-label="Buka daftar pekerjaan"
                    onClick={() => setPickerOpen((open) => !open)}
                    className="absolute inset-y-0 right-2 my-auto h-7 rounded px-1.5 text-slate-400 hover:bg-slate-50"
                  >
                    ▾
                  </button>
                  {pickerOpen && (
                    <div className="absolute right-0 top-full z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                      {filteredJobs.length > 0 ? (
                        filteredJobs.map((job) => (
                          <button
                            type="button"
                            key={job.id}
                            onClick={() => {
                              setSelectedJobId(job.id);
                              setSearch(`${job.code} - ${job.name}`);
                              setPickerOpen(false);
                            }}
                            className="block w-full px-3 py-2 text-left text-xs hover:bg-sky-50"
                          >
                            <span className="block truncate font-medium text-slate-800">
                              {job.code} — {job.name}
                            </span>
                            <span className="text-[10px] text-slate-500">#{job.id} · {job.status}</span>
                          </button>
                        ))
                      ) : (
                        <div className="px-3 py-3 text-xs text-slate-500">Pekerjaan tidak ditemukan.</div>
                      )}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={startNewJob}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  + Pekerjaan Baru
                </button>
              </div>
            </div>
            <NonPoForm key={selectedJobId ?? "new"} selectedJobId={selectedJobId} />
          </div>
        </main>
      </div>
    </div>
  );
}
