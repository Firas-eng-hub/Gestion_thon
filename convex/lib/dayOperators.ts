import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import type { AttendanceStatus } from "./attendance";

type Ctx = QueryCtx | MutationCtx;
export type PointedElsewhere = { lineName: string; status: AttendanceStatus };

/** Opérants déjà pointés ce jour-là dans l'appel d'une autre ligne (ligne, code). */
export async function pointedElsewhere(ctx: Ctx, day: Doc<"productionDays">): Promise<Map<Id<"operators">, PointedElsewhere>> {
  const out = new Map<Id<"operators">, PointedElsewhere>();
  const sameDate = await ctx.db.query("productionDays").withIndex("by_date", (q) => q.eq("date", day.date)).collect();
  for (const other of sameDate) {
    if (other._id === day._id) continue;
    const lineName = (await ctx.db.get(other.lineId))?.name ?? "?";
    const att = await ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", other._id)).collect();
    for (const a of att) out.set(a.operatorId, { lineName, status: a.status });
  }
  return out;
}

/**
 * Les opérants que l'appel de la journée DOIT pointer (« Reste présent », appel complet) :
 * - les opérants actifs de la ligne ;
 * - les opérants actifs SANS ligne, sauf s'ils sont déjà pointés ce jour-là sur une autre ligne.
 * Les autres opérants actifs sont affichés aussi (voir `allActiveOperators`), pointage facultatif.
 */
export async function dayOperators(ctx: Ctx, day: Doc<"productionDays">): Promise<Doc<"operators">[]> {
  const [lineOps, unassigned, elsewhere] = await Promise.all([
    ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", day.lineId)).collect(),
    ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", undefined)).collect(),
    pointedElsewhere(ctx, day),
  ]);
  return [...lineOps.filter((o) => o.active), ...unassigned.filter((o) => o.active && !elsewhere.has(o._id))];
}

/** Tous les opérants actifs, toutes lignes : affichés dans l'appel et l'affectation de chaque ligne. */
export async function allActiveOperators(ctx: Ctx): Promise<Doc<"operators">[]> {
  return (await ctx.db.query("operators").collect()).filter((o) => o.active);
}
