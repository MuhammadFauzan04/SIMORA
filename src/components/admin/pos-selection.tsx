"use client";

import { useEffect, useState } from "react";
import type { BudgetAllocationOption, JobBudgetSourceInput } from "./po-initiation-form";

interface PosSelectionProps {
  allocations: BudgetAllocationOption[];
  sources: JobBudgetSourceInput[];
  isSubmitting?: boolean;
  onSelect: (allocationId: number) => void;
  onUpdateAmount: (sourceIndex: number, amount: string) => void;
  onRemove: (sourceIndex: number) => void;
  onAdd: () => void;
}

function formatAmount(value?: string) {
  const amount = Number(value ?? 0);
  return Number.isFinite(amount)
    ? amount.toLocaleString("id-ID")
    : value ?? "0";
}

export default function PosSelection({
  allocations,
  sources,
  isSubmitting = false,
  onSelect,
  onUpdateAmount,
  onRemove,
}: PosSelectionProps) {
  const [isOpen, setIsOpen] = useState(false);
  const totalSelectedAmount = sources.reduce((sum, source) => {
    const amount = Number(source.amount);
    return sum + (Number.isFinite(amount) ? amount : 0);
  }, 0);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-slate-800">
            2. Pilih pos anggaran
          </h3>
          <p className="text-[11px] text-slate-500">
            Pilih satu atau beberapa pos untuk membebankan nilai pekerjaan.
          </p>
        </div>
        <span className="rounded-md border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-medium text-sky-700">
          Total Rp {formatAmount(String(totalSelectedAmount))}
        </span>
      </div>

      <button
        type="button"
        disabled={isSubmitting || allocations.length === 0}
        onClick={() => setIsOpen(true)}
        className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-700 hover:bg-sky-100 disabled:opacity-40"
      >
        {sources.some((source) => source.budgetAllocationId)
          ? "Ubah pilihan pos"
          : "Pilih pos anggaran"}
      </button>

      <div className="space-y-2.5">
        {sources.map((source, sourceIndex) => {
          if (!source.budgetAllocationId) return null;
          const allocation = allocations.find(
            (item) => String(item.id) === source.budgetAllocationId
          );

          return (
            <div
              key={`${source.budgetAllocationId}-${sourceIndex}`}
              className="grid gap-3 rounded-lg border border-slate-200 bg-white p-3 md:grid-cols-[1.6fr_1fr_auto]"
            >
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm">
                {allocation?.label ?? "Pos anggaran tidak ditemukan"}
              </div>
              <div className="flex items-center rounded-lg border border-slate-200 px-3 py-2 text-sm">
                <span className="mr-2 text-slate-400">Rp</span>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={`Nominal ${allocation?.label ?? "pos"}`}
                  value={source.amount}
                  disabled={isSubmitting}
                  onChange={(event) =>
                    onUpdateAmount(sourceIndex, event.target.value)
                  }
                  placeholder="0"
                  className="w-full bg-transparent outline-none"
                />
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => onRemove(sourceIndex)}
                className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-600 hover:bg-red-50 hover:text-red-700 disabled:opacity-40"
              >
                Hapus
              </button>
            </div>
          );
        })}
      </div>

      {isOpen && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="pos-selection-title"
            className="w-full max-w-3xl rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 p-5">
              <div>
                <h3 id="pos-selection-title" className="text-sm font-semibold text-slate-900">
                  Pilih Pos Anggaran
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Pilih satu atau beberapa pos, lalu tetapkan nominalnya.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                aria-label="Tutup pilihan pos"
              >
                ×
              </button>
            </div>

            <div className="max-h-[60vh] overflow-y-auto p-5">
              {allocations.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-300 p-4 text-xs text-slate-500">
                  Belum ada pos anggaran yang tersedia.
                </p>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {allocations.map((allocation) => {
                    const sourceIndex = sources.findIndex(
                      (source) =>
                        source.budgetAllocationId === String(allocation.id)
                    );
                    const selected = sourceIndex >= 0;

                    return (
                      <button
                        type="button"
                        key={allocation.id}
                        disabled={isSubmitting}
                        onClick={() =>
                          selected
                            ? onRemove(sourceIndex)
                            : onSelect(allocation.id)
                        }
                        className={`rounded-xl border p-4 text-left transition ${
                          selected
                            ? "border-sky-400 bg-sky-50 ring-1 ring-sky-200"
                            : "border-slate-200 bg-white hover:border-sky-300"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <div className="text-xs font-semibold text-slate-800">
                              {allocation.label}
                            </div>
                            <div className="mt-1 text-[11px] text-slate-500">
                              Pagu Rp {formatAmount(allocation.paguAmount)}
                            </div>
                          </div>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                              selected
                                ? "bg-sky-600 text-white"
                                : "bg-sky-50 text-sky-700"
                            }`}
                          >
                            {selected ? "Dipilih" : "Pilih"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-100 p-4">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg bg-[#084c7e] px-4 py-2 text-xs font-medium text-white hover:bg-[#063e68]"
              >
                Selesai
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
