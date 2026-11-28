import { v } from "convex/values";
import { query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/auth";
import { computeMetrics } from "./lib/metrics";

/** Indicateurs de l'admin sur une période (toutes les lignes ou une seule). */
export const overview = query({
  args: { from: v.string(), to: v.string(), lineId: v.optional(v.id("lines")) },
  handler: async (ctx, { from, to, lineId }) => {
    await requireAdmin(ctx);
    let days = await ctx.db
      .query("productionDays")
      .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
      .collect();
    if (lineId) days = days.filter((d) => d.lineId === lineId);

    const allEntries: Doc<"cartonEntries">[] = [];
    const allAttendance: Doc<"attendance">[] = [];
    const runsById = new Map<Id<"articleRuns">, Doc<"articleRuns">>();
    const dayById = new Map(days.map((d) => [d._id, d]));

    for (const d of days) {
      const [entries, att, runs] = await Promise.all([
        ctx.db.query("cartonEntries").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ctx.db.query("articleRuns").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
      ]);
      allEntries.push(...entries);
      allAttendance.push(...att);
      for (const r of runs) runsById.set(r._id, r);
    }

    const names = async <T extends "articles" | "lines" | "operators">(ids: Id<T>[]) => {
      const m = new Map<Id<T>, Doc<T>>();
      for (const id of new Set(ids)) {
        const doc = await ctx.db.get(id);
        if (doc) m.set(id, doc);
      }
      return m;
    };
    const articles = await names([...runsById.values()].map((r) => r.articleId));
    const lines = await names(days.map((d) => d.lineId));
    const operators = await names(allAttendance.map((a) => a.operatorId));

    const groupBy = <K extends string>(keyOf: (e: Doc<"cartonEntries">) => K) => {
      const m = new Map<K, Doc<"cartonEntries">[]>();
      for (const e of allEntries) {
        const k = keyOf(e);
        m.set(k, [...(m.get(k) ?? []), e]);
      }
      return m;
    };

    const dates = [...new Set(days.map((d) => d.date))].sort();
    const entriesByDate = groupBy((e) => dayById.get(e.dayId)!.date);
    const byDate = dates.map((date) => {
      const dayIds = new Set(days.filter((d) => d.date === date).map((d) => d._id));
      const att = allAttendance.filter((a) => dayIds.has(a.dayId));
      return {
        date,
        ...computeMetrics(entriesByDate.get(date) ?? []),
        presents: att.filter((a) => a.status === "present").length,
        retards: att.filter((a) => a.status === "retard").length,
        absents: att.filter((a) => a.status === "absent").length,
      };
    });

    const byArticle = [...groupBy((e) => runsById.get(e.runId)?.articleId ?? "?").entries()]
      .map(([id, es]) => ({ name: articles.get(id as Id<"articles">)?.name ?? "?", ...computeMetrics(es) }))
      .sort((a, b) => b.totalCartons - a.totalCartons);

    const byLine = [...groupBy((e) => dayById.get(e.dayId)!.lineId).entries()].map(([id, es]) => {
      const l = lines.get(id as Id<"lines">);
      return { name: l ? `${l.site} / ${l.name}` : "?", ...computeMetrics(es) };
    });

    const absMap = new Map<Id<"operators">, { absences: number; retards: number }>();
    for (const a of allAttendance) {
      if (a.status === "present") continue;
      const cur = absMap.get(a.operatorId) ?? { absences: 0, retards: 0 };
      if (a.status === "absent") cur.absences++;
      else cur.retards++;
      absMap.set(a.operatorId, cur);
    }
    const absentees = [...absMap.entries()]
      .map(([id, c]) => ({ matricule: operators.get(id)?.matricule ?? "?", fullName: operators.get(id)?.fullName ?? "?", ...c }))
      .sort((a, b) => b.absences - a.absences || b.retards - a.retards)
      .slice(0, 15);

    const pointages = allAttendance.length;
    const absents = allAttendance.filter((a) => a.status === "absent").length;

    return {
      totals: computeMetrics(allEntries),
      daysCount: days.length,
      pending: days.filter((d) => d.status === "submitted").length,
      drafts: days.filter((d) => d.status === "draft").length,
      tauxAbsence: pointages === 0 ? 0 : (absents / pointages) * 100,
      byDate,
      byArticle,
      byLine,
      absentees,
    };
  },
});
