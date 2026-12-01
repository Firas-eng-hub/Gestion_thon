import { Check } from "lucide-react";
import { cx } from "../../components/ui";

export type StepId = "appel" | "articles" | "datage" | "recap";
export type Step = { id: StepId; label: string; state: "done" | "todo" | "empty" };

/**
 * Frise d'avancement de la journée : Appel → Articles → Datage → Visa.
 * Coche verte = fait, point orange = il reste quelque chose, rond vide = pas commencé.
 * Chaque étape est un raccourci vers sa fiche ; l'étape ouverte est soulignée en marine.
 */
export function DayProgress({ steps, current, onGo, className = "mb-4" }: { steps: Step[]; current: StepId | null; onGo: (id: StepId) => void; className?: string }) {
  const done = steps.filter((s) => s.state === "done").length;
  return (
    <nav aria-label={`Avancement de la journée, ${done} étape(s) sur ${steps.length}`} className={cx("rounded-[14px] border border-line bg-card px-2 py-2.5", className)}>
      <ol className="flex">
        {steps.map((s, i) => {
          const on = s.id === current;
          return (
            <li key={s.id} className="relative flex flex-1 justify-center">
              {i > 0 && (
                <span aria-hidden className={cx("absolute right-1/2 top-[15px] h-px w-full", steps[i - 1].state === "done" ? "bg-ok/50" : "bg-line-strong")} />
              )}
              <button
                type="button"
                onClick={() => onGo(s.id)}
                aria-current={on ? "step" : undefined}
                className="relative flex min-h-12 min-w-0 flex-col items-center gap-1 px-1"
              >
                <span
                  aria-hidden
                  className={cx(
                    "grid h-[30px] w-[30px] place-items-center rounded-full border bg-card font-mono text-xs transition-colors duration-150",
                    s.state === "done" && "border-ok/40 bg-ok/10 text-ok",
                    s.state === "todo" && "border-warn/40 text-warn",
                    s.state === "empty" && "border-line-strong text-fg3",
                    on && "ring-2 ring-accent ring-offset-2 ring-offset-card",
                  )}
                >
                  {s.state === "done" ? <Check size={14} strokeWidth={2} /> : i + 1}
                </span>
                <span className={cx("max-w-full truncate text-xs", on ? "font-medium text-fg" : "text-fg2")}>
                  {s.label}
                  {s.state === "todo" && <span className="sr-only"> (à compléter)</span>}
                  {s.state === "done" && <span className="sr-only"> (fait)</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
