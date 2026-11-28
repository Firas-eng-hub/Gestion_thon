import { isWorking } from "../../../../convex/lib/attendance";
import type { DayData } from "../types";

/** Opérants qui travaillent ce jour (seuls affectables à un poste). */
export function workingOperators(data: DayData) {
  const ids = new Set(data.attendance.filter((a) => isWorking(a.status)).map((a) => a.operatorId));
  return data.operators.filter((o) => ids.has(o._id));
}
