import { useState } from "react";
import { Search } from "lucide-react";
import type { Id } from "../../../../convex/_generated/dataModel";
import { ATTENDANCE_INFO, isWorking } from "../../../../convex/lib/attendance";
import { Input, Segmented } from "../../../components/ui";
import { TASKS, type DayData } from "../types";
import { assignRows, type AssignRow } from "./workingOperators";

export type Task = (typeof TASKS)[number]["value"];
export type TaskMap = Map<Id<"operators">, Task>;
type Choice = Task | "none";

const OPTIONS: { value: Choice; label: string }[] = [...TASKS.map((t) => ({ value: t.value as Choice, label: t.label })), { value: "none", label: "—" }];

/** Note sous le nom : où l'opérant est pointé aujourd'hui. */
function note({ here, other }: AssignRow) {
  if (here !== undefined) return isWorking(here) ? null : `${ATTENDANCE_INFO[here].label} ici : non affectable`;
  const where = other ? `Pointé sur la ligne ${other.lineName} (${ATTENDANCE_INFO[other.status].label}). ` : "";
  return `${where}Sera pointé présent ici s'il est affecté.`;
}

/** Tous les opérants avec choix R / S / P / — pour chacun (FOR-PRD-024). */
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
  const [filter, setFilter] = useState("");
  const f = filter.trim().toLowerCase();
  const rows = assignRows(data).filter(({ op }) => !f || op.fullName.toLowerCase().includes(f) || op.matricule.includes(f));
  const busyOn = new Map(data.busy.filter((b) => !isFree(b)).map((b) => [b.operatorId, b]));
  const counts = TASKS.map((t) => `${t.label} ${[...value.values()].filter((v) => v === t.value).length}`).join(" · ");
  return (
    <div>
      <p className="mb-3 flex items-baseline justify-between gap-2 text-sm text-fg2">
        <span>R remplissage · S scotcheuse · P palettisation</span>
        <span className="shrink-0 font-mono text-xs text-fg3">{counts}</span>
      </p>
      <div className="relative mb-3">
        <Search size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg3" />
        <Input aria-label="Rechercher un opérant" placeholder="Nom ou matricule" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-9" />
      </div>
      <ul className="space-y-2">
        {rows.map((row) => {
          const o = row.op;
          const b = value.has(o._id) ? undefined : busyOn.get(o._id);
          const blocked = row.here !== undefined && !isWorking(row.here);
          const hint = value.has(o._id) ? null : note(row);
          return (
            <li key={o._id} className="rounded-[14px] border border-line p-3">
              <p className="mb-2 flex items-baseline justify-between px-1 text-sm font-medium text-fg">
                {o.fullName} <span className="font-mono text-xs font-normal text-fg3">{o.matricule}</span>
              </p>
              {b ? (
                <p className="px-1 text-sm text-fg3">Occupé sur {b.articleName} · {b.lineName}, en cours</p>
              ) : (
                <>
                  {hint && <p className="mb-2 px-1 text-xs text-fg3">{hint}</p>}
                  {!blocked && (
                    <Segmented<Choice>
                      label={`Poste de ${o.fullName}`}
                      value={value.get(o._id) ?? "none"}
                      options={OPTIONS}
                      onChange={(v) => onChange(o._id, v === "none" ? null : v)}
                    />
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
