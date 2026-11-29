import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { requireUser } from "./auth";
import { isValidTime } from "./metrics";

type Ctx = QueryCtx | MutationCtx;

/* ------------------------------------------------------------------ */
/* Droits                                                              */
/* ------------------------------------------------------------------ */

/** Lecture : l'admin voit tout, le chef seulement sa ligne. */
export async function loadReadableDay(ctx: Ctx, dayId: Id<"productionDays">) {
  const user = await requireUser(ctx);
  const day = await ctx.db.get(dayId);
  if (!day) throw new ConvexError("Journée introuvable.");
  if (user.role === "chef" && day.lineId !== user.lineId) throw new ConvexError("Cette journée n'est pas sur votre ligne.");
  return { user, day };
}

/**
 * Écriture :
 * - chef : sa ligne, statut brouillon uniquement ;
 * - admin : toujours, y compris après la validation (correction tracée, voir markValidatedEdit).
 */
export async function loadEditableDay(ctx: MutationCtx, dayId: Id<"productionDays">) {
  const { user, day } = await loadReadableDay(ctx, dayId);
  if (user.role === "chef") {
    if (day.status === "validated") throw new ConvexError("Journée validée : elle n'est plus modifiable.");
    if (day.status !== "draft") throw new ConvexError("Journée déjà transmise à l'administrateur.");
  }
  await markValidatedEdit(ctx, day, user);
  return { user, day };
}

/**
 * Correction d'une journée validée par l'admin : on note qui et quand, et la journée
 * redevient « non exportée » pour que la purge attende un nouvel export à jour.
 */
export async function markValidatedEdit(ctx: MutationCtx, day: Doc<"productionDays">, user: Doc<"users">) {
  if (day.status !== "validated") return;
  await ctx.db.patch(day._id, { editedAfterValidationAt: Date.now(), editedAfterValidationBy: user._id, exportedAt: undefined });
}

export async function loadEditableRun(ctx: MutationCtx, runId: Id<"articleRuns">) {
  const run = await ctx.db.get(runId);
  if (!run) throw new ConvexError("Article introuvable.");
  const { day } = await loadEditableDay(ctx, run.dayId);
  return { run, day };
}

/** Un opérant qui ne travaille pas (absent, congé…) ne peut pas rester affecté à un poste. */
export async function dropAssignments(ctx: MutationCtx, dayId: Id<"productionDays">, operatorId: Id<"operators">) {
  const assigned = await ctx.db.query("runAssignments").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect();
  for (const a of assigned) if (a.operatorId === operatorId) await ctx.db.delete(a._id);
}

export function checkTime(label: string, t: string) {
  if (!isValidTime(t)) throw new ConvexError(`${label} : heure invalide (format HH:MM).`);
}

export function checkNonNegative(fields: Record<string, number | undefined>) {
  for (const [k, n] of Object.entries(fields)) {
    if (n !== undefined && (!Number.isFinite(n) || n < 0)) throw new ConvexError(`${k} : valeur invalide.`);
  }
}
