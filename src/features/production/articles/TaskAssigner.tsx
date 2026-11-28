import type { Id } from "../../../../convex/_generated/dataModel";
import { Empty, Segmented } from "../../../components/ui";
import { TASKS, type DayData } from "../types";
import { workingOperators } from "./workingOperators";

export type Task = (typeof TASKS)[number]["value"];
export type TaskMap = Map<Id<"operators">, Task>;
type Choice = Task | "none";

const OPTIONS: { value: Choice; label: string }[] = [...TASKS.map((t) => ({ value: t.value as Choice, label: t.label })), { value: "none", label: "—" }];

/** Liste des présents avec choix R / S / P / — pour chacun (FOR-PRD-024). */
export function TaskAssigner({
  data,
  value,
  onChange,
  isFree,
}: {
  data: DayData;
  value: TaskMap;
  onChange: (operatorId: Id<"operators">, task: Task | null) => void;
  /** Les occupations à ignorer (l'article lui-même, ou celui que le nouvel article va terminer). */
  isFree: (b: DayData["busy"][number]) => boolean;
}) {
  const ops = workingOperators(data);
  const busyOn = new Map(data.busy.filter((b) => !isFree(b)).map((b) => [b.operatorId, b]));
  const counts = TASKS.map((t) => `${t.label} ${[...value.values()].filter((v) => v === t.value).length}`).join(" · ");
  return (
    <div>
      <p className="mb-3 flex items-baseline justify-between gap-2 text-sm text-fg2">
        <span>R remplissage · S scotcheuse · P palettisation</span>
        <span className="shrink-0 font-mono text-xs text-fg3">{counts}</span>
      </p>
      {ops.length === 0 && <Empty>Faites d'abord l'appel : seuls les présents sont affectables</Empty>}
      <ul className="space-y-2">
        {ops.map((o) => {
          const b = value.has(o._id) ? undefined : busyOn.get(o._id);
          return (
            <li key={o._id} className="rounded-[14px] border border-line p-3">
              <p className="mb-2 flex items-baseline justify-between px-1 text-sm font-medium text-fg">
                {o.fullName} <span className="font-mono text-xs font-normal text-fg3">{o.matricule}</span>
              </p>
              {b ? (
                <p className="px-1 text-sm text-fg3">Occupé sur {b.articleName} · {b.lineName}, en cours</p>
              ) : (
                <Segmented<Choice>
                  label={`Poste de ${o.fullName}`}
                  value={value.get(o._id) ?? "none"}
                  options={OPTIONS}
                  onChange={(v) => onChange(o._id, v === "none" ? null : v)}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
