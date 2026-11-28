import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireAdmin, requireChef, requireUser } from "./lib/auth";
import { computeMetrics, isValidTime } from "./lib/metrics";
import { vAttendance, vChecklist, vSupport, vTask } from "./schema";
import { countByStatus, defaultStatus, isWorking, type AttendanceStatus } from "./lib/attendance";

type Ctx = QueryCtx | MutationCtx;

/* ------------------------------------------------------------------ */
/* Droits                                                              */
/* ------------------------------------------------------------------ */

/** Lecture : l'admin voit tout, le chef seulement sa ligne. */
async function loadReadableDay(ctx: Ctx, dayId: Id<"productionDays">) {
  const user = await requireUser(ctx);
  const day = await ctx.db.get(dayId);
  if (!day) throw new ConvexError("Journée introuvable.");
  if (user.role === "chef" && day.lineId !== user.lineId) throw new ConvexError("Cette journée n'est pas sur votre ligne.");
  return { user, day };
}

/**
 * Écriture :
 * - chef : sa ligne, statut brouillon uniquement ;
 * - admin : tant que la journée n'est pas validée.
 */
async function loadEditableDay(ctx: MutationCtx, dayId: Id<"productionDays">) {
  const { user, day } = await loadReadableDay(ctx, dayId);
  if (day.status === "validated") throw new ConvexError("Journée validée : elle n'est plus modifiable.");
  if (user.role === "chef" && day.status !== "draft") throw new ConvexError("Journée déjà transmise à l'administrateur.");
  return { user, day };
}

async function loadEditableRun(ctx: MutationCtx, runId: Id<"articleRuns">) {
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

function checkTime(label: string, t: string) {
  if (!isValidTime(t)) throw new ConvexError(`${label} : heure invalide (format HH:MM).`);
}

function checkNonNegative(fields: Record<string, number | undefined>) {
  for (const [k, n] of Object.entries(fields)) {
    if (n !== undefined && (!Number.isFinite(n) || n < 0)) throw new ConvexError(`${k} : valeur invalide.`);
  }
}

/* ------------------------------------------------------------------ */
/* Journée                                                             */
/* ------------------------------------------------------------------ */

/** Chef : la journée de sa ligne pour une date (null si pas encore ouverte). */
export const findMine = query({
  args: { date: v.string() },
  handler: async (ctx, { date }) => {
    const user = await requireChef(ctx);
    if (!user.lineId) return null;
    return ctx.db
      .query("productionDays")
      .withIndex("by_line_date", (q) => q.eq("lineId", user.lineId!).eq("date", date))
      .first();
  },
});

/** Chef : ouvre (ou retrouve) la journée de sa ligne. */
export const open = mutation({
  args: { date: v.string() },
  handler: async (ctx, { date }) => {
    const user = await requireChef(ctx);
    if (!user.lineId) throw new ConvexError("Aucune ligne ne vous est attribuée. Contactez l'administrateur.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ConvexError("Date invalide.");
    const existing = await ctx.db
      .query("productionDays")
      .withIndex("by_line_date", (q) => q.eq("lineId", user.lineId!).eq("date", date))
      .first();
    if (existing) return existing._id;
    return ctx.db.insert("productionDays", { date, lineId: user.lineId, chefId: user._id, status: "draft" });
  },
});

/** Tout le contenu d'une journée, avec les indicateurs par article. */
export const get = query({
  args: { dayId: v.id("productionDays") },
  handler: async (ctx, { dayId }) => {
    const { user, day } = await loadReadableDay(ctx, dayId);
    const [line, chef, attendance, runs, assignments, entries, controls] = await Promise.all([
      ctx.db.get(day.lineId),
      ctx.db.get(day.chefId),
      ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
      ctx.db.query("articleRuns").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
      ctx.db.query("runAssignments").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
      ctx.db.query("cartonEntries").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
      ctx.db.query("printControls").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
    ]);
    const adminSigner = day.adminSignedBy ? await ctx.db.get(day.adminSignedBy) : null;

    // Opérants de la ligne + ceux déjà pointés (même s'ils ont changé de ligne depuis).
    const lineOps = (await ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", day.lineId)).collect()).filter(
      (o) => o.active,
    );
    const known = new Map(lineOps.map((o) => [o._id, o]));
    for (const a of [...attendance, ...assignments]) {
      if (!known.has(a.operatorId)) {
        const op = await ctx.db.get(a.operatorId);
        if (op) known.set(op._id, op);
      }
    }
    const operators = [...known.values()].sort((a, b) => a.fullName.localeCompare(b.fullName, "fr"));

    const articleIds = [...new Set(runs.map((r) => r.articleId))];
    const articles = new Map<Id<"articles">, Doc<"articles">>();
    for (const id of articleIds) {
      const a = await ctx.db.get(id);
      if (a) articles.set(id, a);
    }

    const runsOut = runs
      .sort((a, b) => a.startTime.localeCompare(b.startTime))
      .map((r) => {
        const runEntries = entries.filter((e) => e.runId === r._id).sort((a, b) => a.hDebut.localeCompare(b.hDebut));
        return {
          ...r,
          articleName: articles.get(r.articleId)?.name ?? "?",
          assignments: assignments.filter((a) => a.runId === r._id),
          entries: runEntries,
          controls: controls.filter((c) => c.runId === r._id).sort((a, b) => a.time.localeCompare(b.time)),
          metrics: computeMetrics(runEntries),
        };
      });

    const canEdit = day.status === "draft" || (user.role === "admin" && day.status !== "validated");

    // Planning de l'admin pour cette date (congé prévu, repos…), proposé dans l'appel.
    const opIds = new Set(operators.map((o) => o._id));
    const planned = (await ctx.db.query("plannedAttendance").withIndex("by_date", (q) => q.eq("date", day.date)).take(500))
      .filter((p) => opIds.has(p.operatorId))
      .map((p) => ({ operatorId: p.operatorId, status: p.status, motif: p.motif }));

    return {
      day,
      line,
      chefName: chef?.fullName ?? "?",
      adminSignerName: adminSigner?.fullName ?? null,
      operators,
      attendance,
      planned,
      runs: runsOut,
      dayMetrics: computeMetrics(entries),
      canEdit,
    };
  },
});

export const setObservations = mutation({
  args: { dayId: v.id("productionDays"), observations: v.string() },
  handler: async (ctx, { dayId, observations }) => {
    await loadEditableDay(ctx, dayId);
    await ctx.db.patch(dayId, { observations });
  },
});

/* ------------------------------------------------------------------ */
/* Appel                                                               */
/* ------------------------------------------------------------------ */

export const setAttendance = mutation({
  args: {
    dayId: v.id("productionDays"),
    operatorId: v.id("operators"),
    status: vAttendance,
    motif: v.optional(v.string()),
  },
  handler: async (ctx, { dayId, operatorId, status, motif }) => {
    await loadEditableDay(ctx, dayId);
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_day_operator", (q) => q.eq("dayId", dayId).eq("operatorId", operatorId))
      .first();
    const doc = { status, motif: status === "present" ? undefined : motif };
    if (existing) await ctx.db.patch(existing._id, doc);
    else await ctx.db.insert("attendance", { dayId, operatorId, ...doc });

    if (!isWorking(status)) await dropAssignments(ctx, dayId, operatorId);
  },
});

/**
 * Pointe tous les opérants pas encore pointés : présent, sauf planning de l'admin
 * (congé prévu, repos…) ou congé hebdomadaire de l'opérant (« C »).
 */
export const markAllPresent = mutation({
  args: { dayId: v.id("productionDays") },
  handler: async (ctx, { dayId }) => {
    const { day } = await loadEditableDay(ctx, dayId);
    const ops = (await ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", day.lineId)).collect()).filter(
      (o) => o.active,
    );
    const done = new Set(
      (await ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect()).map((a) => a.operatorId),
    );
    const planned = new Map<Id<"operators">, { status: AttendanceStatus; motif?: string }>();
    for (const p of await ctx.db.query("plannedAttendance").withIndex("by_date", (q) => q.eq("date", day.date)).take(500)) {
      planned.set(p.operatorId, p);
    }
    for (const o of ops) {
      if (done.has(o._id)) continue;
      const plan = planned.get(o._id);
      const status = defaultStatus(day.date, o.dayOff, plan?.status);
      await ctx.db.insert("attendance", { dayId, operatorId: o._id, status, motif: plan?.status === status ? plan.motif : undefined });
    }
  },
});

/* ------------------------------------------------------------------ */
/* Articles (FOR-023) et affectations (FOR-024)                        */
/* ------------------------------------------------------------------ */

export const saveRun = mutation({
  args: {
    dayId: v.id("productionDays"),
    runId: v.optional(v.id("articleRuns")),
    articleId: v.id("articles"),
    lot: v.string(),
    startTime: v.string(),
    checklist: vChecklist,
  },
  handler: async (ctx, { dayId, runId, ...doc }) => {
    await loadEditableDay(ctx, dayId);
    checkTime("Heure de démarrage", doc.startTime);
    if (!doc.lot.trim()) throw new ConvexError("Le lot est obligatoire.");
    if (runId) {
      const run = await ctx.db.get(runId);
      if (!run || run.dayId !== dayId) throw new ConvexError("Article introuvable.");
      await ctx.db.patch(runId, doc);
      return runId;
    }
    return ctx.db.insert("articleRuns", { dayId, ...doc });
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
    const { run } = await loadEditableRun(ctx, runId);
    const existing = (await ctx.db.query("runAssignments").withIndex("by_run", (q) => q.eq("runId", runId)).collect()).find(
      (a) => a.operatorId === operatorId,
    );
    if (task === null) {
      if (existing) await ctx.db.delete(existing._id);
      return;
    }
    const att = await ctx.db
      .query("attendance")
      .withIndex("by_day_operator", (q) => q.eq("dayId", run.dayId).eq("operatorId", operatorId))
      .first();
    if (!att || !isWorking(att.status)) throw new ConvexError("Seuls les opérants présents peuvent être affectés.");
    if (existing) await ctx.db.patch(existing._id, { task });
    else await ctx.db.insert("runAssignments", { dayId: run.dayId, runId, operatorId, task });
  },
});

/* ------------------------------------------------------------------ */
/* Mise en carton (FOR-012)                                            */
/* ------------------------------------------------------------------ */

const entryFields = {
  nChariot: v.string(),
  qteVisuel: v.optional(v.number()),
  hDebut: v.string(),
  hFin: v.string(),
  dateProduction: v.optional(v.string()),
  nLot: v.optional(v.string()),
  numPalette: v.optional(v.string()),
  qCartons: v.number(),
  nbBoites: v.number(),
  dechetCF: v.number(),
  dechetMC: v.number(),
  dechetDS: v.number(),
  dechetBE: v.number(),
  dechetBQ: v.number(),
  dechetConserve: v.optional(v.number()),
};

export const saveEntry = mutation({
  args: { runId: v.id("articleRuns"), entryId: v.optional(v.id("cartonEntries")), ...entryFields },
  handler: async (ctx, { runId, entryId, ...doc }) => {
    const { run } = await loadEditableRun(ctx, runId);
    checkTime("H. début", doc.hDebut);
    checkTime("H. fin", doc.hFin);
    checkNonNegative({
      "Qté visuel": doc.qteVisuel,
      "Q. cartons": doc.qCartons,
      "Nbre boîtes": doc.nbBoites,
      "Déchets CF": doc.dechetCF,
      "Déchets MC": doc.dechetMC,
      "Déchets DS": doc.dechetDS,
      "Déchets BE": doc.dechetBE,
      "Déchets BQ": doc.dechetBQ,
      "Déchet conservé": doc.dechetConserve,
    });
    if (entryId) {
      const e = await ctx.db.get(entryId);
      if (!e || e.runId !== runId) throw new ConvexError("Ligne introuvable.");
      await ctx.db.patch(entryId, doc);
      return entryId;
    }
    return ctx.db.insert("cartonEntries", { dayId: run.dayId, runId, ...doc });
  },
});

export const removeEntry = mutation({
  args: { entryId: v.id("cartonEntries") },
  handler: async (ctx, { entryId }) => {
    const e = await ctx.db.get(entryId);
    if (!e) return;
    await loadEditableRun(ctx, e.runId);
    await ctx.db.delete(entryId);
  },
});

/* ------------------------------------------------------------------ */
/* Contrôle impression et datage (FOR-013)                             */
/* ------------------------------------------------------------------ */

export const saveControl = mutation({
  args: {
    runId: v.id("articleRuns"),
    controlId: v.optional(v.id("printControls")),
    time: v.string(),
    support: vSupport,
    agrement: v.string(),
    dateProd: v.string(),
    dateExp: v.string(),
    lot: v.string(),
  },
  handler: async (ctx, { runId, controlId, ...doc }) => {
    const { run } = await loadEditableRun(ctx, runId);
    checkTime("Heure du contrôle", doc.time);
    if (controlId) {
      const c = await ctx.db.get(controlId);
      if (!c || c.runId !== runId) throw new ConvexError("Contrôle introuvable.");
      await ctx.db.patch(controlId, doc);
      return controlId;
    }
    return ctx.db.insert("printControls", { dayId: run.dayId, runId, ...doc });
  },
});

export const removeControl = mutation({
  args: { controlId: v.id("printControls") },
  handler: async (ctx, { controlId }) => {
    const c = await ctx.db.get(controlId);
    if (!c) return;
    await loadEditableRun(ctx, c.runId);
    await ctx.db.delete(controlId);
  },
});

/* ------------------------------------------------------------------ */
/* Visas                                                               */
/* ------------------------------------------------------------------ */

/** Chef : signe l'appel et la journée, puis la transmet à l'administrateur. */
export const submit = mutation({
  args: { dayId: v.id("productionDays") },
  handler: async (ctx, { dayId }) => {
    const user = await requireChef(ctx);
    const { day } = await loadEditableDay(ctx, dayId);
    const ops = (await ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", day.lineId)).collect()).filter(
      (o) => o.active,
    );
    const done = new Set(
      (await ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect()).map((a) => a.operatorId),
    );
    const missing = ops.filter((o) => !done.has(o._id));
    if (missing.length > 0) {
      throw new ConvexError(`Appel incomplet : ${missing.length} opérant(s) non pointé(s).`);
    }
    await ctx.db.patch(dayId, { status: "submitted", chefSignedAt: Date.now(), chefId: user._id });
  },
});

/** Admin : visa final. La journée est ensuite verrouillée. */
export const validate = mutation({
  args: { dayId: v.id("productionDays") },
  handler: async (ctx, { dayId }) => {
    const admin = await requireAdmin(ctx);
    const day = await ctx.db.get(dayId);
    if (!day) throw new ConvexError("Journée introuvable.");
    if (day.status !== "submitted") throw new ConvexError("Seule une journée transmise par le chef peut être validée.");
    await ctx.db.patch(dayId, { status: "validated", adminSignedBy: admin._id, adminSignedAt: Date.now(), adminComment: undefined });
  },
});

/** Admin : renvoie la journée au chef avec un commentaire. */
export const sendBack = mutation({
  args: { dayId: v.id("productionDays"), comment: v.string() },
  handler: async (ctx, { dayId, comment }) => {
    await requireAdmin(ctx);
    const day = await ctx.db.get(dayId);
    if (!day) throw new ConvexError("Journée introuvable.");
    if (day.status !== "submitted") throw new ConvexError("Seule une journée transmise peut être renvoyée.");
    if (!comment.trim()) throw new ConvexError("Indiquez la raison du renvoi.");
    await ctx.db.patch(dayId, { status: "draft", chefSignedAt: undefined, adminComment: comment.trim() });
  },
});

/* ------------------------------------------------------------------ */
/* Listes                                                              */
/* ------------------------------------------------------------------ */

/** Journées sur une période (admin : toutes les lignes ; chef : la sienne). */
export const list = query({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, { from, to }) => {
    const user = await requireUser(ctx);
    let days = await ctx.db
      .query("productionDays")
      .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
      .order("desc")
      .collect();
    if (user.role === "chef") days = days.filter((d) => d.lineId === user.lineId);
    return Promise.all(
      days.map(async (d) => {
        const [line, chef, att] = await Promise.all([
          ctx.db.get(d.lineId),
          ctx.db.get(d.chefId),
          ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ]);
        return {
          ...d,
          lineName: line ? `${line.site} / ${line.name}` : "?",
          chefName: chef?.fullName ?? "?",
          counts: countByStatus(att),
        };
      }),
    );
  },
});
