import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { ATTENDANCE_INFO, WEEKDAYS, defaultStatus, weekdayOf, type AttendanceStatus } from "../../../../convex/lib/attendance";
import { Input, cx } from "../../../components/ui";
import { AttendancePicker, motifPlaceholder } from "../AttendancePicker";
import type { DayData } from "../types";

/** Saisie de l'appel : un choix de code par opérant, directement dans la liste. */
export function AppelEntry({ ops, data, set, optional }: { ops: Doc<"operators">[]; data: DayData; set: (id: Id<"operators">, s: AttendanceStatus, motif?: string) => void; optional?: boolean }) {
  const byOp = new Map(data.attendance.map((a) => [a.operatorId, a]));
  const elsewhere = new Map(data.elsewhere.map((e) => [e.operatorId, e]));
  const planned = new Map(data.planned.map((p) => [p.operatorId, p]));
  const weekday = weekdayOf(data.day.date);
  return (
    <ul className="space-y-2">
      {ops.map((o) => {
        const a = byOp.get(o._id);
        const plan = planned.get(o._id);
        const proposed = defaultStatus(data.day.date, o.dayOff, plan?.status);
        const other = elsewhere.get(o._id);
        const hint = other
          ? `Pointé sur la ligne ${other.lineName} : ${ATTENDANCE_INFO[other.status].label}`
          : optional && !a
          ? null
          : !a && proposed !== "present"
          ? plan
            ? `Prévu par l'administrateur : ${ATTENDANCE_INFO[plan.status].label}${plan.motif ? ` (${plan.motif})` : ""}`
            : `Jour de congé (${WEEKDAYS[weekday].toLowerCase()})`
          : null;
        return (
          <li key={o._id} className={cx("rounded-[14px] border bg-card p-3", a || optional ? "border-line" : "border-warn/40")}>
            <div className="mb-2 flex items-baseline justify-between gap-2 px-1">
              <p className="truncate text-[15px] font-medium text-fg">{o.fullName}</p>
              <p className="shrink-0 font-mono text-xs text-fg3">{o.matricule}</p>
            </div>
            {hint && <p className="mb-2 px-1 text-xs text-fg2">{hint}</p>}
            <AttendancePicker label={`Présence de ${o.fullName}`} value={a?.status} onChange={(s) => set(o._id, s, a?.motif)} />
            {a && a.status !== "present" && (
              <Input
                key={a.status}
                className="mt-2"
                placeholder={motifPlaceholder(a.status)}
                defaultValue={a.motif ?? ""}
                onBlur={(e) => {
                  if (e.target.value !== (a.motif ?? "")) set(o._id, a.status, e.target.value);
                }}
              />
            )}
          </li>
        );
      })}
    </ul>
  );
}
