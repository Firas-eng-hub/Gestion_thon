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

/** Taux de présence (%) = jours travaillés (P + AUTO) / jours pointés. */
export function presenceRate(c: Counts): number {
  const pointed = ATTENDANCE_STATUSES.reduce((n, s) => n + c[s], 0);
  const worked = ATTENDANCE_STATUSES.filter(isWorking).reduce((n, s) => n + c[s], 0);
  return pointed === 0 ? 0 : (worked / pointed) * 100;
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
  present: { bg: "#dcefe3", fg: "#1f5c39", bar: "#2e7d4f" },
  absent: { bg: "#f6d9d6", fg: "#8a2620", bar: "#b3362f" },
  conge: { bg: "#e9e5dc", fg: "#4a4f5c", bar: "#b8b2a4" },
  repos: { bg: "#e1ddd3", fg: "#4a4f5c", bar: "#948e80" },
  autorisation: { bg: "#f3e3cf", fg: "#7a4510", bar: "#a65f17" },
  recuperation: { bg: "#dcd8ce", fg: "#3d4250", bar: "#6f6a5f" },
};
