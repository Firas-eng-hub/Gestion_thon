import { ATTENDANCE_STATUSES, countByStatus, isWorking, type AttendanceStatus } from "./attendance";

/** Une ligne du rapport : un opérant et son code pour chaque date de la période (null = non pointé). */
export type ReportOperator = {
  matricule: string;
  fullName: string;
  site: string;
  line: string;
  cells: (AttendanceStatus | null)[];
};

export type ReportKind = "weekly" | "monthly";

export type PresenceReport = {
  kind: ReportKind;
  from: string;
  to: string;
  dates: string[];
  operators: ReportOperator[];
};

export type Counts = Record<AttendanceStatus, number>;

const statusesOf = (cells: (AttendanceStatus | null)[]) =>
  cells.filter((c): c is AttendanceStatus => c !== null).map((status) => ({ status }));

/**
 * Taux de présence (%) = jours travaillés (P + AUTO) / jours où l'opérant devait travailler (P + AUTO + A).
 * Congés, repos et récupérations sont prévus : ils ne font pas baisser le taux.
 */
export function presenceRate(c: Counts): number {
  const worked = ATTENDANCE_STATUSES.filter(isWorking).reduce((n, s) => n + c[s], 0);
  const due = worked + c.absent;
  return due === 0 ? 100 : (worked / due) * 100;
}

export function operatorStats(op: ReportOperator) {
  const counts = countByStatus(statusesOf(op.cells));
  const pointed = op.cells.filter((c) => c !== null).length;
  return { counts, pointed, missing: op.cells.length - pointed, rate: presenceRate(counts) };
}

/** Totaux par date (colonne du calendrier). */
export function dateStats(report: PresenceReport) {
  return report.dates.map((date, i) => ({
    date,
    counts: countByStatus(statusesOf(report.operators.map((o) => o.cells[i]))),
  }));
}

export function totals(report: PresenceReport) {
  const counts = countByStatus(statusesOf(report.operators.flatMap((o) => o.cells)));
  return { counts, rate: presenceRate(counts), operators: report.operators.length };
}

/** Couleurs des codes dans l'Excel et l'e-mail (fond clair, texte foncé), alignées sur design.md. */
export const REPORT_COLORS: Record<AttendanceStatus, { bg: string; fg: string; bar: string }> = {
  present: { bg: "#dcefe3", fg: "#1f5c39", bar: "#2e7d4f" }, // vert
  absent: { bg: "#f6d9d6", fg: "#8a2620", bar: "#b3362f" }, // rouge
  conge: { bg: "#dbe7f4", fg: "#1d4d7d", bar: "#2f6fae" }, // bleu
  repos: { bg: "#e8e0f3", fg: "#553d7a", bar: "#7b5ea7" }, // violet
  autorisation: { bg: "#f6e6cc", fg: "#7a4510", bar: "#b06d12" }, // ambre
  recuperation: { bg: "#d3eeee", fg: "#145f5f", bar: "#1f8a8a" }, // turquoise
};
