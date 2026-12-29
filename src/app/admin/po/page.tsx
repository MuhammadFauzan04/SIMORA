"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import AdminSidebar from "@/components/admin/sidebar";
import PoInitiationForm, {
  type BudgetAllocationOption,
  type JobStatusValue,
  type PoFormSubmitPayload,
  type PoFormValues,
} from "@/components/admin/po-initiation-form";
import type { PoStage } from "@/components/admin/po-stepper";

interface JobSummary {
  id: number;
  code: string;
  name: string;
  status: JobStatusValue;
  stage: PoStage;
  vendorName?: string | null;
  contractStart?: string | null;
  contractEnd?: string | null;
  budgetSources?: { budgetAllocationId: number; amount: string }[];
  prDocument?: {
    docNumber: string;
    docDate: string;
    amount: string;
    attachment?: string | null;
  } | null;
  poDocument?: {
    docNumber: string;
    docDate: string;
    amount: string;
    isFinal: boolean;
    attachment?: string | null;
  } | null;
  ridDocument?: {
    docNumber: string;
    docDate: string;
    amount: string;
    attachment?: string | null;
  } | null;
}

function mapJobToFormValues(job: JobSummary): Partial<PoFormValues> {
  return {
    code: job.code,
    name: job.name,
    status: job.status,
    vendorName: job.vendorName ?? "",
    contractStart: job.contractStart ? job.contractStart.slice(0, 10) : "",
    contractEnd: job.contractEnd ? job.contractEnd.slice(0, 10) : "",
    budgetSources:
      job.budgetSources && job.budgetSources.length > 0
        ? job.budgetSources.map((s) => ({
            budgetAllocationId: String(s.budgetAllocationId),
            amount: s.amount,
          }))
        : [{ budgetAllocationId: "", amount: "0" }],
    prDocNumber: job.prDocument?.docNumber ?? "",
    prDocDate: job.prDocument?.docDate
      ? job.prDocument.docDate.slice(0, 10)
      : "",
    prAmount: job.prDocument?.amount ?? "0",
    prAttachmentName: job.prDocument?.attachment ?? "",
    poDocNumber: job.poDocument?.docNumber ?? "",
    poDocDate: job.poDocument?.docDate ? job.poDocument.docDate.slice(0, 10) : "",
    poAmount: job.poDocument?.amount ?? "",
    poIsFinal: job.poDocument?.isFinal ?? false,
    poAttachmentName: job.poDocument?.attachment ?? "",
    ridDocNumber: job.ridDocument?.docNumber ?? "",
    ridDocDate: job.ridDocument?.docDate
      ? job.ridDocument.docDate.slice(0, 10)
      : "",
    ridAmount: job.ridDocument?.amount ?? "",
    ridAttachmentName: job.ridDocument?.attachment ?? "",
    progressStageLabel: job.stage,
    progressDescription: "",
  };
}

export default function AdminPage() {
  const router = useRouter();

  const [jobs, setJobs] = useState<JobSummary[]>([]);
  const [selectedJobId, setSelectedJobId] = useState<number | null>(null);
  const [editorStage, setEditorStage] = useState<PoStage>("PR");
  const [editorValues, setEditorValues] = useState<
    Partial<PoFormValues> | undefined
  >(undefined);
  const [budgetAllocations, setBudgetAllocations] = useState<
    BudgetAllocationOption[]
  >([]);
  const [jobSearch, setJobSearch] = useState("");
  const [isJobPickerOpen, setIsJobPickerOpen] = useState(false);

  const [isLoadingJobs, setIsLoadingJobs] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const loadJobs = useCallback(async () => {
    setIsLoadingJobs(true);
    try {
      const res = await fetch("/api/jobs/po", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      const list: JobSummary[] = Array.isArray(data)
        ? data
        : Array.isArray(data.jobs)
          ? data.jobs
          : [];
      setJobs(list);
      setBudgetAllocations(
        Array.isArray(data.budgetAllocations) ? data.budgetAllocations : []
      );
    } catch {
      // Abaikan error load awal agar halaman tetap bisa dipakai
    } finally {
      setIsLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    void loadJobs();
  }, [loadJobs]);

  function handleSelectJobForEdit(jobIdRaw: string) {
    setFeedback(null);
    if (!jobIdRaw) {
      handleStartNewJob();
      return;
    }

    const id = Number(jobIdRaw);
    const found = jobs.find((j) => j.id === id);
    if (!found) return;

    setSelectedJobId(found.id);
    setEditorStage(found.stage ?? "PR");
    setEditorValues(mapJobToFormValues(found));
    setJobSearch(`${found.code} - ${found.name}`);
    setIsJobPickerOpen(false);
  }

  function handleStartNewJob() {
    setSelectedJobId(null);
    setEditorStage("PR");
    setEditorValues(undefined);
    setFeedback(null);
    setJobSearch("");
  }

  const normalizedJobSearch = jobSearch.trim().toLowerCase();
  const filteredJobs = jobs.filter((job) => {
    const searchable = `${job.code} ${job.name} ${job.stage} ${job.status}`
      .toLowerCase()
      .trim();
    return searchable.includes(normalizedJobSearch);
  });

  async function handleLogout() {
    setLoggingOut(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/auth/logout", { method: "POST" });
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: "Gagal keluar dari sesi. Silakan coba lagi.",
        });
        setLoggingOut(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Terjadi gangguan jaringan saat logout.",
      });
      setLoggingOut(false);
    }
  }

  async function handleSubmit(
    payload: PoFormSubmitPayload,
    mode: "create" | "update"
  ) {
    if (mode === "update" && !selectedJobId) {
      setFeedback({
        type: "error",
        message: "Pilih pekerjaan terlebih dahulu sebelum menekan Update.",
      });
      return;
    }

    const trimmedCode = payload.values.code.trim();
    if (!trimmedCode) {
      setFeedback({
        type: "error",
        message: "Kode pekerjaan (Job.code) wajib diisi.",
      });
      return;
    }

    const normalizedPayloadValues: PoFormValues = {
      ...payload.values,
      code: trimmedCode,
      name: payload.values.name.trim(),
    };

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("jobType", "PO");
      formData.append("stage", payload.stage);
      formData.append("mode", mode);
      formData.append("code", normalizedPayloadValues.code);
      if (selectedJobId) {
        formData.append("jobId", String(selectedJobId));
      }
      formData.append("payload", JSON.stringify(normalizedPayloadValues));

      if (payload.attachments.pr) {
        formData.append("prAttachment", payload.attachments.pr);
      }
      if (payload.attachments.po) {
        formData.append("poAttachment", payload.attachments.po);
      }
      if (payload.attachments.rid) {
        formData.append("ridAttachment", payload.attachments.rid);
      }

      const res = await fetch("/api/jobs/po", {
        method: mode === "create" ? "POST" : "PATCH",
        body: formData,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({
          type: "error",
          message:
            data.error ??
            `Gagal menyimpan data pekerjaan PO (HTTP ${res.status}).`,
        });
        return;
      }

      const savedJob: JobSummary | undefined = data.job ?? data;
      await loadJobs();

      if (savedJob?.id) {
        setSelectedJobId(savedJob.id);
        setEditorStage(savedJob.stage ?? payload.stage);
        setEditorValues(mapJobToFormValues(savedJob));
      }

      setFeedback({
        type: "success",
        message:
          mode === "create"
            ? "Pekerjaan baru berhasil disimpan (mode Edit aktif)."
            : "Perubahan pekerjaan berhasil diperbarui.",
      });
    } catch {
      setFeedback({
        type: "error",
        message: "Terjadi gangguan jaringan saat menyimpan pekerjaan PO.",
      });
    } finally {
      setIsSubmitting(false);
    }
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
              Inisiasi Pekerjaan PO
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-[#084c7e]">
              Mode Admin
            </span>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
              Tahun anggaran 2026
            </span>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            >
              {loggingOut ? "Keluar..." : "↪ Keluar"}
            </button>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto space-y-4 px-6 py-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-widest text-[#084c7e]">
                Administrasi / Pekerjaan
              </div>
              <h1 className="mt-0.5 text-2xl font-bold tracking-tight text-slate-900">
                Inisiasi Pekerjaan PO
              </h1>
              <p className="text-xs text-slate-500">
                Buat pekerjaan baru (Save) atau pilih pekerjaan tersimpan untuk
                mengedit &amp; menaikkan tahap (Update).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-80">
                <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-slate-400">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-4 w-4 fill-none stroke-current"
                    strokeWidth="1.8"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m16 16 4 4" />
                  </svg>
                </span>
                <input
                  type="search"
                  aria-label="Cari dan pilih pekerjaan"
                  value={jobSearch}
                  disabled={isLoadingJobs || isSubmitting}
                  onFocus={() => setIsJobPickerOpen(true)}
                  onChange={(event) => {
                    setJobSearch(event.target.value);
                    setIsJobPickerOpen(true);
                    if (selectedJobId) {
                      setSelectedJobId(null);
                      setEditorStage("PR");
                      setEditorValues(undefined);
                    }
                  }}
                  onKeyDown={(event) => {
                    if (event.key === "Escape") setIsJobPickerOpen(false);
                    if (event.key === "Enter" && filteredJobs.length > 0) {
                      event.preventDefault();
                      handleSelectJobForEdit(String(filteredJobs[0].id));
                    }
                  }}
                  placeholder={
                    isLoadingJobs
                      ? "Memuat daftar pekerjaan..."
                      : "Cari kode, nama, atau tahap..."
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-9 text-xs text-slate-700 shadow-sm outline-none transition placeholder:text-slate-400 focus:border-sky-400 focus:ring-2 focus:ring-sky-100 disabled:bg-slate-50"
                />
                <button
                  type="button"
                  aria-label={
                    isJobPickerOpen ? "Tutup daftar pekerjaan" : "Buka daftar pekerjaan"
                  }
                  onClick={() => setIsJobPickerOpen((open) => !open)}
                  className="absolute inset-y-0 right-2 my-auto h-7 rounded px-1.5 text-slate-400 hover:bg-slate-50"
                >
                  ▾
                </button>

                {isJobPickerOpen && (
                  <div className="absolute right-0 top-full z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg">
                    {filteredJobs.length > 0 ? (
                      filteredJobs.map((job) => (
                        <button
                          type="button"
                          key={job.id}
                          onClick={() => handleSelectJobForEdit(String(job.id))}
                          className="flex w-full items-start justify-between gap-3 px-3 py-2 text-left text-xs hover:bg-sky-50"
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-slate-800">
                              {job.code} — {job.name}
                            </span>
                            <span className="mt-0.5 block text-[10px] text-slate-500">
                              #{job.id} · {job.status}
                            </span>
                          </span>
                          <span className="shrink-0 rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-medium text-sky-700">
                            {job.stage}
                          </span>
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-3 text-xs text-slate-500">
                        Pekerjaan tidak ditemukan.
                      </div>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleStartNewJob}
                disabled={isSubmitting}
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                + Pekerjaan Baru
              </button>
            </div>
          </div>

          {feedback && (
            <div
              role="status"
              className={`rounded-lg border px-4 py-2.5 text-xs ${
                feedback.type === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-red-200 bg-red-50 text-red-700"
              }`}
            >
              {feedback.message}
            </div>
          )}

          <PoInitiationForm
            key={selectedJobId ?? "new-job"}
            budgetAllocations={budgetAllocations}
            selectedJobId={selectedJobId}
            initialStage={editorStage}
            initialValues={editorValues}
            isSubmitting={isSubmitting}
            onSubmit={handleSubmit}
          />
        </main>
      </div>
    </div>
  );
}