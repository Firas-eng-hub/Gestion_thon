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

/** Toutes les dates de from à to inclus (YYYY-MM-DD). */
export function datesBetween(from: string, to: string): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 400; d = addDays(d, 1)) out.push(d);
  return out;
}

/** La semaine précédente, du lundi au dimanche. */
export function previousWeek(today: string): { from: string; to: string } {
  const weekday = new Date(today + "T00:00:00Z").getUTCDay(); // 0 = dimanche
  const monday = addDays(today, -((weekday + 6) % 7));
  return { from: addDays(monday, -7), to: addDays(monday, -1) };
}

/** Le mois précédent, du 1er au dernier jour. */
export function previousMonth(today: string): { from: string; to: string } {
  const to = addDays(today.slice(0, 7) + "-01", -1);
  return { from: to.slice(0, 7) + "-01", to };
}

export const RETENTION_DAYS = 30;
/** L'admin est prévenu quand une journée sera purgée dans moins de N jours. */
export const PURGE_WARNING_DAYS = 5;
