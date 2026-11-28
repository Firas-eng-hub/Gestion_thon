import type { QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

export type BusyOperator = { operatorId: Id<"operators">; runId: Id<"articleRuns">; dayId: Id<"productionDays">; articleName: string; lineName: string };

/**
 * Opérants affectés à un article en cours (sans heure de fin) à cette date, toutes lignes confondues.
 * Un opérant n'est libre pour un autre article qu'une fois le sien terminé.
 */
export async function busyOperators(ctx: QueryCtx, date: string): Promise<BusyOperator[]> {
  const out: BusyOperator[] = [];
  const days = await ctx.db.query("productionDays").withIndex("by_date", (q) => q.eq("date", date)).take(50);
  for (const day of days) {
    const open = (await ctx.db.query("articleRuns").withIndex("by_day", (q) => q.eq("dayId", day._id)).collect()).filter((r) => !r.endTime);
    if (open.length === 0) continue;
    const lineName = (await ctx.db.get(day.lineId))?.name ?? "?";
    for (const run of open) {
      const articleName = (await ctx.db.get(run.articleId))?.name ?? "?";
      const assigned = await ctx.db.query("runAssignments").withIndex("by_run", (q) => q.eq("runId", run._id)).collect();
      for (const a of assigned) out.push({ operatorId: a.operatorId, runId: run._id, dayId: day._id, articleName, lineName });
    }
  }
  return out;
}
