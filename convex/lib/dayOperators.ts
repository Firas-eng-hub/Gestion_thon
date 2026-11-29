import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

type Ctx = QueryCtx | MutationCtx;

/**
 * Les opérants à pointer dans l'appel d'une journée :
 * - les opérants actifs de la ligne ;
 * - les opérants actifs SANS ligne (profils pas encore rattachés), sauf s'ils sont déjà
 *   pointés ce jour-là dans l'appel d'une autre ligne (évite le double pointage).
 */
export async function dayOperators(ctx: Ctx, day: Doc<"productionDays">): Promise<Doc<"operators">[]> {
  const [lineOps, unassigned] = await Promise.all([
    ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", day.lineId)).collect(),
    ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", undefined)).collect(),
  ]);
  const elsewhere = new Set<Id<"operators">>();
  const sameDate = await ctx.db.query("productionDays").withIndex("by_date", (q) => q.eq("date", day.date)).collect();
  for (const other of sameDate) {
    if (other._id === day._id) continue;
    const att = await ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", other._id)).collect();
    for (const a of att) elsewhere.add(a.operatorId);
  }
  return [...lineOps.filter((o) => o.active), ...unassigned.filter((o) => o.active && !elsewhere.has(o._id))];
}
