import { ChevronRight } from "lucide-react";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { ATTENDANCE_INFO } from "../../../../convex/lib/attendance";
import { Dot, cx } from "../../../components/ui";
import { STATUS_TEXT } from "../AttendancePicker";
import type { DayData } from "../types";

/** Appel terminé (ou admin) : liste compacte ; toucher un nom ouvre la fenêtre de correction. */
export function AppelList({ ops, data, onPick, optional }: { ops: Doc<"operators">[]; data: DayData; onPick: (op: Doc<"operators">) => void; optional?: boolean }) {
  const byOp = new Map(data.attendance.map((a) => [a.operatorId, a]));
  const elsewhere = new Map(data.elsewhere.map((e) => [e.operatorId, e]));
  return (
    <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-card">
      {ops.map((o) => {
        const a = byOp.get(o._id);
        const info = a ? ATTENDANCE_INFO[a.status] : null;
        const other = elsewhere.get(o._id);
        const empty = optional ? (other ? `Ligne ${other.lineName}` : "Non pointé") : "Non pointé";
        return (
          <li key={o._id}>
            <button
              type="button"
              disabled={!data.canEdit}
              onClick={() => onPick(o)}
              className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150 enabled:hover:bg-raised/60"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] text-fg">{o.fullName}</span>
                <span className="block font-mono text-xs text-fg3">{o.matricule}</span>
              </span>
              <span className={cx("flex shrink-0 items-center gap-1.5 text-sm", info ? STATUS_TEXT[info.tone] : optional ? "text-fg3" : "text-warn")}>
                {info && <Dot tone={info.tone} />}
                {info ? info.label : empty}
                {a?.motif ? <span className="max-w-24 truncate text-xs text-fg3">· {a.motif}</span> : null}
              </span>
              {data.canEdit && <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
