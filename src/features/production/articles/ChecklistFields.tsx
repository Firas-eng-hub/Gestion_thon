import { cx } from "../../../components/ui";
import { CHECKLIST_ITEMS, type Checklist } from "../types";

/** Checklist changement d'article (FOR-PRD-023). */
export function ChecklistFields({ value, onChange }: { value: Checklist; onChange: (c: Checklist) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 flex w-full items-baseline justify-between text-sm text-fg2">Checklist nouvel article <span className="font-mono text-xs text-fg3">FOR-PRD-023</span></legend>
      <div className="space-y-2">
        {CHECKLIST_ITEMS.map(([k, label], i) => (
          <label key={k} className={cx("flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border px-3 py-2 transition-colors duration-150", value[k] ? "border-accent/30 bg-accent-soft" : "border-line bg-card")}>
            <input
              type="checkbox"
              className="h-5 w-5 shrink-0 accent-[var(--color-accent)]"
              checked={value[k]}
              onChange={(e) => onChange({ ...value, [k]: e.target.checked })}
            />
            <span className="text-sm text-fg"><span className="mr-1 font-mono text-fg3">{i + 1}</span> {label}</span>
          </label>
        ))}
      </div>
      <p className="mt-3 text-xs text-fg3">Strictement interdit de mettre 2 articles en même temps sur la même ligne. Ce cycle termine en 5 minutes.</p>
    </fieldset>
  );
}
