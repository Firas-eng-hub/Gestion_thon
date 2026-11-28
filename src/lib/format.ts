import { ConvexError } from "convex/values";

const nf = (digits: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const fmtInt = (n: number) => nf(0).format(n);
export const fmtNum = (n: number, digits = 2) => nf(digits).format(n);
export const fmtPct = (n: number) => `${nf(2).format(n)} %`;

/** 2026-11-28 → « sam. 28 nov. 2026 » */
export function fmtDate(date: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", year: "numeric" }) {
  return new Date(date + "T12:00:00").toLocaleDateString("fr-FR", opts);
}

export function fmtDateTime(ms?: number | null) {
  if (!ms) return "";
  return new Date(ms).toLocaleString("fr-FR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}

/** Date du jour (heure locale du téléphone) au format YYYY-MM-DD. */
export function todayLocal(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDaysLocal(date: string, n: number): string {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Heure actuelle HH:MM. */
export function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

/** Message lisible pour une erreur Convex. */
export function errorMessage(e: unknown): string {
  if (e instanceof ConvexError) return typeof e.data === "string" ? e.data : JSON.stringify(e.data);
  if (e instanceof Error) {
    if (/network|fetch|connection/i.test(e.message)) return "Connexion perdue. Réessayez.";
    return "Une erreur est survenue. Réessayez.";
  }
  return "Une erreur est survenue.";
}
