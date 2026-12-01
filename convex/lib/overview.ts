import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { vChecklist } from "../schema";
import { ATTENDANCE_STATUSES, type AttendanceStatus } from "./attendance";
import type { DaySummary } from "./daySummary";
import { addTotals, metricsFromTotals, ZERO_TOTALS, type Totals } from "./metrics";

const CHECKLIST_KEYS = Object.keys(vChecklist.fields) as (keyof typeof vChecklist.type)[];

const sumTotals = (list: Totals[]) => list.reduce(addTotals, ZERO_TOTALS);

function sumAttendance(days: DaySummary[]): Record<AttendanceStatus, number> {
  const c = Object.fromEntries(ATTENDANCE_STATUSES.map((s) => [s, 0])) as Record<AttendanceStatus, number>;
  for (const d of days) for (const s of ATTENDANCE_STATUSES) c[s] += d.attendance[s];
  return c;
}

/** Ajoute des sommes sous une clé (l'ordre d'insertion est gardé). */
function accumulate<K>(m: Map<K, Totals>, key: K, t: Totals) {
  m.set(key, addTotals(m.get(key) ?? ZERO_TOTALS, t));
}

export type Overview = Awaited<ReturnType<typeof buildOverview>>;

/** Indicateurs du tableau de bord à partir des résumés de journées (journées existantes et purgées). */
export async function buildOverview(ctx: QueryCtx, days: DaySummary[]) {
  const names = async <T extends "articles" | "lines" | "operators">(ids: Id<T>[]) => {
    const m = new Map<Id<T>, Doc<T>>();
    for (const id of new Set(ids)) {
      const doc = await ctx.db.get(id);
      if (doc) m.set(id, doc);
    }
    return m;
  };

  const dates = [...new Set(days.map((d) => d.date))].sort();
  const byDate = dates.map((date) => {
    const ds = days.filter((d) => d.date === date);
    const att = sumAttendance(ds);
    return {
      date,
      ...metricsFromTotals(sumTotals(ds.map((d) => d.totals))),
      presents: att.present,
      absents: att.absent,
      conges: att.conge + att.repos + att.recuperation,
    };
  });

  const articleTotals = new Map<Id<"articles">, Totals>();
  const lineTotals = new Map<Id<"lines">, Totals>();
  const hourMap = new Map<number, number>();
  const absMap = new Map<Id<"operators">, { absences: number; autorisations: number }>();
  for (const d of days) {
    for (const a of d.byArticle) if (a.totals.entries > 0) accumulate(articleTotals, a.articleId, a.totals);
    if (d.totals.entries > 0) accumulate(lineTotals, d.lineId, d.totals);
    for (const h of d.byHour) hourMap.set(h.hour, (hourMap.get(h.hour) ?? 0) + h.cartons);
    for (const a of d.absences) {
      const cur = absMap.get(a.operatorId) ?? { absences: 0, autorisations: 0 };
      absMap.set(a.operatorId, { absences: cur.absences + a.absences, autorisations: cur.autorisations + a.autorisations });
    }
  }

  const articles = await names([...articleTotals.keys()]);
  const lines = await names([...lineTotals.keys()]);
  const operators = await names([...absMap.keys()]);

  const byArticle = [...articleTotals.entries()]
    .map(([id, t]) => ({ name: articles.get(id)?.name ?? "?", ...metricsFromTotals(t) }))
    .sort((a, b) => b.totalCartons - a.totalCartons);

  const byLine = [...lineTotals.entries()].map(([id, t]) => {
    const l = lines.get(id);
    return { name: l ? `${l.site} / ${l.name}` : "?", ...metricsFromTotals(t) };
  });

  const absentees = [...absMap.entries()]
    .map(([id, c]) => ({ matricule: operators.get(id)?.matricule ?? "?", fullName: operators.get(id)?.fullName ?? "?", ...c }))
    .sort((a, b) => b.absences - a.absences || b.autorisations - a.autorisations)
    .slice(0, 15);

  // Cartons par heure de début de chariot (trous comblés entre la première et la dernière heure).
  const hours = [...hourMap.keys()];
  const byHour =
    hours.length === 0
      ? []
      : Array.from({ length: Math.max(...hours) - Math.min(...hours) + 1 }, (_, i) => {
          const hour = Math.min(...hours) + i;
          return { hour, cartons: hourMap.get(hour) ?? 0 };
        });

  const runsCount = days.reduce((n, d) => n + d.runsCount, 0);
  const checklist = CHECKLIST_KEYS.map((key) => ({
    key,
    pct: runsCount === 0 ? 0 : (days.reduce((n, d) => n + (d.checklist[key] ?? 0), 0) / runsCount) * 100,
  }));

  const attendanceTotals = sumAttendance(days);
  const pointages = ATTENDANCE_STATUSES.reduce((n, s) => n + attendanceTotals[s], 0);
  const statuses = {
    draft: days.filter((d) => d.status === "draft").length,
    submitted: days.filter((d) => d.status === "submitted").length,
    validated: days.filter((d) => d.status === "validated").length,
  };

  return {
    totals: metricsFromTotals(sumTotals(days.map((d) => d.totals))),
    daysCount: days.length,
    pending: statuses.submitted,
    drafts: statuses.draft,
    statuses,
    attendanceTotals,
    tasks: {
      R: days.reduce((n, d) => n + d.tasks.R, 0),
      S: days.reduce((n, d) => n + d.tasks.S, 0),
      P: days.reduce((n, d) => n + d.tasks.P, 0),
    },
    runsCount,
    byHour,
    checklist,
    tauxAbsence: pointages === 0 ? 0 : (attendanceTotals.absent / pointages) * 100,
    byDate,
    byArticle,
    byLine,
    absentees,
  };
}
