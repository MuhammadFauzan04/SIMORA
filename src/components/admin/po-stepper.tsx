"use client";

export type PoStage = "PR" | "PO" | "RID";

interface PoStepperProps {
  stage: PoStage;
  currentStage?: PoStage;
  onSelectStage?: (stage: PoStage) => void;
  labels?: Partial<Record<PoStage, { activeLabel: string; idleLabel: string }>>;
}

const STAGES: { key: PoStage; code: string; activeLabel: string; idleLabel: string }[] = [
  { key: "PR", code: "01", activeLabel: "PR · Aktif", idleLabel: "PR" },
  { key: "PO", code: "02", activeLabel: "PO · Aktif", idleLabel: "PO" },
  { key: "RID", code: "03", activeLabel: "RID · Aktif", idleLabel: "RID" },
];

export default function PoStepper({
  stage,
  currentStage,
  onSelectStage,
  labels,
}: PoStepperProps) {
  const stageRank: Record<PoStage, number> = { PR: 0, PO: 1, RID: 2 };
  const activeStage = currentStage ?? stage;

  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-2">
      {STAGES.map((item, idx) => {
        const isCurrent = item.key === stage;
        const isDone =
          (item.key === "PR" && (stage === "PO" || stage === "RID")) ||
          (item.key === "PO" && stage === "RID");
        const isSelectable =
          item.key === activeStage ||
          stageRank[item.key] === stageRank[activeStage] + 1;

        const itemLabels = labels?.[item.key];
        const content = (
          <>
            <span className="font-semibold">{item.code}</span>
            <span>
              {isCurrent
                ? itemLabels?.activeLabel ?? item.activeLabel
                : itemLabels?.idleLabel ?? item.idleLabel}
            </span>
          </>
        );

        const className = `flex w-full items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
          isCurrent
            ? "bg-[#084c7e] text-white"
            : isDone
              ? "bg-sky-50 text-[#084c7e]"
              : isSelectable
                ? "text-slate-500 hover:bg-slate-50"
                : "cursor-not-allowed text-slate-300"
        }`;

        return (
          <div key={item.key} className="flex flex-1 items-center gap-2">
            {onSelectStage ? (
              <button
                type="button"
                disabled={!isSelectable}
                onClick={() => onSelectStage(item.key)}
                className={className}
              >
                {content}
              </button>
            ) : (
              <div className={className}>{content}</div>
            )}
            {idx < STAGES.length - 1 && (
              <span className="text-xs text-slate-400">→</span>
            )}
          </div>
        );
      })}
    </div>
  );
}