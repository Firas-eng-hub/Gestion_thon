import type { Doc } from "../../../../convex/_generated/dataModel";
import { isWorking, type AttendanceStatus } from "../../../../convex/lib/attendance";
import type { DayData } from "../types";

export type AssignRow = {
  op: Doc<"operators">;
  /** Code pointé sur cette journée (absent = pas encore pointé ici). */
  here?: AttendanceStatus;
  /** Pointage du même jour sur une autre ligne. */
  other?: DayData["elsewhere"][number];
};

/**
 * Tous les opérants, pour l'affectation : d'abord ceux qui travaillent ici, puis les autres
 * (pointés présents ici dès leur affectation), enfin ceux pointés absents ici (non affectables).
 */
export function assignRows(data: DayData): AssignRow[] {
  const here = new Map(data.attendance.map((a) => [a.operatorId, a.status]));
  const other = new Map(data.elsewhere.map((e) => [e.operatorId, e]));
  const rank = (r: AssignRow) => (r.here === undefined ? 1 : isWorking(r.here) ? 0 : 2);
  return data.operators
    .filter((o) => o.active || here.has(o._id))
    .map((op) => ({ op, here: here.get(op._id), other: other.get(op._id) }))
    .sort((a, b) => rank(a) - rank(b));
}

/** Opérants pointés au travail sur cette journée. */
export function workingOperators(data: DayData) {
  const ids = new Set(data.attendance.filter((a) => isWorking(a.status)).map((a) => a.operatorId));
  return data.operators.filter((o) => ids.has(o._id));
}
