import { ConvexError, type Infer } from "convex/values";
import type { MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { isWorking } from "./attendance";
import { busyOperators } from "./busy";
import type { vTask } from "../schema";

export type AssignmentInput = { operatorId: Id<"operators">; task: Infer<typeof vTask> };

/**
 * Vérifie que les opérants peuvent être ajoutés à `run` :
 * présents ce jour-là, et pas déjà sur un autre article en cours (toutes lignes).
 * Un opérant pas encore pointé sur cette journée (autre ligne, renfort) est pointé présent.
 */
export async function checkAssignable(ctx: MutationCtx, day: Doc<"productionDays">, run: Doc<"articleRuns">, operatorIds: Id<"operators">[]) {
  if (operatorIds.length === 0) return;
  const attendance = await ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", day._id)).collect();
  const byOp = new Map(attendance.map((a) => [a.operatorId, a.status]));
  for (const id of operatorIds) {
    const status = byOp.get(id);
    if (status === undefined) await ctx.db.insert("attendance", { dayId: day._id, operatorId: id, status: "present" });
    else if (!isWorking(status)) throw new ConvexError("Seuls les opérants présents peuvent être affectés.");
  }
  if (run.endTime) return; // article terminé : simple correction de l'historique
  const busy = (await busyOperators(ctx, day.date)).filter((b) => b.runId !== run._id);
  for (const id of operatorIds) {
    const b = busy.find((x) => x.operatorId === id);
    if (!b) continue;
    const op = await ctx.db.get(id);
    throw new ConvexError(`${op?.fullName ?? "Cet opérant"} est déjà sur ${b.articleName} (${b.lineName}), en cours. Terminez d'abord cet article.`);
  }
}

/** Remplace toutes les affectations R/S/P d'un article par `list`. */
export async function replaceAssignments(ctx: MutationCtx, day: Doc<"productionDays">, run: Doc<"articleRuns">, list: AssignmentInput[]) {
  const wanted = new Map(list.map((a) => [a.operatorId, a.task]));
  const existing = await ctx.db.query("runAssignments").withIndex("by_run", (q) => q.eq("runId", run._id)).collect();
  const already = new Set(existing.map((a) => a.operatorId));
  await checkAssignable(ctx, day, run, [...wanted.keys()].filter((id) => !already.has(id)));
  for (const a of existing) {
    const task = wanted.get(a.operatorId);
    if (task === undefined) await ctx.db.delete(a._id);
    else if (task !== a.task) await ctx.db.patch(a._id, { task });
    wanted.delete(a.operatorId);
  }
  for (const [operatorId, task] of wanted) await ctx.db.insert("runAssignments", { dayId: day._id, runId: run._id, operatorId, task });
}
