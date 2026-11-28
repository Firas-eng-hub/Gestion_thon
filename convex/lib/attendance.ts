/**
 * Codes de présence, partagés par le backend et le front (appel, calendrier, export).
 * Les valeurs stockées sont en ASCII ; les codes courts sont ceux des fiches papier.
 */
export const ATTENDANCE_STATUSES = ["present", "absent", "conge", "repos", "autorisation", "recuperation"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export type AttendanceTone = "ok" | "warn" | "bad" | "neutral";

export const ATTENDANCE_INFO: Record<AttendanceStatus, { code: string; label: string; short: string; tone: AttendanceTone }> = {
  present: { code: "P", label: "Présent", short: "Présent", tone: "ok" },
  absent: { code: "A", label: "Absent", short: "Absent", tone: "bad" },
  conge: { code: "C", label: "Congé", short: "Congé", tone: "neutral" },
  repos: { code: "R", label: "Repos", short: "Repos", tone: "neutral" },
  autorisation: { code: "AUTO", label: "Autorisation", short: "Autor.", tone: "warn" },
  recuperation: { code: "RC", label: "Récupération", short: "Récup.", tone: "neutral" },
};

/** Les statuts où l'opérant travaille sur la ligne : lui seul peut être affecté à un poste (R/S/P). */
export function isWorking(status: AttendanceStatus): boolean {
  return status === "present" || status === "autorisation";
}

/** Jours de la semaine, index = Date.getUTCDay() (0 = dimanche). */
export const WEEKDAYS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"] as const;

/** Jour de la semaine (0 = dimanche) d'une date YYYY-MM-DD. */
export function weekdayOf(date: string): number {
  return new Date(date + "T00:00:00Z").getUTCDay();
}

/**
 * Statut proposé pour un opérant pas encore pointé :
 * le planning saisi par l'admin d'abord, puis le congé hebdomadaire, sinon présent.
 */
export function defaultStatus(date: string, dayOff: number | undefined, planned?: AttendanceStatus): AttendanceStatus {
  if (planned) return planned;
  if (dayOff !== undefined && weekdayOf(date) === dayOff) return "conge";
  return "present";
}

/** Nombre de pointages par statut. */
export function countByStatus(rows: { status: AttendanceStatus }[]): Record<AttendanceStatus, number> {
  const c = Object.fromEntries(ATTENDANCE_STATUSES.map((s) => [s, 0])) as Record<AttendanceStatus, number>;
  for (const r of rows) c[r.status]++;
  return c;
}
