import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { addDays, RETENTION_DAYS, tunisDate } from "./lib/dates";
import { loadDayRows, summarizeDay } from "./lib/daySummary";
import { exportSheets, type ExportSheet } from "./lib/exportSheets";
import { buildOverview, type Overview } from "./lib/overview";
import { exportWorkbook, toBase64 } from "./lib/xlsx/build";
import { sendWithResend } from "./reports/mailer";

/**
 * Export de secours : une journée de plus de 30 jours jamais exportée part en Excel par e-mail
 * aux admins (e-mail confirmé), est marquée exportée, puis la purge de la nuit la supprime.
 * Sans destinataire ou si l'envoi échoue, rien n'est marqué : la journée reste en base.
 */
const MAX_DAYS = 31;

type Pending = { from: string; to: string; dayIds: Id<"productionDays">[]; sheets: ExportSheet[]; overview: Overview } | null;

export const pending = internalQuery({
  args: { today: v.string() },
  handler: async (ctx, { today }): Promise<Pending> => {
    const cutoff = addDays(today, -RETENTION_DAYS);
    const days = await ctx.db
      .query("productionDays")
      .withIndex("by_date", (q) => q.lt("date", cutoff))
      .filter((q) => q.eq(q.field("exportedAt"), undefined))
      .take(MAX_DAYS);
    if (days.length === 0) return null;
    const summaries = [];
    for (const d of days) summaries.push(summarizeDay(d, await loadDayRows(ctx, d._id)));
    const range = { from: days[0].date, to: days[days.length - 1].date };
    return { ...range, dayIds: days.map((d) => d._id), sheets: await exportSheets(ctx, days), overview: await buildOverview(ctx, summaries) };
  },
});

export const markExported = internalMutation({
  args: { dayIds: v.array(v.id("productionDays")) },
  returns: v.null(),
  handler: async (ctx, { dayIds }) => {
    const now = Date.now();
    for (const id of dayIds) {
      const d = await ctx.db.get(id);
      if (d && d.exportedAt === undefined) await ctx.db.patch(id, { exportedAt: now });
    }
    return null;
  },
});

const fr = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;

function backupHtml(count: number, from: string, to: string) {
  return `<div style="font-family:Arial,sans-serif;color:#1a1f2b;max-width:560px">
<h2 style="font-size:18px;margin:0 0 12px">Export de secours</h2>
<p>${count} journée(s) du ${fr(from)} au ${fr(to)} n'avaient pas été exportées 30 jours après leur date.</p>
<p>Leur détail complet est dans le fichier Excel joint. <strong>Conservez ce fichier</strong> : ces journées seront supprimées de l'application cette nuit (le tableau de bord garde leur résumé).</p>
<p style="color:#6b7280;font-size:13px">Pour éviter cet envoi, exportez régulièrement depuis Export Excel.</p>
</div>`;
}

/** Cron : chaque nuit, juste avant la purge. */
export const run = internalAction({
  args: {},
  returns: v.union(v.number(), v.null()),
  handler: async (ctx): Promise<number | null> => {
    const to: string[] = await ctx.runQuery(internal.reports.data.adminRecipients, {});
    if (to.length === 0) {
      console.warn("Export de secours impossible : aucun admin n'a d'e-mail confirmé. Les journées restent en base.");
      return null;
    }
    const p: Pending = await ctx.runQuery(internal.backup.pending, { today: tunisDate() });
    if (!p) return 0;
    const bytes = await exportWorkbook(p);
    await sendWithResend({
      to,
      subject: `Export de secours · ${p.dayIds.length} journée(s) du ${fr(p.from)} au ${fr(p.to)}`,
      html: backupHtml(p.dayIds.length, p.from, p.to),
      attachments: [{ filename: `gestion-de-stock_secours_${p.from}_au_${p.to}.xlsx`, content: toBase64(bytes) }],
    });
    await ctx.runMutation(internal.backup.markExported, { dayIds: p.dayIds });
    if (p.dayIds.length === MAX_DAYS) await ctx.scheduler.runAfter(0, internal.backup.run, {});
    return p.dayIds.length;
  },
});
