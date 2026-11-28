import type { Id } from "../../../convex/_generated/dataModel";
import type { RunData } from "./types";

export function RunPicker({ runs, value, onChange }: { runs: RunData[]; value: Id<"articleRuns"> | undefined; onChange: (id: Id<"articleRuns">) => void }) {
  return (
    <div className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1">
      {runs.map((r) => (
        <button
          key={r._id}
          type="button"
          onClick={() => onChange(r._id)}
          aria-pressed={value === r._id}
          className={`min-h-11 shrink-0 rounded-full px-4 text-sm font-semibold ring-1 ${value === r._id ? "bg-brand-700 text-white ring-brand-700" : "bg-white text-slate-700 ring-slate-300"}`}
        >
          {r.articleName} <span className="opacity-70">· {r.startTime}</span>
        </button>
      ))}
    </div>
  );
}
