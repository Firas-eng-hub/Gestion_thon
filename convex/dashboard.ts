import { v } from "convex/values";
import { query } from "./_generated/server";
import { requireAdmin } from "./lib/auth";
import { loadSummaries } from "./lib/daySummary";
import { buildOverview } from "./lib/overview";

/**
 * Indicateurs de l'admin sur une période (toutes les lignes ou une seule).
 * Journées encore présentes : calculées depuis le détail. Journées purgées : leur résumé (dailyStats).
 */
export const overview = query({
  args: { from: v.string(), to: v.string(), lineId: v.optional(v.id("lines")) },
  handler: async (ctx, { from, to, lineId }) => {
    await requireAdmin(ctx);
    return buildOverview(ctx, await loadSummaries(ctx, from, to, lineId));
  },
});
