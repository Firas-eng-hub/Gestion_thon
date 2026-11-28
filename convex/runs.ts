import { ConvexError, v } from "convex/values";
import { mutation } from "./_generated/server";
import { checkTime, loadEditableDay, loadEditableRun } from "./lib/dayAccess";
import { checkAssignable, replaceAssignments } from "./lib/assignments";
import { vChecklist, vTask } from "./schema";

/* Articles (FOR-PRD-023) et affectations R/S/P (FOR-PRD-024). */

export const saveRun = mutation({
  args: {
    dayId: v.id("productionDays"),
    runId: v.optional(v.id("articleRuns")),
    articleId: v.id("articles"),
    lot: v.string(),
    startTime: v.string(),
    /** Correction de l'heure de fin d'un article déjà terminé. */
    endTime: v.optional(v.string()),
    checklist: vChecklist,
    /** Si fourni : remplace toutes les affectations R/S/P de l'article. */
    assignments: v.optional(v.array(v.object({ operatorId: v.id("operators"), task: vTask }))),
  },
  handler: async (ctx, { dayId, runId, assignments, endTime, ...doc }) => {
    const { day } = await loadEditableDay(ctx, dayId);
    checkTime("Heure de démarrage", doc.startTime);
    if (!doc.lot.trim()) throw new ConvexError("Le lot est obligatoire.");
    if (runId) {
      const run = await ctx.db.get(runId);
      if (!run || run.dayId !== dayId) throw new ConvexError("Article introuvable.");
      if (endTime !== undefined && run.endTime) checkTime("Heure de fin", endTime);
      await ctx.db.patch(runId, { ...doc, ...(endTime !== undefined && run.endTime ? { endTime } : {}) });
      if (assignments) await replaceAssignments(ctx, day, (await ctx.db.get(runId))!, assignments);
      return runId;
    }
    // Jamais 2 articles en même temps sur la ligne : le nouvel article termine celui en cours.
    const open = (await ctx.db.query("articleRuns").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect()).filter((r) => !r.endTime);
    for (const r of open) await ctx.db.patch(r._id, { endTime: doc.startTime });
    const id = await ctx.db.insert("articleRuns", { dayId, ...doc });
    if (assignments) await replaceAssignments(ctx, day, (await ctx.db.get(id))!, assignments);
    return id;
  },
});

/** Bouton « Terminer l'article » : ses opérants deviennent libres pour un autre article. */
export const endRun = mutation({
  args: { runId: v.id("articleRuns"), endTime: v.string() },
  handler: async (ctx, { runId, endTime }) => {
    const { run } = await loadEditableRun(ctx, runId);
    checkTime("Heure de fin", endTime);
    if (run.endTime) throw new ConvexError("Article déjà terminé.");
    await ctx.db.patch(runId, { endTime });
  },
});

export const removeRun = mutation({
  args: { runId: v.id("articleRuns") },
  handler: async (ctx, { runId }) => {
    await loadEditableRun(ctx, runId);
    for (const table of ["runAssignments", "cartonEntries", "printControls"] as const) {
      const rows = await ctx.db.query(table).withIndex("by_run", (q) => q.eq("runId", runId)).collect();
      for (const r of rows) await ctx.db.delete(r._id);
    }
    await ctx.db.delete(runId);
  },
});

/** task = null retire l'affectation. */
export const setAssignment = mutation({
  args: { runId: v.id("articleRuns"), operatorId: v.id("operators"), task: v.union(vTask, v.null()) },
  handler: async (ctx, { runId, operatorId, task }) => {
    const { run, day } = await loadEditableRun(ctx, runId);
    const existing = (await ctx.db.query("runAssignments").withIndex("by_run", (q) => q.eq("runId", runId)).collect()).find(
      (a) => a.operatorId === operatorId,
    );
    if (task === null) {
      if (existing) await ctx.db.delete(existing._id);
      return;
    }
    if (existing) return await ctx.db.patch(existing._id, { task });
    await checkAssignable(ctx, day, run, [operatorId]);
    await ctx.db.insert("runAssignments", { dayId: run.dayId, runId, operatorId, task });
  },
});
