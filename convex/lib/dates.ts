/** La Tunisie est en UTC+1 toute l'année (pas d'heure d'été). */
const TUNIS_OFFSET_MS = 60 * 60 * 1000;

/** Date du jour à Tunis au format YYYY-MM-DD. */
export function tunisDate(nowMs: number = Date.now()): string {
  return new Date(nowMs + TUNIS_OFFSET_MS).toISOString().slice(0, 10);
}

/** Ajoute n jours (négatif possible) à une date YYYY-MM-DD. */
export function addDays(date: string, n: number): string {
  const d = new Date(date + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const RETENTION_DAYS = 30;
/** L'admin est prévenu quand une journée sera purgée dans moins de N jours. */
export const PURGE_WARNING_DAYS = 5;
