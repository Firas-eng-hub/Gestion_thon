import { ATTENDANCE_INFO, ATTENDANCE_STATUSES, WEEKDAYS, weekdayOf } from "../lib/attendance";
import { REPORT_COLORS, type Counts } from "../lib/reportStats";

/**
 * Graphiques de l'e-mail en HTML pur (tableaux et styles en ligne) :
 * les messageries n'exécutent pas de JavaScript et bloquent souvent les images.
 */

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** 2026-11-16 → « lun. 16 nov. » */
export function shortDate(d: string): string {
  return `${WEEKDAYS[weekdayOf(d)].slice(0, 3).toLowerCase()}. ${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
}

export const pct = (n: number) => `${(Math.round(n * 10) / 10).toString().replace(".", ",")} %`;

/** Barre empilée : une part par code, largeur proportionnelle. */
export function stackedBar(counts: Counts, height = 14): string {
  const total = ATTENDANCE_STATUSES.reduce((n, s) => n + counts[s], 0);
  if (total === 0) return `<div style="height:${height}px;background:#ece9e2;border-radius:3px"></div>`;
  const cells = ATTENDANCE_STATUSES.filter((s) => counts[s] > 0)
    .map((s) => `<td title="${ATTENDANCE_INFO[s].label}" style="width:${(counts[s] / total) * 100}%;height:${height}px;background:${REPORT_COLORS[s].bar};padding:0;font-size:0;line-height:0">&nbsp;</td>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;border-radius:3px;overflow:hidden"><tr>${cells}</tr></table>`;
}

/** Barre simple (0 à 100 %). */
export function rateBar(rate: number, color: string): string {
  const w = Math.max(0, Math.min(100, rate));
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#ece9e2"><tr>${
    w > 0 ? `<td style="width:${w}%;height:8px;background:${color};padding:0;font-size:0;line-height:0">&nbsp;</td>` : ""
  }${w < 100 ? `<td style="height:8px;padding:0;font-size:0;line-height:0">&nbsp;</td>` : ""}</tr></table>`;
}

export function legend(): string {
  return ATTENDANCE_STATUSES.map(
    (s) =>
      `<span style="display:inline-block;margin:0 12px 4px 0;font-size:12px;color:#4a4f5c"><span style="display:inline-block;width:10px;height:10px;border-radius:2px;background:${REPORT_COLORS[s].bar};vertical-align:middle"></span> ${ATTENDANCE_INFO[s].code} ${ATTENDANCE_INFO[s].label}</span>`,
  ).join("");
}

/** Présence par jour : une ligne par date, barre empilée et nombre de pointages. */
export function byDateChart(rows: { date: string; counts: Counts }[]): string {
  const body = rows
    .map(({ date, counts }) => {
      const total = ATTENDANCE_STATUSES.reduce((n, s) => n + counts[s], 0);
      return `<tr><td style="padding:3px 8px 3px 0;font-size:12px;color:#4a4f5c;white-space:nowrap">${shortDate(date)}</td><td style="padding:3px 0;width:100%">${stackedBar(counts)}</td><td style="padding:3px 0 3px 8px;font:12px monospace;color:#1a1f2b;text-align:right">${total}</td></tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>`;
}

/** Répartition des codes sur la période : une barre horizontale par code. */
export function distributionChart(counts: Counts): string {
  const max = Math.max(1, ...ATTENDANCE_STATUSES.map((s) => counts[s]));
  const body = ATTENDANCE_STATUSES.map(
    (s) =>
      `<tr><td style="padding:3px 8px 3px 0;font-size:12px;color:#4a4f5c;white-space:nowrap">${ATTENDANCE_INFO[s].label}</td><td style="padding:3px 0;width:100%">${rateBar((counts[s] / max) * 100, REPORT_COLORS[s].bar)}</td><td style="padding:3px 0 3px 8px;font:12px monospace;color:#1a1f2b;text-align:right">${counts[s]}</td></tr>`,
  ).join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${body}</table>`;
}
