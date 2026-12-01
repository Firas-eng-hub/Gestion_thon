import type { Infer } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { vChecklist, type vDaySummary } from "../schema";
import { countByStatus } from "./attendance";
import { parseTime, sumEntries } from "./metrics";

export type DaySummary = Infer<typeof vDaySummary>;

export type DayRows = {
  attendance: Doc<"attendance">[];
  runs: Doc<"articleRuns">[];
  assignments: Doc<"runAssignments">[];
  entries: Doc<"cartonEntries">[];
  controls: Doc<"printControls">[];
};

const CHECKLIST_KEYS = Object.keys(vChecklist.fields) as (keyof typeof vChecklist.type)[];

/** Tout le contenu d'une journée. */
export async function loadDayRows(ctx: QueryCtx, dayId: Id<"productionDays">): Promise<DayRows> {
  const [attendance, runs, assignments, entries, controls] = await Promise.all([
    ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
    ctx.db.query("articleRuns").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
    ctx.db.query("runAssignments").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
    ctx.db.query("cartonEntries").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
    ctx.db.query("printControls").withIndex("by_day", (q) => q.eq("dayId", dayId)).collect(),
  ]);
  return { attendance, runs, assignments, entries, controls };
}

/** Résumés des journées d'une période : journées présentes (calculées) + journées purgées (dailyStats), triés par date. */
export async function loadSummaries(ctx: QueryCtx, from: string, to: string, lineId?: Id<"lines">): Promise<DaySummary[]> {
  const days = (await ctx.db.query("productionDays").withIndex("by_date", (q) => q.gte("date", from).lte("date", to)).collect()).filter(
    (d) => !lineId || d.lineId === lineId,
  );
  const archived = (await ctx.db.query("dailyStats").withIndex("by_date", (q) => q.gte("date", from).lte("date", to)).collect()).filter(
    (s) => !lineId || s.lineId === lineId,
  );
  const live: DaySummary[] = [];
  for (const d of days) live.push(summarizeDay(d, await loadDayRows(ctx, d._id)));
  return [...archived, ...live].sort((a, b) => a.date.localeCompare(b.date));
}

/** Le résumé d'une journée : calculé à la volée tant qu'elle existe, enregistré dans dailyStats à sa purge. */
export function summarizeDay(day: Doc<"productionDays">, rows: DayRows): DaySummary {
  const articleOf = new Map(rows.runs.map((r) => [r._id, r.articleId]));

  const perArticle = new Map<Id<"articles">, Doc<"cartonEntries">[]>();
  const perHour = new Map<number, number>();
  for (const e of rows.entries) {
    const articleId = articleOf.get(e.runId);
    if (articleId) perArticle.set(articleId, [...(perArticle.get(articleId) ?? []), e]);
    const h = Math.floor(parseTime(e.hDebut) / 60);
    perHour.set(h, (perHour.get(h) ?? 0) + e.qCartons);
  }

  const absences = new Map<Id<"operators">, { absences: number; autorisations: number }>();
  for (const a of rows.attendance) {
    if (a.status !== "absent" && a.status !== "autorisation") continue;
    const cur = absences.get(a.operatorId) ?? { absences: 0, autorisations: 0 };
    if (a.status === "absent") cur.absences++;
    else cur.autorisations++;
    absences.set(a.operatorId, cur);
  }

  const tasks = { R: 0, S: 0, P: 0 };
  for (const a of rows.assignments) tasks[a.task]++;

  return {
    date: day.date,
    lineId: day.lineId,
    status: day.status,
    totals: sumEntries(rows.entries),
    byArticle: [...perArticle.entries()].map(([articleId, es]) => ({ articleId, totals: sumEntries(es) })),
    byHour: [...perHour.entries()].sort((a, b) => a[0] - b[0]).map(([hour, cartons]) => ({ hour, cartons })),
    attendance: countByStatus(rows.attendance),
    absences: [...absences.entries()].map(([operatorId, c]) => ({ operatorId, ...c })),
    tasks,
    runsCount: rows.runs.length,
    checklist: Object.fromEntries(CHECKLIST_KEYS.map((k) => [k, rows.runs.filter((r) => r.checklist[k]).length])),
  };
}
