import type { Id } from "../../../convex/_generated/dataModel";
import { cx } from "../../components/ui";
import type { RunData } from "./types";

/** Choix de l'article en cours (s'il y en a plusieurs dans la journée). */
export function RunPicker({ runs, value, onChange }: { runs: RunData[]; value: Id<"articleRuns"> | undefined; onChange: (id: Id<"articleRuns">) => void }) {
  if (runs.length < 2) return null;
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="radiogroup" aria-label="Article">
      {runs.map((r) => {
        const on = value === r._id;
        return (
          <button
            key={r._id}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(r._id)}
            className={cx(
              "flex h-10 shrink-0 items-center gap-2 rounded-[10px] border px-3 text-sm transition-colors duration-150",
              on ? "border-accent/40 bg-accent-soft font-medium text-accent" : "border-line bg-card text-fg2 hover:text-fg",
            )}
          >
            {r.articleName}
            <span className="font-mono text-xs font-normal opacity-70">{r.startTime}</span>
          </button>
        );
      })}
    </div>
  );
}
