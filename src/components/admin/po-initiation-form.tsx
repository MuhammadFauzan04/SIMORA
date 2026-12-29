"use client";

import { useMemo, useState } from "react";
import PosSelection from "./pos-selection";
import PoStepper, { type PoStage } from "./po-stepper";

export type JobStatusValue = "DRAFT" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface BudgetAllocationOption {
  id: number; // BudgetAllocation.id
  label: string; // mis. "OPS-01 · Operasi sistem (TA 2026)"
  paguAmount?: string;
}

export interface JobBudgetSourceInput {
  budgetAllocationId: string; // stringified BudgetAllocation.id
  amount: string; // decimal/formatted string
}

export interface PoFormValues {
  // Job
  code: string;
  name: string;
  status: JobStatusValue;
  vendorName: string;
  contractStart: string; // YYYY-MM-DD
  contractEnd: string; // YYYY-MM-DD

  // JobBudgetSource[] (multi-pos)
  budgetSources: JobBudgetSourceInput[];

  // PrDocument
  prDocNumber: string;
  prDocDate: string; // YYYY-MM-DD
  prAmount: string;
  prAttachmentName?: string;

  // PoDocument
  poDocNumber: string;
  poDocDate: string; // YYYY-MM-DD
  poAmount: string;
  poIsFinal: boolean;
  poAttachmentName?: string;

  // RidDocument
  ridDocNumber: string;
  ridDocDate: string; // YYYY-MM-DD
  ridAmount: string;
  ridAttachmentName?: string;

  // JobProgressUpdate
  progressStageLabel: string;
  progressDescription: string;
}

export interface PoFormSubmitPayload {
  stage: PoStage;
  values: PoFormValues;
  attachments: {
    pr: File | null;
    po: File | null;
    rid: File | null;
  };
}

interface PoInitiationFormProps {
  budgetAllocations: BudgetAllocationOption[];
  selectedJobId?: number | null;
  initialStage?: PoStage;
  initialValues?: Partial<PoFormValues>;
  isSubmitting?: boolean;
  onSubmit?: (
    payload: PoFormSubmitPayload,
    mode: "create" | "update"
  ) => void | Promise<void>;
}

const STANDARD_STAGE_LABELS = ["PR", "PO", "RID"] as const;

/**
 * Mendukung format Indonesia (12.000.000 / 12.000.000,50)
 * maupun format standar (12000000.50).
 */
export function normalizeNumeric(raw: string): number {
  const trimmed = raw.replace(/\s+/g, "").replace(/Rp/gi, "");
  if (!trimmed) return 0;

  let normalized = trimmed;
  if (trimmed.includes(",") && trimmed.includes(".")) {
    const lastComma = trimmed.lastIndexOf(",");
    const lastDot = trimmed.lastIndexOf(".");
    if (lastComma > lastDot) {
      normalized = trimmed.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = trimmed.replace(/,/g, "");
    }
  } else if (trimmed.includes(",")) {
    const parts = trimmed.split(",");
    if (parts.length === 2 && parts[1].length <= 2) {
      normalized = `${parts[0].replace(/\./g, "")}.${parts[1]}`;
    } else {
      normalized = trimmed.replace(/,/g, "");
    }
  } else if (trimmed.includes(".")) {
    const dotGroups = trimmed.split(".");
    const isThousandsOnly =
      dotGroups.length > 1 &&
      dotGroups.slice(1).every((group) => group.length === 3);
    if (isThousandsOnly) {
      normalized = dotGroups.join("");
    }
  }

  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

function buildInitialValues(initial?: Partial<PoFormValues>): PoFormValues {
  const sources =
    initial?.budgetSources && initial.budgetSources.length > 0
      ? initial.budgetSources
      : [{ budgetAllocationId: "", amount: "0" }];

  return {
    code: initial?.code ?? "",
    name: initial?.name ?? "",
    status: initial?.status ?? "DRAFT",
    vendorName: initial?.vendorName ?? "",
    contractStart: initial?.contractStart ?? "",
    contractEnd: initial?.contractEnd ?? "",
    budgetSources: sources,
    prDocNumber: initial?.prDocNumber ?? "",
    prDocDate: initial?.prDocDate ?? "",
    prAmount: initial?.prAmount ?? "0",
    prAttachmentName: initial?.prAttachmentName ?? "",
    poDocNumber: initial?.poDocNumber ?? "",
    poDocDate: initial?.poDocDate ?? "",
    poAmount: initial?.poAmount ?? "",
    poIsFinal: initial?.poIsFinal ?? false,
    poAttachmentName: initial?.poAttachmentName ?? "",
    ridDocNumber: initial?.ridDocNumber ?? "",
    ridDocDate: initial?.ridDocDate ?? "",
    ridAmount: initial?.ridAmount ?? "",
    ridAttachmentName: initial?.ridAttachmentName ?? "",
    progressStageLabel: initial?.progressStageLabel ?? "PR",
    progressDescription: initial?.progressDescription ?? "",
  };
}

function attachmentFileName(attachment?: string) {
  if (!attachment) return "";
  return attachment.split("/").pop()?.split("?")[0] ?? attachment;
}

export default function PoInitiationForm({
  budgetAllocations,
  selectedJobId = null,
  initialStage = "PR",
  initialValues,
  isSubmitting = false,
  onSubmit,
}: PoInitiationFormProps) {
  const [stage, setStage] = useState<PoStage>(initialStage);
  const [values, setValues] = useState<PoFormValues>(() =>
    buildInitialValues(initialValues)
  );
  const [customStageLabel, setCustomStageLabel] = useState(() => {
    const initialLabel = initialValues?.progressStageLabel ?? "";
    return initialLabel &&
      !STANDARD_STAGE_LABELS.includes(
        initialLabel as (typeof STANDARD_STAGE_LABELS)[number]
      )
      ? initialLabel
      : "";
  });
  const [attachments, setAttachments] = useState<{
    pr: File | null;
    po: File | null;
    rid: File | null;
  }>({ pr: null, po: null, rid: null });
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const isEditing = Boolean(selectedJobId);
  const isPoStage = stage === "PO" || stage === "RID";
  const isRidStage = stage === "RID";
  const isDraft = values.status === "DRAFT";

  const selectedDropdownStage = STANDARD_STAGE_LABELS.includes(
    values.progressStageLabel as (typeof STANDARD_STAGE_LABELS)[number]
  )
    ? values.progressStageLabel
    : "LAINNYA";

  function setField<K extends keyof PoFormValues>(key: K, val: PoFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: val }));
    if (errorMsg) setErrorMsg(null);
    if (statusMsg) setStatusMsg(null);
  }

  function updateBudgetSource(
    index: number,
    patch: Partial<JobBudgetSourceInput>
  ) {
    setValues((prev) => ({
      ...prev,
      budgetSources: prev.budgetSources.map((src, i) =>
        i === index ? { ...src, ...patch } : src
      ),
    }));
    if (errorMsg) setErrorMsg(null);
  }

  function addBudgetSource() {
    setValues((prev) => ({
      ...prev,
      budgetSources: [
        ...prev.budgetSources,
        { budgetAllocationId: "", amount: "0" },
      ],
    }));
  }

  function removeBudgetSource(index: number) {
    setValues((prev) => {
      if (prev.budgetSources.length <= 1) return prev;
      return {
        ...prev,
        budgetSources: prev.budgetSources.filter((_, i) => i !== index),
      };
    });
  }

  function selectBudgetAllocation(allocationId: number) {
    setValues((prev) => {
      const allocationIdValue = String(allocationId);
      const emptyIndex = prev.budgetSources.findIndex(
        (source) => !source.budgetAllocationId
      );

      if (emptyIndex >= 0) {
        return {
          ...prev,
          budgetSources: prev.budgetSources.map((source, index) =>
            index === emptyIndex
              ? { ...source, budgetAllocationId: allocationIdValue }
              : source
          ),
        };
      }

      return {
        ...prev,
        budgetSources: [
          ...prev.budgetSources,
          { budgetAllocationId: allocationIdValue, amount: "0" },
        ],
      };
    });
  }

  const totalBudgetSourceAmount = useMemo(
    () =>
      values.budgetSources.reduce(
        (sum, src) => sum + normalizeNumeric(src.amount),
        0
      ),
    [values.budgetSources]
  );

  const prNumericAmount = useMemo(
    () => normalizeNumeric(values.prAmount),
    [values.prAmount]
  );

  const showPrMismatchHint =
    totalBudgetSourceAmount > 0 &&
    prNumericAmount > 0 &&
    Math.abs(totalBudgetSourceAmount - prNumericAmount) / totalBudgetSourceAmount >
      0.25;

  function validate(targetStage: PoStage = stage): string | null {
    if (!values.code.trim()) return "Kode pekerjaan (Job.code) wajib diisi.";
    if (!values.name.trim()) return "Nama pekerjaan (Job.name) wajib diisi.";

    const validSources = values.budgetSources.filter(
      (s) => s.budgetAllocationId.trim() !== ""
    );
    if (validSources.length === 0) {
      return "Minimal 1 sumber dana (BudgetAllocation) wajib dipilih.";
    }

    const ids = validSources.map((s) => s.budgetAllocationId);
    if (new Set(ids).size !== ids.length) {
      return "Sumber dana (BudgetAllocation) tidak boleh duplikat dalam satu pekerjaan.";
    }

    if (validSources.some((s) => normalizeNumeric(s.amount) <= 0)) {
      return "Nominal setiap sumber dana harus lebih dari 0.";
    }

    if (!values.prDocNumber.trim() || !values.prDocDate) {
      return "Nomor dan tanggal PR wajib diisi.";
    }

    if (prNumericAmount < 0) {
      return "Nilai PR tidak boleh negatif.";
    }

    if (
      values.contractStart &&
      values.contractEnd &&
      values.contractEnd < values.contractStart
    ) {
      return "Tanggal berakhir kontrak tidak boleh lebih awal dari tanggal mulai.";
    }

    if (
      (targetStage === "PO" || targetStage === "RID") &&
      (!values.poDocNumber.trim() || !values.poDocDate)
    ) {
      return "Nomor dan tanggal PO wajib diisi pada tahap PO.";
    }

    if (
      targetStage === "RID" &&
      (!values.ridDocNumber.trim() || !values.ridDocDate)
    ) {
      return "Nomor dan tanggal RID wajib diisi pada tahap RID.";
    }

    if (selectedDropdownStage === "LAINNYA" && !customStageLabel.trim()) {
      return "Label tahap kustom wajib diisi jika memilih Lainnya.";
    }

    return null;
  }

  async function commit(
    mode: "create" | "update",
    targetStage: PoStage = stage
  ) {
    const err = validate(targetStage);
    if (err) {
      setErrorMsg(err);
      return;
    }

    const normalizedValues: PoFormValues = {
      ...values,
      progressStageLabel: targetStage,
      status:
        targetStage === "PO" && values.status === "DRAFT"
          ? "IN_PROGRESS"
          : values.status,
      budgetSources: values.budgetSources.map((src) => ({
        ...src,
        amount: String(normalizeNumeric(src.amount)),
      })),
      prAmount: String(prNumericAmount),
      poAmount: values.poAmount ? String(normalizeNumeric(values.poAmount)) : "",
      ridAmount: values.ridAmount
        ? String(normalizeNumeric(values.ridAmount))
        : "",
    };

    if (onSubmit) {
      await onSubmit(
        { stage: targetStage, values: normalizedValues, attachments },
        mode
      );
      return;
    }

    setStatusMsg(`Payload tahap ${targetStage} siap dikirim ke /api/jobs/po.`);
  }

  function resetForm() {
    setStage(initialStage);
    setValues(buildInitialValues(initialValues));
    setCustomStageLabel(
      initialValues?.progressStageLabel &&
        !STANDARD_STAGE_LABELS.includes(
          initialValues.progressStageLabel as (typeof STANDARD_STAGE_LABELS)[number]
        )
        ? initialValues.progressStageLabel
        : ""
    );
    setAttachments({ pr: null, po: null, rid: null });
    setErrorMsg(null);
    setStatusMsg(null);
  }

  function advanceTo(nextStage: PoStage) {
    setStage(nextStage);
    setValues((prev) => ({
      ...prev,
      progressStageLabel: nextStage,
      status: nextStage === "PO" && prev.status === "DRAFT"
        ? "IN_PROGRESS"
        : prev.status,
    }));
    setErrorMsg(null);
    setStatusMsg(null);
  }

  async function handleFormSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    await commit(isEditing ? "update" : "create");
  }

  return (
    <div className="space-y-4">
      <PoStepper
        stage={stage}
        currentStage={initialStage}
        onSelectStage={(nextStage) => {
          setStage(nextStage);
          setCustomStageLabel("");
          setValues((prev) => ({
            ...prev,
            progressStageLabel: nextStage,
            status:
              nextStage === "PO" && prev.status === "DRAFT"
                ? "IN_PROGRESS"
                : prev.status,
          }));
          setErrorMsg(null);
        }}
      />

      <form
        onSubmit={handleFormSubmit}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
      >
        {/* Header Status */}
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              {isEditing
                ? `Pekerjaan #${selectedJobId} (${values.code || "-"})`
                : "Inisiasi Pekerjaan Baru (PO)"}
            </h2>
            <p className="text-xs text-slate-500">
              Alur: PR (permintaan) → PO (pesanan vendor) → RID (realisasi akhir
              PO).
            </p>
          </div>

          <div className="flex items-center gap-2">
            <select
              aria-label="Status pekerjaan"
              value={values.status}
              disabled={isSubmitting}
              onChange={(e) =>
                setField("status", e.target.value as JobStatusValue)
              }
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700"
            >
              <option value="DRAFT">DRAFT</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
            <span className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700">
              Tahap {stage}
            </span>
          </div>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-700"
          >
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div className="rounded-lg border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-[#084c7e]">
            {statusMsg}
          </div>
        )}

        {/* 1. Identitas Job */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            1. Identitas Pekerjaan (Job)
          </h3>
          <div className="grid gap-4 md:grid-cols-2">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Kode pekerjaan
              </span>
              <input
                type="text"
                value={values.code}
                disabled={isSubmitting}
                onChange={(e) => setField("code", e.target.value)}
                placeholder="Contoh: PO-2026-001"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nama / Deskripsi pekerjaan
              </span>
              <input
                type="text"
                value={values.name}
                disabled={isSubmitting}
                onChange={(e) => setField("name", e.target.value)}
                placeholder="Masukkan nama pekerjaan"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>
          </div>
        </section>

        <PosSelection
          allocations={budgetAllocations}
          sources={values.budgetSources}
          isSubmitting={isSubmitting}
          onSelect={selectBudgetAllocation}
          onUpdateAmount={(sourceIndex, amount) =>
            updateBudgetSource(sourceIndex, { amount })
          }
          onRemove={removeBudgetSource}
          onAdd={addBudgetSource}
        />

        {/* 3. Dokumen PR (PrDocument) */}
        <section className="space-y-3">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            3. Dokumen PR — Permintaan Pembelian (PrDocument)
          </h3>
          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nomor PR
              </span>
              <input
                type="text"
                value={values.prDocNumber}
                disabled={isSubmitting}
                onChange={(e) => setField("prDocNumber", e.target.value)}
                placeholder="Masukkan nomor PR"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Tanggal PR
              </span>
              <input
                type="date"
                value={values.prDocDate}
                disabled={isSubmitting}
                onChange={(e) => setField("prDocDate", e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nilai PR
              </span>
              <div className="flex items-center rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input
                  type="text"
                  inputMode="decimal"
                  value={values.prAmount}
                  disabled={isSubmitting}
                  onChange={(e) => setField("prAmount", e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent outline-none"
                />
              </div>
            </label>
          </div>

          {showPrMismatchHint && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
              Catatan: Nilai PR (Rp {prNumericAmount.toLocaleString("id-ID")})
              berbeda cukup jauh dari total alokasi pos (Rp{" "}
              {totalBudgetSourceAmount.toLocaleString("id-ID")}). Pastikan memang
              sesuai.
            </p>
          )}

          <label className="block text-xs">
            <span className="mb-1.5 block font-medium text-slate-700">
              Lampiran PR (PDF)
            </span>
            <input
              type="file"
              accept="application/pdf"
              disabled={isSubmitting}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setAttachments((prev) => ({ ...prev, pr: file }));
                setField("prAttachmentName", file?.name ?? "");
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600"
            />
            {values.prAttachmentName && (
              <a
                href={values.prAttachmentName}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block text-[11px] font-medium text-sky-700 hover:underline"
              >
                Dokumen tersimpan: {attachmentFileName(values.prAttachmentName)}
              </a>
            )}
          </label>
        </section>

        {/* 4. Dokumen PO & Kontrak Vendor (Progressive Disclosure) */}
        <section
          className={`space-y-3 rounded-xl border p-4 ${
            isPoStage
              ? "border-slate-200 bg-white"
              : "border-slate-200/80 bg-slate-50/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
              4. Dokumen PO &amp; Kontrak Vendor (PoDocument &amp; Job)
            </h3>
            {!isPoStage && (
              <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                Aktif pada tahap PO
              </span>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nomor PO
              </span>
              <input
                type="text"
                disabled={!isPoStage || isSubmitting}
                value={values.poDocNumber}
                onChange={(e) => setField("poDocNumber", e.target.value)}
                placeholder="Diisi pada tahap PO"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Tanggal PO
              </span>
              <input
                type="date"
                disabled={!isPoStage || isSubmitting}
                value={values.poDocDate}
                onChange={(e) => setField("poDocDate", e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nilai PO
              </span>
              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input
                  type="text"
                  inputMode="decimal"
                  disabled={!isPoStage || isSubmitting}
                  value={values.poAmount}
                  onChange={(e) => setField("poAmount", e.target.value)}
                  placeholder="Diisi pada tahap PO"
                  className="w-full bg-transparent outline-none disabled:text-slate-400"
                />
              </div>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="block flex-1 text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Lampiran PO (PDF)
              </span>
              <input
                type="file"
                accept="application/pdf"
                disabled={!isPoStage || isSubmitting}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setAttachments((prev) => ({ ...prev, po: file }));
                  setField("poAttachmentName", file?.name ?? "");
                }}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 disabled:text-slate-400"
              />
            </label>

            <label className="flex items-center gap-2 pt-5 text-xs text-slate-700">
              <input
                type="checkbox"
                checked={values.poIsFinal}
                disabled={!isPoStage || isSubmitting}
                onChange={(e) => setField("poIsFinal", e.target.checked)}
              />
              <span>PO Final</span>
            </label>
          </div>

          {values.poAttachmentName && (
            <a
              href={values.poAttachmentName}
              target="_blank"
              rel="noreferrer"
              className="block text-[11px] font-medium text-sky-700 hover:underline"
            >
              Dokumen PO tersimpan: {attachmentFileName(values.poAttachmentName)}
            </a>
          )}

          <div className="grid gap-4 pt-1 md:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1 block text-slate-600">Nama vendor</span>
              <input
                type="text"
                disabled={!isPoStage || isSubmitting}
                value={values.vendorName}
                onChange={(e) => setField("vendorName", e.target.value)}
                placeholder="Masukkan nama vendor"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-600">Tanggal kontrak</span>
              <input
                type="date"
                disabled={!isPoStage || isSubmitting}
                value={values.contractStart}
                onChange={(e) => setField("contractStart", e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1 block text-slate-600">
                Tanggal berakhir kontrak
              </span>
              <input
                type="date"
                disabled={!isPoStage || isSubmitting}
                value={values.contractEnd}
                onChange={(e) => setField("contractEnd", e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100"
              />
            </label>
          </div>
        </section>

        {/* 5. Dokumen RID (RidDocument) */}
        <section
          className={`space-y-3 rounded-xl border p-4 ${
            isRidStage
              ? "border-slate-200 bg-white"
              : "border-slate-200/80 bg-slate-50/70"
          }`}
        >
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                5. Dokumen RID — Realisasi Akhir PO (RidDocument)
              </h3>
              <p className="text-[11px] text-slate-500">
                Mengacu ke dokumen PO aktif pada pekerjaan ini.
              </p>
            </div>
            {!isRidStage && (
              <span className="rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                Aktif pada tahap RID
              </span>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nomor RID
              </span>
              <input
                type="text"
                disabled={!isRidStage || isSubmitting}
                value={values.ridDocNumber}
                onChange={(e) => setField("ridDocNumber", e.target.value)}
                placeholder="Diisi pada tahap RID"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Tanggal RID
              </span>
              <input
                type="date"
                disabled={!isRidStage || isSubmitting}
                value={values.ridDocDate}
                onChange={(e) => setField("ridDocDate", e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-400"
              />
            </label>

            <label className="block text-xs">
              <span className="mb-1.5 block font-medium text-slate-700">
                Nilai RID (final)
              </span>
              <div className="flex items-center rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input
                  type="text"
                  inputMode="decimal"
                  disabled={!isRidStage || isSubmitting}
                  value={values.ridAmount}
                  onChange={(e) => setField("ridAmount", e.target.value)}
                  placeholder="Diisi pada tahap RID"
                  className="w-full bg-transparent outline-none disabled:text-slate-400"
                />
              </div>
            </label>
          </div>

          <label className="block text-xs">
            <span className="mb-1.5 block font-medium text-slate-700">
              Lampiran RID (PDF)
            </span>
            <input
              type="file"
              accept="application/pdf"
              disabled={!isRidStage || isSubmitting}
              onChange={(e) => {
                const file = e.target.files?.[0] ?? null;
                setAttachments((prev) => ({ ...prev, rid: file }));
                setField("ridAttachmentName", file?.name ?? "");
              }}
              className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 disabled:text-slate-400"
            />
            {values.ridAttachmentName && (
              <a
                href={values.ridAttachmentName}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block text-[11px] font-medium text-sky-700 hover:underline"
              >
                Dokumen RID tersimpan: {attachmentFileName(values.ridAttachmentName)}
              </a>
            )}
          </label>
        </section>

        {/* 6. Catatan Progres (JobProgressUpdate) */}
        <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
          <h3 className="text-xs font-semibold text-slate-800">
            6. Catatan Progres (JobProgressUpdate)
          </h3>
          <div
            className={`grid gap-4 ${
              selectedDropdownStage === "LAINNYA"
                ? "md:grid-cols-[200px_220px_1fr]"
                : "md:grid-cols-[200px_1fr]"
            }`}
          >
            <label className="block text-xs">
              <span className="mb-1 block text-slate-600">Label tahap</span>
              <select
                aria-label="Label tahap"
                disabled={isSubmitting}
                value={selectedDropdownStage}
                onChange={(e) => {
                  const nextLabel = e.target.value;
                  setField("progressStageLabel", nextLabel);
                  if (nextLabel !== "LAINNYA") {
                    setCustomStageLabel("");
                  }
                }}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              >
                <option value="PR">PR (Permintaan)</option>
                <option value="PO">PO (Pesanan Vendor)</option>
                <option value="RID">RID (Realisasi Akhir)</option>
                <option value="LAINNYA">Lainnya (Kustom)</option>
              </select>
            </label>

            {selectedDropdownStage === "LAINNYA" && (
              <label className="block text-xs">
                <span className="mb-1 block text-slate-600">Label kustom</span>
                <input
                  type="text"
                  disabled={isSubmitting}
                  value={customStageLabel}
                  onChange={(e) => {
                    setCustomStageLabel(e.target.value);
                    if (errorMsg) setErrorMsg(null);
                  }}
                  placeholder="Contoh: REVIEW_VENDOR"
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                />
              </label>
            )}

            <label className="block text-xs">
              <span className="mb-1 block text-slate-600">
                Deskripsi progres / keterangan
              </span>
              <input
                type="text"
                disabled={isSubmitting}
                value={values.progressDescription}
                onChange={(e) => setField("progressDescription", e.target.value)}
                placeholder="Ringkasan progres atau catatan transaksi"
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
              />
            </label>
          </div>
        </section>

        {/* Sticky Action Bar di Bawah Form */}
        <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-sm backdrop-blur">
          <p className="text-[11px] text-slate-500">
            Menyimpan data tahap{" "}
            <strong className="text-slate-800">{stage}</strong> beserta sumber
            dana &amp; catatan progres.
          </p>

          <div className="flex items-center gap-2">
            {!isEditing || isDraft ? (
              <>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={resetForm}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#084c7e] px-4 py-2 text-xs font-medium text-white hover:bg-[#063c64] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSubmitting ? "Menyimpan..." : "Simpan"}
                </button>
              </>
            ) : stage === "PR" || stage === "PO" ? (
              <>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSubmitting ? "Memperbarui..." : "Perbarui"}
                </button>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={() =>
                    advanceTo(stage === "PR" ? "PO" : "RID")
                  }
                  className="rounded-lg bg-[#084c7e] px-4 py-2 text-xs font-medium text-white hover:bg-[#063c64] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Lanjut ke tahap {stage === "PR" ? "PO" : "RID"}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={resetForm}
                  className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Batalkan
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-[#084c7e] px-4 py-2 text-xs font-medium text-white hover:bg-[#063c64] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {isSubmitting ? "Memperbarui..." : "Perbarui"}
                </button>
              </>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}