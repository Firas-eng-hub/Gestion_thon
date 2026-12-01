import type { Sheet } from "write-excel-file/universal";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../attendance";
import { dateStats, operatorStats, presenceRate, REPORT_COLORS, totals, type Counts, type PresenceReport } from "../reportStats";
import type { ChartSpec } from "./chartXml";
import { DataSheet, ddmm } from "./dataSheet";
import type { SheetExtras } from "./inject";
import { grid } from "./productionBook";
import { FMT, kpiRows, titleRows, XL } from "./theme";

const r1 = (n: number) => Math.round(n * 10) / 10;
const RATE_SCALE: [string, string] = ["#f3c6c1", "#dcefe3"];

/** Feuille « Présence » (indicateurs + graphiques) et sa feuille de données, pour le rapport hebdo / mensuel. */
export function presenceBook(r: PresenceReport, subtitle: string): { sheets: Sheet<never>[]; extras: SheetExtras[] } {
  const d = new DataSheet("Données présence", "Données des graphiques · présence", subtitle);
  const codes = ATTENDANCE_STATUSES.map((s) => ({ head: ATTENDANCE_INFO[s].code, format: FMT.int }));

  const perDate = dateStats(r);
  const days = d.add("Par jour", [{ head: "Date" }, ...codes, { head: "Présence %", format: FMT.pct, scale: RATE_SCALE }],
    perDate.map(({ date, counts }) => [ddmm(date), ...ATTENDANCE_STATUSES.map((s) => counts[s]), r1(presenceRate(counts))]));

  const t = totals(r);
  const used = ATTENDANCE_STATUSES.filter((s) => t.counts[s] > 0);
  const split = d.add("Répartition des pointages", [{ head: "Code" }, { head: "Jours", format: FMT.int, bar: XL.marine }],
    used.map((s) => [`${ATTENDANCE_INFO[s].code} · ${ATTENDANCE_INFO[s].label}`, t.counts[s]]));

  const stats = r.operators.map((o) => ({ o, s: operatorStats(o) }));
  const top = stats
    .filter(({ s }) => s.counts.absent + s.counts.autorisation > 0)
    .sort((a, b) => b.s.counts.absent - a.s.counts.absent || b.s.counts.autorisation - a.s.counts.autorisation)
    .slice(0, 12);
  const absent = d.add("Opérants les plus absents", [{ head: "Nom et prénom" }, { head: "Absences", format: FMT.int, bar: XL.bad }, { head: "Autorisations", format: FMT.int, bar: XL.warn }, { head: "Présence %", format: FMT.pct, scale: RATE_SCALE }],
    top.map(({ o, s }) => [o.fullName, s.counts.absent, s.counts.autorisation, r1(s.rate)]));

  const perLine = new Map<string, Counts>();
  for (const { o, s } of stats) {
    const key = o.line || "Sans ligne";
    const c = perLine.get(key) ?? (Object.fromEntries(ATTENDANCE_STATUSES.map((x) => [x, 0])) as Counts);
    for (const x of ATTENDANCE_STATUSES) c[x] += s.counts[x];
    perLine.set(key, c);
  }
  const lines = d.add("Par ligne", [{ head: "Ligne" }, { head: "Présence %", format: FMT.pct, scale: RATE_SCALE }, { head: "Absences", format: FMT.int, bar: XL.bad }],
    [...perLine.entries()].map(([l, c]) => [l, r1(presenceRate(c)), c.absent]));

  const specs: ChartSpec[] = [];
  if (days) {
    specs.push({ type: "col", stacked: true, title: "Pointages par jour", categories: days.cat, numFmt: FMT.int,
      series: ATTENDANCE_STATUSES.map((s, j) => ({ name: ATTENDANCE_INFO[s].label, ...days.col(j + 1), color: REPORT_COLORS[s].bar })).filter((s) => s.values.some((v) => v > 0)) });
    specs.push({ type: "line", title: "Taux de présence par jour (%)", categories: days.cat, series: [{ name: "Présence", ...days.col(7), color: REPORT_COLORS.present.bar }], labels: perDate.length <= 16, numFmt: '0"%"' });
  }
  if (split) specs.push({ type: "doughnut", title: "Répartition des pointages", categories: split.cat, series: [{ name: "Jours", ...split.col(1), pointColors: used.map((s) => REPORT_COLORS[s].bar) }], labels: true, numFmt: FMT.int });
  if (absent) specs.push({ type: "bar", stacked: true, title: "Opérants les plus absents", categories: absent.cat, numFmt: FMT.int,
    series: [{ name: "Absences", ...absent.col(1), color: REPORT_COLORS.absent.bar }, { name: "Autorisations", ...absent.col(2), color: REPORT_COLORS.autorisation.bar }] });
  if (lines && perLine.size > 1) specs.push({ type: "bar", title: "Taux de présence par ligne (%)", categories: lines.cat, series: [{ name: "Présence", ...lines.col(1), color: XL.marine }], labels: true, numFmt: '0"%"' });

  const conges = t.counts.conge + t.counts.repos + t.counts.recuperation;
  const pointed = ATTENDANCE_STATUSES.reduce((n, s) => n + t.counts[s], 0);
  const head = [
    ...titleRows("Présence · BK Food", subtitle, 12),
    ...kpiRows([
      { label: "Taux de présence", value: r1(t.rate), format: FMT.pct, hint: "(P + AUTO) ÷ (P + AUTO + A)", tone: t.rate < 90 ? "warn" : "ok" },
      { label: "Opérants", value: t.operators, format: FMT.int, hint: `${r.dates.length} jour(s)` },
      { label: "Jours pointés", value: pointed, format: FMT.int, hint: "tous codes" },
      { label: "Absences", value: t.counts.absent, format: FMT.int, hint: "code A", tone: t.counts.absent > 0 ? "bad" : undefined },
      { label: "Autorisations", value: t.counts.autorisation, format: FMT.int, hint: "code AUTO" },
      { label: "Congés et repos", value: conges, format: FMT.int, hint: "C + R + RC" },
    ]),
  ];
  const dash: Sheet<never> = { sheet: "Présence", data: head, columns: Array.from({ length: 12 }, () => ({ width: 12.5 })), showGridLines: false };
  return { sheets: [dash, d.sheet([30, 11, 11, 11, 11, 11, 11, 13])], extras: [{ charts: grid(specs, head.length + 1) }, { visuals: d.visuals }] };
}
