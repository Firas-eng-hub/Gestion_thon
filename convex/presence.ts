import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/auth";
import { isWorking } from "./lib/attendance";
import { vAttendance } from "./schema";
import { dropAssignments } from "./lib/dayAccess";

/* ------------------------------------------------------------------ */
/* Calendrier de présence (admin)                                      */
/* ------------------------------------------------------------------ */

const isDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);

/** Pointages de l'opérant (appel des chefs) avec la date et le statut de leur journée. */
async function attendanceWithDays(ctx: QueryCtx, operatorId: Id<"operators">) {
  // Les journées sont purgées après 30 jours (une fois exportées) : la liste reste courte.
  const rows = await ctx.db.query("attendance").withIndex("by_operator", (q) => q.eq("operatorId", operatorId)).take(1000);
  const out = [];
  for (const a of rows) {
    const day = await ctx.db.get(a.dayId);
    if (day) out.push({ a, day });
  }
  return out;
}

/** Admin : le mois (YYYY-MM) de l'opérant, jour par jour. L'appel du chef prime sur le planning. */
export const calendar = query({
  args: { operatorId: v.id("operators"), month: v.string() },
  handler: async (ctx, { operatorId, month }) => {
    await requireAdmin(ctx);
    if (!/^\d{4}-\d{2}$/.test(month)) throw new ConvexError("Mois invalide.");
    const from = `${month}-01`;
    const to = `${month}-31`;
    const [att, planned] = await Promise.all([
      attendanceWithDays(ctx, operatorId),
      ctx.db
        .query("plannedAttendance")
        .withIndex("by_operator_date", (q) => q.eq("operatorId", operatorId).gte("date", from).lte("date", to))
        .take(62),
    ]);
    const days: Record<string, { status: Doc<"attendance">["status"]; motif?: string; source: "appel" | "planning"; locked: boolean }> = {};
    for (const p of planned) days[p.date] = { status: p.status, motif: p.motif, source: "planning", locked: false };
    for (const { a, day } of att) {
      if (day.date < from || day.date > to) continue;
      days[day.date] = { status: a.status, motif: a.motif, source: "appel", locked: day.status === "validated" };
    }
    // Clés de date (YYYY-MM-DD) : ASCII, renvoyées en liste.
    return Object.entries(days)
      .map(([date, d]) => ({ date, ...d }))
      .sort((x, y) => x.date.localeCompare(y.date));
  },
});

/**
 * Admin : fixe le code d'un jour (status = null efface).
 * Enregistré dans le planning ; si le chef a déjà pointé ce jour, son appel est corrigé aussi
 * (sauf journée validée, verrouillée pour tout le monde).
 */
export const setDay = mutation({
  args: {
    operatorId: v.id("operators"),
    date: v.string(),
    status: v.union(vAttendance, v.null()),
    motif: v.optional(v.string()),
  },
  handler: async (ctx, { operatorId, date, status, motif }) => {
    await requireAdmin(ctx);
    if (!isDate(date)) throw new ConvexError("Date invalide.");
    if (!(await ctx.db.get(operatorId))) throw new ConvexError("Opérant introuvable.");
    const cleanMotif = status === null || status === "present" ? undefined : motif?.trim() || undefined;

    const sameDay = (await attendanceWithDays(ctx, operatorId)).filter(({ day }) => day.date === date);
    if (sameDay.some(({ day }) => day.status === "validated")) {
      throw new ConvexError("Journée validée : la présence de ce jour n'est plus modifiable.");
    }

    const plan = await ctx.db
      .query("plannedAttendance")
      .withIndex("by_operator_date", (q) => q.eq("operatorId", operatorId).eq("date", date))
      .unique();
    if (status === null) {
      if (plan) await ctx.db.delete(plan._id);
    } else if (plan) {
      await ctx.db.patch(plan._id, { status, motif: cleanMotif });
    } else {
      await ctx.db.insert("plannedAttendance", { operatorId, date, status, motif: cleanMotif });
    }

    for (const { a, day } of sameDay) {
      if (status === null) {
        await ctx.db.delete(a._id);
        await dropAssignments(ctx, day._id, operatorId);
      } else {
        await ctx.db.patch(a._id, { status, motif: cleanMotif });
        if (!isWorking(status)) await dropAssignments(ctx, day._id, operatorId);
      }
    }
  },
});
