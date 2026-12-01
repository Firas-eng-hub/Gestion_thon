import type { Sheet } from "write-excel-file/universal";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../attendance";
import type { Overview } from "../overview";
import { REPORT_COLORS } from "../reportStats";
import type { ChartSpec } from "./chartXml";
import { DataSheet, ddmm } from "./dataSheet";
import type { ChartPlacement, SheetExtras } from "./inject";
import { FMT, kpiRows, titleRows, XL } from "./theme";

const CHECKLIST_FR: Record<string, string> = {
  eliminationAncienArticle: "Élimination ancien article",
  cartonSemiComplet: "Carton semi complet",
  nettoyageLigne: "Nettoyage de ligne",
  preparationNouvelArticle: "Préparation nouvel article",
  verificationDatage: "Vérification datage",
  controle5Premiers: "Contrôle 5 premières",
  suiviEffectifs: "Suivi effectifs",
};
const PCT_SCALE: [string, string] = ["#ffffff", "#f3c6c1"];
const r2 = (n: number) => Math.round(n * 100) / 100;

/** Graphiques posés deux par deux sous les indicateurs. */
export function grid(specs: ChartSpec[], firstRow: number): ChartPlacement[] {
  return specs.map((spec, k) => ({ spec, col: (k % 2) * 6, row: firstRow + Math.floor(k / 2) * 19, cols: 6, rows: 18 }));
}

/** Feuille « tableau de bord » de production (indicateurs + graphiques) et sa feuille de données. */
export function productionBook(o: Overview, names: { dash: string; data: string }, subtitle: string): { sheets: Sheet<never>[]; extras: SheetExtras[] } {
  const d = new DataSheet(names.data, "Données des graphiques · production", subtitle);
  const metricCols = [
    { head: "Cartons", format: FMT.int, bar: XL.marine },
    { head: "Boîtes", format: FMT.int, bar: XL.marine2 },
    { head: "Cadence (c/min)", format: FMT.dec, bar: XL.gold },
    { head: "% déchet carton", format: FMT.pct, scale: PCT_SCALE },
    { head: "% déchet boîte", format: FMT.pct, scale: PCT_SCALE },
  ];
  const metricVals = (m: Overview["totals"]) => [m.totalCartons, m.totalBoites, r2(m.cadenceCartons), r2(m.pctCarton), r2(m.pctBoite)];

  const days = d.add("Production par jour", [{ head: "Date" }, ...metricCols, { head: "Présents", format: FMT.int }, { head: "Absents", format: FMT.int, bar: XL.bad }],
    o.byDate.map((x) => [ddmm(x.date), ...metricVals(x), x.presents, x.absents]));
  const arts = d.add("Par article", [{ head: "Article" }, ...metricCols], o.byArticle.map((x) => [x.name, ...metricVals(x)]));
  const lines = d.add("Par ligne", [{ head: "Ligne" }, ...metricCols], o.byLine.map((x) => [x.name, ...metricVals(x)]));
  const t = o.totals;
  const waste = t.totalDC + t.totalDB > 0
    ? d.add("Déchets par type", [{ head: "Type" }, { head: "Quantité", format: FMT.int, bar: XL.bad }],
        [["CF · cartons fournisseurs", t.qteCF], ["MC · mise en carton", t.qteMC], ["DS · sertissage", t.qteDS], ["BE · boîte emballage", t.qteBE], ["BQ · boîte qualité", t.qteBQ]])
    : null;
  const hours = d.add("Cartons par heure", [{ head: "Heure" }, { head: "Cartons", format: FMT.int, bar: XL.marine }], o.byHour.map((h) => [`${String(h.hour).padStart(2, "0")} h`, h.cartons]));
  const present = ATTENDANCE_STATUSES.filter((s) => o.attendanceTotals[s] > 0);
  const appel = d.add("Appel", [{ head: "Code" }, { head: "Pointages", format: FMT.int, bar: XL.marine }], present.map((s) => [`${ATTENDANCE_INFO[s].code} · ${ATTENDANCE_INFO[s].label}`, o.attendanceTotals[s]]));
  const tasks = o.tasks.R + o.tasks.S + o.tasks.P > 0
    ? d.add("Postes (FOR-PRD-024)", [{ head: "Poste" }, { head: "Affectations", format: FMT.int, bar: XL.gold }], [["Remplissage", o.tasks.R], ["Scotcheuse", o.tasks.S], ["Palettisation", o.tasks.P]])
    : null;
  const check = o.runsCount > 0 ? d.add("Checklist FOR-PRD-023", [{ head: "Point" }, { head: "% des articles", format: FMT.pct, bar: XL.ok }], o.checklist.map((c) => [CHECKLIST_FR[c.key] ?? c.key, r2(c.pct)])) : null;
  d.add("Opérants les plus absents", [{ head: "Matricule" }, { head: "Nom et prénom" }, { head: "Absences", format: FMT.int, bar: XL.bad }, { head: "Autorisations", format: FMT.int, bar: XL.warn }],
    o.absentees.map((a) => [a.matricule, a.fullName, a.absences, a.autorisations]));

  const specs: ChartSpec[] = [];
  const few = (n: number) => n <= 16;
  if (days) {
    specs.push({ type: "col", title: "Cartons par jour", categories: days.cat, series: [{ name: "Cartons", ...days.col(1), color: XL.marine }], labels: few(o.byDate.length), numFmt: FMT.int });
    specs.push({ type: "line", title: "Cadence par jour (cartons/min)", categories: days.cat, series: [{ name: "Cadence", ...days.col(3), color: XL.gold }], labels: few(o.byDate.length), numFmt: "0.0" });
    specs.push({ type: "line", title: "Déchets par jour (%)", categories: days.cat, series: [{ name: "Déchet carton", ...days.col(4), color: XL.marine }, { name: "Déchet boîte", ...days.col(5), color: XL.bad }], numFmt: '0.0"%"' });
    specs.push({ type: "col", stacked: true, title: "Présents et absents par jour", categories: days.cat, series: [{ name: "Présents", ...days.col(6), color: REPORT_COLORS.present.bar }, { name: "Absents", ...days.col(7), color: REPORT_COLORS.absent.bar }], numFmt: FMT.int });
  }
  if (arts) specs.push({ type: "bar", title: "Cartons par article", categories: arts.cat, series: [{ name: "Cartons", ...arts.col(1), color: XL.marine }], labels: true, numFmt: FMT.int });
  if (waste) specs.push({ type: "col", title: "Déchets par type (quantité)", categories: waste.cat, series: [{ name: "Quantité", ...waste.col(1), pointColors: [XL.marine, XL.marine2, XL.gold, "#d8b27a", XL.bad] }], labels: true, numFmt: FMT.int });
  if (appel) specs.push({ type: "doughnut", title: "Appel", categories: appel.cat, series: [{ name: "Pointages", ...appel.col(1), pointColors: present.map((s) => REPORT_COLORS[s].bar) }], labels: true, numFmt: FMT.int });
  if (hours) specs.push({ type: "col", title: "Cartons par heure de début", categories: hours.cat, series: [{ name: "Cartons", ...hours.col(1), color: XL.marine2 }], numFmt: FMT.int });
  if (tasks) specs.push({ type: "pie", title: "Affectations par poste", categories: tasks.cat, series: [{ name: "Affectations", ...tasks.col(1), pointColors: [XL.marine, XL.gold, "#2f6fae"] }], labels: true, numFmt: FMT.int });
  if (check) specs.push({ type: "bar", title: "Checklist nouvel article (%)", categories: check.cat, series: [{ name: "% des articles", ...check.col(1), color: XL.ok }], labels: true, numFmt: '0"%"' });
  if (lines && o.byLine.length > 1) specs.push({ type: "bar", title: "Cartons par ligne", categories: lines.cat, series: [{ name: "Cartons", ...lines.col(1), color: XL.gold }], labels: true, numFmt: FMT.int });

  const pointages = ATTENDANCE_STATUSES.reduce((n, s) => n + o.attendanceTotals[s], 0);
  const head = [
    ...titleRows("Production · BK Food", subtitle, 12),
    ...kpiRows([
      { label: "Cartons", value: t.totalCartons, format: FMT.int, hint: `${o.daysCount} journée(s)` },
      { label: "Boîtes", value: t.totalBoites, format: FMT.int, hint: `${o.runsCount} article(s) passés` },
      { label: "Cadence (c/min)", value: r2(t.cadenceCartons), format: FMT.dec, hint: `${t.minutes} min de production` },
      { label: "Déchet carton", value: r2(t.pctCarton), format: FMT.pct, hint: `${t.totalDC} cartons`, tone: t.pctCarton > 2 ? "bad" : undefined },
      { label: "Déchet boîte", value: r2(t.pctBoite), format: FMT.pct, hint: `${t.totalDB} boîtes`, tone: t.pctBoite > 2 ? "bad" : undefined },
      { label: "Absence", value: r2(o.tauxAbsence), format: FMT.pct, hint: `${pointages} pointages`, tone: o.tauxAbsence > 10 ? "warn" : undefined },
    ]),
  ];
  if (specs.length === 0) head.push([{ value: "Aucune donnée de production sur la période.", textColor: XL.fg3 }]);
  const dash: Sheet<never> = { sheet: names.dash, data: head, columns: Array.from({ length: 12 }, () => ({ width: 12.5 })), showGridLines: false };
  return {
    sheets: [dash, d.sheet([26, 14, 14, 15, 15, 15, 11, 11])],
    extras: [{ charts: grid(specs, head.length + 1) }, { visuals: d.visuals }],
  };
}
