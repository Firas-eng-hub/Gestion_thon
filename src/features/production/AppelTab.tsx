import { useState } from "react";
import { useMutation } from "convex/react";
import { Search } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Dot, Empty, Input, Segmented, cx, useRunner } from "../../components/ui";
import type { DayData } from "./types";

type Status = "present" | "absent" | "retard";
const OPTIONS: { value: Status; label: string; selected: string }[] = [
  { value: "present", label: "Présent", selected: "bg-card font-medium text-ok shadow-[inset_0_0_0_1px_rgb(21_128_61/0.35)]" },
  { value: "retard", label: "Retard", selected: "bg-card font-medium text-warn shadow-[inset_0_0_0_1px_rgb(180_83_9/0.35)]" },
  { value: "absent", label: "Absent", selected: "bg-card font-medium text-bad shadow-[inset_0_0_0_1px_rgb(198_40_40/0.35)]" },
];

export function AppelTab({ data }: { data: DayData }) {
  const setAttendance = useMutation(api.days.setAttendance);
  const markAll = useMutation(api.days.markAllPresent);
  const { run, busy } = useRunner();
  const [filter, setFilter] = useState("");
  const byOp = new Map(data.attendance.map((a) => [a.operatorId, a]));
  const { canEdit } = data;
  const dayId = data.day._id;

  const counts = { present: 0, retard: 0, absent: 0 };
  for (const a of data.attendance) counts[a.status]++;
  const missing = data.operators.length - data.attendance.length;

  const ops = data.operators.filter((o) => {
    const f = filter.trim().toLowerCase();
    return !f || o.fullName.toLowerCase().includes(f) || o.matricule.includes(f);
  });

  const set = (operatorId: Id<"operators">, status: Status, motif?: string) => run(() => setAttendance({ dayId, operatorId, status, motif }));

  if (data.operators.length === 0) return <Empty>Aucun opérant sur cette ligne. L'administrateur doit les ajouter</Empty>;

  const stat = (label: string, n: number, tone: "ok" | "warn" | "bad" | "neutral") => (
    <div className="px-3 py-3">
      <p className="text-2xl font-medium leading-8 text-fg">{n}</p>
      <p className="flex items-center gap-1.5 text-xs text-fg3"><Dot tone={tone} />{label}</p>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-4 divide-x divide-line rounded-[14px] border border-line bg-card">
        {stat("Présents", counts.present, "ok")}
        {stat("Retards", counts.retard, "warn")}
        {stat("Absents", counts.absent, "bad")}
        {stat("À pointer", missing, "neutral")}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg3" />
          <Input aria-label="Rechercher" placeholder="Nom ou matricule" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-9" />
        </div>
        {canEdit && missing > 0 && (
          <Button variant="secondary" disabled={busy} onClick={() => run(() => markAll({ dayId }), "Les autres sont marqués présents")} className="shrink-0">
            Reste présent
          </Button>
        )}
      </div>

      <ul className="space-y-2">
        {ops.map((o) => {
          const a = byOp.get(o._id);
          return (
            <li key={o._id} className={cx("rounded-[14px] border bg-card p-3", a ? "border-line" : "border-warn/40")}>
              <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
                <p className="truncate text-[15px] font-medium text-fg">{o.fullName}</p>
                <p className="shrink-0 font-mono text-xs text-fg3">{o.matricule}</p>
              </div>
              <Segmented label={`Présence de ${o.fullName}`} value={a?.status} options={OPTIONS} disabled={!canEdit} onChange={(s) => void set(o._id, s, a?.motif)} />
              {a && a.status !== "present" && (
                <Input
                  className="mt-2"
                  placeholder={a.status === "absent" ? "Motif de l'absence" : "Heure d'arrivée ou motif"}
                  defaultValue={a.motif ?? ""}
                  disabled={!canEdit}
                  onBlur={(e) => {
                    if (e.target.value !== (a.motif ?? "")) void set(o._id, a.status, e.target.value);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
