import { useState } from "react";
import { useMutation } from "convex/react";
import { Search } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Dot, Empty, Input, cx, useRunner } from "../../components/ui";
import type { DayData } from "./types";

import { ATTENDANCE_INFO, WEEKDAYS, countByStatus, defaultStatus, isWorking, weekdayOf, type AttendanceStatus } from "../../../convex/lib/attendance";
import { AttendancePicker, motifPlaceholder } from "./AttendancePicker";

export function AppelTab({ data }: { data: DayData }) {
  const setAttendance = useMutation(api.days.setAttendance);
  const markAll = useMutation(api.days.markAllPresent);
  const { run, busy } = useRunner();
  const [filter, setFilter] = useState("");
  const byOp = new Map(data.attendance.map((a) => [a.operatorId, a]));
  const { canEdit } = data;
  const dayId = data.day._id;

  const counts = countByStatus(data.attendance);
  const working = data.attendance.filter((a) => isWorking(a.status)).length;
  const off = counts.conge + counts.repos + counts.recuperation;
  const planned = new Map(data.planned.map((p) => [p.operatorId, p]));
  const weekday = weekdayOf(data.day.date);
  const missing = data.operators.length - data.attendance.length;

  const ops = data.operators.filter((o) => {
    const f = filter.trim().toLowerCase();
    return !f || o.fullName.toLowerCase().includes(f) || o.matricule.includes(f);
  });

  const set = (operatorId: Id<"operators">, status: AttendanceStatus, motif?: string) => run(() => setAttendance({ dayId, operatorId, status, motif }));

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
        {stat("Présents", working, "ok")}
        {stat("Absents", counts.absent, "bad")}
        {stat("Congés, repos", off, "neutral")}
        {stat("À pointer", missing, "neutral")}
      </div>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg3" />
          <Input aria-label="Rechercher" placeholder="Nom ou matricule" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-9" />
        </div>
        {canEdit && missing > 0 && (
          <Button variant="secondary" disabled={busy} onClick={() => run(() => markAll({ dayId }), "Les autres sont pointés (présents, congés prévus)")} className="shrink-0">
            Reste présent
          </Button>
        )}
      </div>

      <ul className="space-y-2">
        {ops.map((o) => {
          const a = byOp.get(o._id);
          const plan = planned.get(o._id);
          const proposed = defaultStatus(data.day.date, o.dayOff, plan?.status);
          const hint = !a && proposed !== "present"
            ? plan
              ? `Prévu par l'administrateur : ${ATTENDANCE_INFO[plan.status].label}${plan.motif ? ` (${plan.motif})` : ""}`
              : `Jour de congé (${WEEKDAYS[weekday].toLowerCase()})`
            : null;
          return (
            <li key={o._id} className={cx("rounded-[14px] border bg-card p-3", a ? "border-line" : "border-warn/40")}>
              <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
                <p className="truncate text-[15px] font-medium text-fg">{o.fullName}</p>
                <p className="shrink-0 font-mono text-xs text-fg3">{o.matricule}</p>
              </div>
              {hint && <p className="mb-2 px-1 text-xs text-fg2">{hint}</p>}
              <AttendancePicker label={`Présence de ${o.fullName}`} value={a?.status} disabled={!canEdit} onChange={(s) => void set(o._id, s, a?.motif)} />
              {a && a.status !== "present" && (
                <Input
                  key={a.status}
                  className="mt-2"
                  placeholder={motifPlaceholder(a.status)}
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
