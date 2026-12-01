import { ConvexError, v } from "convex/values";
import { action, internalAction, type ActionCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { previousMonth, previousWeek, tunisDate } from "../lib/dates";
import type { PresenceReport, ReportKind } from "../lib/reportStats";
import type { Overview } from "../lib/overview";
import { reportWorkbook } from "./excel";
import { periodLabel, reportHtml, reportTitle } from "./html";
import { sendWithResend } from "./mailer";

const vKind = v.union(v.literal("weekly"), v.literal("monthly"));

/** La période couverte : la semaine précédente (lundi → dimanche) ou le mois précédent. */
export function reportPeriod(kind: ReportKind, today: string) {
  return kind === "weekly" ? previousWeek(today) : previousMonth(today);
}

/**
 * Construit le rapport (e-mail avec graphiques + Excel joint) et l'envoie.
 * Rien n'est stocké : le fichier est créé en mémoire, joint, puis oublié.
 */
type SendResult = { id: string; from: string; to: string; recipients: number };

async function buildAndSend(ctx: ActionCtx, kind: ReportKind, to: string[]): Promise<SendResult> {
  const { from, to: until } = reportPeriod(kind, tunisDate());
  const data: Pick<PresenceReport, "dates" | "operators"> = await ctx.runQuery(internal.reports.data.presence, { from, to: until });
  const report: PresenceReport = { kind, from, to: until, ...data };
  const production: Overview = await ctx.runQuery(internal.reports.data.production, { from, to: until });
  const content = await reportWorkbook(report, production);
  const id = await sendWithResend({
    to,
    subject: `${reportTitle(report)} · ${periodLabel(report)}`,
    html: reportHtml(report),
    attachments: [{ filename: `presence_${kind === "weekly" ? "semaine" : "mois"}_${from}_au_${until}.xlsx`, content }],
  });
  return { id, from, to: until, recipients: to.length };
}

/** Cron : envoi à tous les admins actifs qui ont confirmé leur e-mail. */
export const scheduled = internalAction({
  args: { kind: vKind },
  handler: async (ctx, { kind }): Promise<SendResult | null> => {
    const to: string[] = await ctx.runQuery(internal.reports.data.adminRecipients, {});
    if (to.length === 0) {
      console.warn("Rapport non envoyé : aucun admin n'a d'e-mail confirmé.");
      return null;
    }
    return buildAndSend(ctx, kind, to);
  },
});

/** Admin : reçoit tout de suite le rapport (vérifier le rendu, renvoyer un rapport perdu). */
export const sendNow = action({
  args: { kind: vKind },
  handler: async (ctx, { kind }): Promise<SendResult> => {
    const email: string | null = await ctx.runQuery(internal.reports.data.currentAdminEmail, {});
    if (!email) throw new ConvexError("Ajoutez d'abord votre e-mail : Réglages → E-mail de connexion.");
    try {
      return await buildAndSend(ctx, kind, [email]);
    } catch (e) {
      throw new ConvexError(e instanceof Error ? e.message : "Envoi impossible.");
    }
  },
});
