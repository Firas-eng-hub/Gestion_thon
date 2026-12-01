import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { exportSheets } from "./lib/exportSheets";
import { loadDayRows, summarizeDay } from "./lib/daySummary";
import { buildOverview } from "./lib/overview";

/** Toutes les données d'une période, à plat, une liste de lignes par feuille Excel. */
export const data = query({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, { from, to }) => {
    await requireAdmin(ctx);
    const days = (
      await ctx.db
        .query("productionDays")
        .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
        .collect()
    ).sort((a, b) => a.date.localeCompare(b.date));
    const summaries = [];
    for (const d of days) summaries.push(summarizeDay(d, await loadDayRows(ctx, d._id)));
    return { dayIds: days.map((d) => d._id), sheets: await exportSheets(ctx, days), overview: await buildOverview(ctx, summaries) };
  },
});

export const markExported = mutation({
  args: { dayIds: v.array(v.id("productionDays")) },
  handler: async (ctx, { dayIds }) => {
    await requireAdmin(ctx);
    const now = Date.now();
    for (const id of dayIds) {
      if (await ctx.db.get(id)) await ctx.db.patch(id, { exportedAt: now });
    }
  },
});
