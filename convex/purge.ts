import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/auth";
import { addDays, PURGE_WARNING_DAYS, RETENTION_DAYS, tunisDate } from "./lib/dates";
import { loadDayRows, summarizeDay } from "./lib/daySummary";

const BATCH = 10;

/**
 * Supprime, par lots, les journées de plus de 30 jours DÉJÀ EXPORTÉES, avec tout leur contenu.
 * Une journée jamais exportée est conservée jusqu'à son export (ou l'export de secours, backup.ts).
 * Avant la suppression, son résumé est gardé dans dailyStats pour l'historique du tableau de bord.
 */
export const run = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const cutoff = addDays(tunisDate(), -RETENTION_DAYS);
    const old = await ctx.db
      .query("productionDays")
      .withIndex("by_date", (q) => q.lt("date", cutoff))
      .filter((q) => q.neq(q.field("exportedAt"), undefined))
      .take(BATCH);
    for (const d of old) {
      const dayId: Id<"productionDays"> = d._id;
      const rows = await loadDayRows(ctx, dayId);
      await ctx.db.insert("dailyStats", summarizeDay(d, rows));
      for (const r of [...rows.attendance, ...rows.runs, ...rows.assignments, ...rows.entries, ...rows.controls]) await ctx.db.delete(r._id);
      await ctx.db.delete(dayId);
    }
    // Planning des opérants : purgé avec les journées. Il reste tant qu'une journée de la même date attend l'export.
    if (old.length < BATCH) {
      const oldPlans = await ctx.db
        .query("plannedAttendance")
        .withIndex("by_date", (q) => q.lt("date", cutoff))
        .take(200);
      const waiting = new Map<string, boolean>();
      for (const p of oldPlans) {
        if (!waiting.has(p.date)) {
          const unexported = await ctx.db
            .query("productionDays")
            .withIndex("by_date", (q) => q.eq("date", p.date))
            .filter((q) => q.eq(q.field("exportedAt"), undefined))
            .first();
          waiting.set(p.date, unexported !== null);
        }
        if (!waiting.get(p.date)) await ctx.db.delete(p._id);
      }
    }
    if (old.length === BATCH) await ctx.scheduler.runAfter(0, internal.purge.run, {});
    return old.length;
  },
});

/** Admin : journées de plus de 25 jours pas encore exportées (elles attendent l'export pour être purgées). */
export const upcoming = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const today = tunisDate();
    const limit = addDays(today, -(RETENTION_DAYS - PURGE_WARNING_DAYS));
    const days = await ctx.db
      .query("productionDays")
      .withIndex("by_date", (q) => q.lt("date", limit))
      .collect();
    const notExported = days.filter((d) => !d.exportedAt);
    return {
      count: notExported.length,
      oldestDate: notExported.map((d) => d.date).sort()[0] ?? null,
      purgeDateOfOldest: notExported.length ? addDays(notExported.map((d) => d.date).sort()[0], RETENTION_DAYS) : null,
    };
  },
});
