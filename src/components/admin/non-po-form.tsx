"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import PoStepper, { type PoStage } from "./po-stepper";

type Step = 1 | 2 | 3;

interface NonPoFormState {
  jobId?: number;
  code: string;
  name: string;
  status: "DRAFT" | "IN_PROGRESS" | "COMPLETED";
  notaDinasNumber: string;
  notaDinasAmount: string;
  contractNumber: string;
  contractAmount: string;
  invoiceNumber: string;
  invoiceAmount: string;
  contractAttachmentName: string;
}

const EMPTY_FORM: NonPoFormState = {
  code: "",
  name: "",
  status: "DRAFT",
  notaDinasNumber: "",
  notaDinasAmount: "",
  contractNumber: "",
  contractAmount: "",
  invoiceNumber: "",
  invoiceAmount: "",
  contractAttachmentName: "",
};

const STEP_LABELS = ["Nota Dinas", "Kontrak", "Invoice"] as const;
const STEP_STAGE: Record<Step, PoStage> = { 1: "PR", 2: "PO", 3: "RID" };
const STAGE_STEP: Record<PoStage, Step> = { PR: 1, PO: 2, RID: 3 };

function formatAmount(raw: string) {
  const digits = raw.replace(/\D/g, "");
  return digits ? Number(digits).toLocaleString("id-ID") : "";
}

function fieldClass(disabled: boolean) {
  return `w-full rounded-lg border border-slate-200 px-3 py-2 text-sm ${
    disabled ? "bg-slate-100 text-slate-400" : "bg-white text-slate-900"
  }`;
}

export default function NonPoForm({
  selectedJobId = null,
}: {
  selectedJobId?: number | null;
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [step, setStep] = useState<Step>(1);
  const [savedStep, setSavedStep] = useState<Step>(1);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    void fetch("/api/jobs/non-po", { cache: "no-store" })
      .then((response) => response.json())
      .then((data) => {
        const first = Array.isArray(data.jobs)
          ? data.jobs.find((job: { id: number }) => job.id === selectedJobId) ??
            (selectedJobId ? null : data.jobs[0])
          : null;
        if (!first) return;
        setForm({
          jobId: first.id,
          code: first.code ?? "",
          name: first.name ?? "",
          status: first.status ?? "DRAFT",
          notaDinasNumber: first.notaDinasNumber ?? "",
          notaDinasAmount: first.notaDinasAmount ?? "",
          contractNumber: first.contractNumber ?? "",
          contractAmount: first.contractAmount ?? "",
          invoiceNumber: first.invoiceNumber ?? "",
          invoiceAmount: first.invoiceAmount ?? "",
          contractAttachmentName: first.contractAttachment ?? "",
        });
        setSavedStep(first.invoiceNumber ? 3 : first.contractNumber ? 2 : 1);
      })
      .catch(() => setFeedback("Gagal memuat daftar pekerjaan Non-PO."));
  }, [selectedJobId]);

  function update<K extends keyof NonPoFormState>(key: K, value: NonPoFormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFeedback(null);
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (file && file.type !== "application/pdf") {
      setFeedback("Lampiran kontrak harus berupa PDF.");
      return;
    }
    setAttachment(file);
    update("contractAttachmentName", file?.name ?? "");
  }

  async function save() {
    if (!form.code.trim() || !form.name.trim() || !form.notaDinasNumber.trim()) {
      setFeedback("Kode, nama pekerjaan, dan nomor Nota Dinas wajib diisi.");
      return;
    }
    if (step >= 2 && !form.contractNumber.trim()) {
      setFeedback("Nomor kontrak wajib diisi.");
      return;
    }
    if (step >= 3 && !form.invoiceNumber.trim()) {
      setFeedback("Nomor invoice wajib diisi.");
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      formData.append("payload", JSON.stringify({
        ...form,
        status: step === 3 ? "COMPLETED" : "IN_PROGRESS",
      }));
      if (attachment) formData.append("contractAttachment", attachment);
      const response = await fetch("/api/jobs/non-po", {
        method: form.jobId ? "PATCH" : "POST",
        body: formData,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error ?? "Gagal menyimpan.");
      setForm((previous) => ({
        ...previous,
        jobId: data.jobId ?? previous.jobId,
        status: step === 3 ? "COMPLETED" : "IN_PROGRESS",
      }));
      setSavedStep((previous) => Math.max(previous, step) as Step);
      setFeedback("Data pekerjaan Non-PO berhasil disimpan.");
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Gagal menyimpan.");
    } finally {
      setSaving(false);
    }
  }

  const isStepOne = step === 1;
  const isStepTwo = step === 2;
  const isStepThree = step === 3;

  return (
    <div className="space-y-4">
      <PoStepper
        stage={STEP_STAGE[step]}
        currentStage={STEP_STAGE[savedStep]}
        onSelectStage={(stage) => setStep(STAGE_STEP[stage])}
        labels={{
          PR: { activeLabel: "Nota Dinas · Aktif", idleLabel: "Nota Dinas" },
          PO: { activeLabel: "Kontrak · Aktif", idleLabel: "Kontrak" },
          RID: { activeLabel: "Invoice · Aktif", idleLabel: "Invoice" },
        }}
      />

      <form
        onSubmit={(event) => {
          event.preventDefault();
          void save();
        }}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
      >

      {feedback && (
        <div role="status" className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-800">
          {feedback}
        </div>
      )}

        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {form.name || "Pekerjaan Non-PO"}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {isStepOne
                ? "Catat nomor dan nilai Nota Dinas sebelum melanjutkan ke Kontrak."
                : isStepTwo
                  ? "Catat nomor, nilai, dan unggah lampiran Kontrak sebelum melanjutkan ke Invoice."
                  : "Catat nomor dan nilai Invoice untuk menyelesaikan pekerjaan Non-PO."}
            </p>
          </div>
          <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
            {isStepOne ? "Contoh Nota Dinas" : isStepTwo ? "Tahap Kontrak" : "Tahap Invoice"}
          </span>
        </div>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            1. Identitas Pekerjaan
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Project Number</span>
              <input value={form.code} onChange={(event) => update("code", event.target.value)} disabled={!isStepOne} className={fieldClass(!isStepOne)} />
            </label>
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Project Description</span>
              <input value={form.name} onChange={(event) => update("name", event.target.value)} disabled={!isStepOne} className={fieldClass(!isStepOne)} />
            </label>
          </div>
        </section>

        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            2. Dokumen Nota Dinas
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Nomor Nota Dinas</span>
              <input value={form.notaDinasNumber} onChange={(event) => update("notaDinasNumber", event.target.value)} disabled={!isStepOne} className={fieldClass(!isStepOne)} />
            </label>
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Nilai Nota Dinas</span>
              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input value={form.notaDinasAmount} onChange={(event) => update("notaDinasAmount", formatAmount(event.target.value))} disabled={!isStepOne} className="w-full bg-transparent outline-none" />
              </div>
            </label>
          </div>
        </section>

        <section className={`space-y-3 rounded-xl border p-4 ${isStepTwo ? "border-slate-200 bg-white" : "border-slate-200/80 bg-slate-50/70"}`}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">3. Dokumen Kontrak</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Nomor Kontrak</span>
              <input value={form.contractNumber} onChange={(event) => update("contractNumber", event.target.value)} disabled={!isStepTwo} placeholder={isStepTwo ? "Masukkan nomor kontrak" : "Diisi pada tahap Kontrak"} className={fieldClass(!isStepTwo)} />
            </label>
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Nilai Kontrak</span>
              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input value={form.contractAmount} onChange={(event) => update("contractAmount", formatAmount(event.target.value))} disabled={!isStepTwo} placeholder={isStepTwo ? "0" : "Diisi pada tahap Kontrak"} className="w-full bg-transparent outline-none" />
              </div>
            </label>
          </div>
          <label className="block text-xs">
            <span className="mb-1.5 block font-medium text-slate-700">Lampiran Kontrak (PDF)</span>
            <input type="file" accept="application/pdf" onChange={handleFile} disabled={!isStepTwo} className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600" />
          </label>
        </section>

        <section className={`space-y-3 rounded-xl border p-4 ${isStepThree ? "border-slate-200 bg-white" : "border-slate-200/80 bg-slate-50/70"}`}>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">4. Dokumen Invoice</h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Nomor Invoice</span>
              <input value={form.invoiceNumber} onChange={(event) => update("invoiceNumber", event.target.value)} disabled={!isStepThree} placeholder={isStepThree ? "Masukkan nomor invoice" : "Diisi pada tahap Invoice"} className={fieldClass(!isStepThree)} />
            </label>
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">Nilai Invoice</span>
              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input value={form.invoiceAmount} onChange={(event) => update("invoiceAmount", formatAmount(event.target.value))} disabled={!isStepThree} placeholder={isStepThree ? "0" : "Diisi pada tahap Invoice"} className="w-full bg-transparent outline-none" />
              </div>
            </label>
          </div>
        </section>

        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
          <p className="text-[11px] text-slate-500">Tahap <strong className="text-slate-800">{STEP_LABELS[step - 1]}</strong></p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setForm(EMPTY_FORM)} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700">
              Batalkan
            </button>
            {step < 3 ? (
              <button type="button" onClick={() => setStep((step + 1) as Step)} disabled={step > savedStep} className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 disabled:opacity-40">
                Lanjut ke {step === 1 ? "Kontrak" : "Invoice"}
              </button>
            ) : null}
            <button type="submit" disabled={saving} className="rounded-lg bg-[#084c7e] px-4 py-2 text-xs font-medium text-white disabled:opacity-40">
              {saving ? "Menyimpan..." : step === 3 ? "Selesaikan" : "Simpan"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
