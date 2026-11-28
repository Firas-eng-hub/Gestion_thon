import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Button, Input, cx, useRunner } from "../../../components/ui";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES, countByStatus, weekdayOf, type AttendanceStatus } from "../../../../convex/lib/attendance";
import { AttendancePicker, motifPlaceholder } from "../../production/AttendancePicker";
import { REPORT_COLORS } from "../../../../convex/lib/reportStats";
import { fmtDate, todayLocal } from "../../../lib/format";

/* ---------- Calendrier de présence ---------- */

const pad = (n: number) => String(n).padStart(2, "0");
function shiftMonth(month: string, n: number) {
  const [y, m] = month.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}

export function PresenceCalendar({ op }: { op: Doc<"operators"> }) {
  const today = todayLocal();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState<string | null>(null);
  const entries = useQuery(api.presence.calendar, { operatorId: op._id, month });
  const setDay = useMutation(api.presence.setDay);
  const { run, busy } = useRunner();

  const [y, m] = month.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (weekdayOf(`${month}-01`) + 6) % 7; // lundi = 0
  const byDate = new Map((entries ?? []).map((e) => [e.date, e]));
  const counts = countByStatus(entries ?? []);
  const monthLabel = new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });
  const goMonth = (n: number) => {
    setMonth(shiftMonth(month, n));
    setSelected(null);
  };

  const sel = selected ? byDate.get(selected) : undefined;
  const pick = (status: AttendanceStatus | null, motif?: string) =>
    selected ? run(() => setDay({ operatorId: op._id, date: selected, status, motif })) : undefined;

  return (
    <section aria-label="Calendrier de présence" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <button type="button" aria-label="Mois précédent" onClick={() => goMonth(-1)} className="grid h-10 w-10 place-items-center rounded-[10px] text-fg2 hover:bg-raised">
          <ChevronLeft size={18} strokeWidth={1.5} />
        </button>
        <h3 className="font-serif text-base font-medium first-letter:uppercase text-fg">{monthLabel}</h3>
        <button type="button" aria-label="Mois suivant" onClick={() => goMonth(1)} className="grid h-10 w-10 place-items-center rounded-[10px] text-fg2 hover:bg-raised">
          <ChevronRight size={18} strokeWidth={1.5} />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {["L", "M", "M", "J", "V", "S", "D"].map((d, i) => (
          <span key={i} className={cx("pb-1 text-xs text-fg3", (i + 1) % 7 === op.dayOff && "font-medium text-fg2")}>{d}</span>
        ))}
        {Array.from({ length: lead }, (_, i) => <span key={`x${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const date = `${month}-${pad(i + 1)}`;
          const e = byDate.get(date);
          const isOff = !e && op.dayOff !== undefined && weekdayOf(date) === op.dayOff;
          const info = e ? ATTENDANCE_INFO[e.status] : null;
          return (
            <button
              key={date}
              type="button"
              onClick={() => setSelected(date === selected ? null : date)}
              aria-label={`${fmtDate(date, { weekday: "long", day: "numeric", month: "long" })} : ${info ? info.label : isOff ? "jour de congé" : "aucun pointage"}`}
              aria-pressed={date === selected}
              className={cx(
                "flex h-12 flex-col items-center justify-center rounded-md border text-xs transition-colors duration-150",
                date === selected ? "border-accent bg-accent-soft" : "border-line bg-card hover:bg-raised/60",
                date === today && date !== selected && "border-line-strong",
              )}
            >
              <span className={cx("font-mono text-[11px]", date === today ? "font-semibold text-fg" : "text-fg3")}>{i + 1}</span>
              <span className={cx("h-4 font-mono text-xs font-medium leading-4", !info && "text-fg3/60")} style={e ? { color: REPORT_COLORS[e.status].fg } : undefined}>
                {info ? info.code : isOff ? "c" : ""}
              </span>
            </button>
          );
        })}
      </div>

      {entries === undefined ? (
        <p className="text-xs text-fg3">Chargement…</p>
      ) : (
        <p className="font-mono text-xs text-fg2">
          {ATTENDANCE_STATUSES.filter((s) => counts[s] > 0)
            .map((s) => `${counts[s]} ${ATTENDANCE_INFO[s].code}`)
            .join(" · ") || "Aucun pointage ce mois-ci"}
        </p>
      )}
      <p className="text-xs text-fg3">
        P présent · A absent · C congé · R repos · AUTO autorisation · RC récupération{op.dayOff !== undefined ? " · c : jour de congé hebdomadaire" : ""}
      </p>

      {selected && (
        <div className="space-y-3 rounded-[14px] border border-line bg-page p-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-sm font-medium first-letter:uppercase text-fg">{fmtDate(selected, { weekday: "long", day: "numeric", month: "long" })}</p>
            <p className="text-xs text-fg3">
              {sel?.locked ? "Journée validée, verrouillée" : sel?.source === "appel" ? "Pointé dans l'appel" : sel ? "Planning" : "Pas de pointage"}
            </p>
          </div>
          <AttendancePicker label="Code du jour" value={sel?.status} disabled={busy || sel?.locked} onChange={(s) => void pick(s, sel?.motif)} />
          {sel && sel.status !== "present" && (
            <Input
              key={`${selected}-${sel.status}`}
              placeholder={motifPlaceholder(sel.status)}
              defaultValue={sel.motif ?? ""}
              disabled={busy || sel.locked}
              onBlur={(e) => {
                if (e.target.value !== (sel.motif ?? "")) void pick(sel.status, e.target.value);
              }}
            />
          )}
          {sel && !sel.locked && (
            <Button size="sm" variant="secondary" disabled={busy} onClick={() => void pick(null)}>
              Effacer
            </Button>
          )}
        </div>
      )}
    </section>
  );
}
