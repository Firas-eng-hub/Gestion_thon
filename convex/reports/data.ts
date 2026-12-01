import { v } from "convex/values";
import { internalQuery } from "../_generated/server";
import { components } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { requireAdmin } from "../lib/auth";
import type { AttendanceStatus } from "../lib/attendance";
import { datesBetween } from "../lib/dates";
import type { ReportOperator } from "../lib/reportStats";
import { loadSummaries } from "../lib/daySummary";
import { buildOverview } from "../lib/overview";

/** Présence de tous les opérants sur la période : l'appel des chefs, à défaut le planning de l'admin. */
export const presence = internalQuery({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, { from, to }) => {
    const dates = datesBetween(from, to);
    const index = new Map(dates.map((d, i) => [d, i]));
    const cells = new Map<Id<"operators">, (AttendanceStatus | null)[]>();
    const row = (id: Id<"operators">) => {
      if (!cells.has(id)) cells.set(id, dates.map(() => null));
      return cells.get(id)!;
    };

    const planned = await ctx.db
      .query("plannedAttendance")
      .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
      .take(10000);
    for (const p of planned) row(p.operatorId)[index.get(p.date)!] = p.status;

    const days = await ctx.db
      .query("productionDays")
      .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
      .take(1000);
    for (const d of days) {
      const att = await ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", d._id)).take(1000);
      for (const a of att) row(a.operatorId)[index.get(d.date)!] = a.status;
    }

    // Tous les opérants actifs, plus ceux pointés sur la période (même désactivés depuis).
    const ops = new Map<Id<"operators">, Doc<"operators">>();
    for (const o of await ctx.db.query("operators").take(2000)) if (o.active || cells.has(o._id)) ops.set(o._id, o);
    const lines = new Map<Id<"lines">, Doc<"lines">>();
    for (const l of await ctx.db.query("lines").take(200)) lines.set(l._id, l);

    const operators: ReportOperator[] = [...ops.values()]
      .map((o) => {
        const line = o.lineId ? lines.get(o.lineId) : undefined;
        return {
          matricule: o.matricule,
          fullName: o.fullName,
          site: o.site ?? "",
          line: line ? `${line.site} / ${line.name}` : "",
          cells: row(o._id),
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName, "fr"));
    return { dates, operators };
  },
});

/** Indicateurs de production de la période (mêmes chiffres que le tableau de bord), pour l'Excel du rapport. */
export const production = internalQuery({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, { from, to }) => buildOverview(ctx, await loadSummaries(ctx, from, to)),
});

/** Les adresses des admins actifs qui ont confirmé leur e-mail (Réglages → E-mail de connexion). */
export const adminRecipients = internalQuery({
  args: {},
  returns: v.array(v.string()),
  handler: async (ctx) => {
    const admins = await ctx.db.query("users").withIndex("by_role", (q) => q.eq("role", "admin")).take(50);
    const emails: string[] = [];
    for (const a of admins) {
      if (!a.active) continue;
      const email = await ctx.runQuery(components.authEmail.verifiedEmails.getPrimaryEmail, { userId: a._id });
      if (email) emails.push(email);
    }
    return emails;
  },
});

/** Pour l'envoi manuel : vérifie que l'appelant est admin et renvoie son e-mail (null s'il n'en a pas). */
export const currentAdminEmail = internalQuery({
  args: {},
  returns: v.union(v.string(), v.null()),
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    return ctx.runQuery(components.authEmail.verifiedEmails.getPrimaryEmail, { userId: admin._id });
  },
});
