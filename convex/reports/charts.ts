import { ATTENDANCE_INFO, ATTENDANCE_STATUSES, WEEKDAYS, weekdayOf, type AttendanceStatus } from "../lib/attendance";
import { REPORT_COLORS, type Counts } from "../lib/reportStats";

/**
 * Graphiques de l'e-mail en HTML pur (tableaux, pas d'images ni de JavaScript).
 * Les styles répétés passent par les classes de EMAIL_CSS : Gmail coupe les e-mails de plus de 102 Ko.
 */
export const EMAIL_CSS = [
  ".t{border-collapse:collapse;width:100%}",
  ".l{padding:3px 8px 3px 0;font-size:12px;color:#4a4f5c;white-space:nowrap}",
  ".s{height:20px;padding:0;font:600 11px Arial,sans-serif;color:#fff;text-align:center;white-space:nowrap}",
  ".e{height:20px;background:#ece9e2;font-size:11px;color:#656873;text-align:center}",
  ".c{display:inline-block;min-width:18px;padding:1px 6px;border-radius:4px;font:600 12px Arial,sans-serif;text-align:center}",
  ".o td{padding:6px 4px;border-bottom:1px solid #eeebe4;font-size:13px;color:#1a1f2b}",
  ".o th{padding:4px;font-size:11px;font-weight:600;color:#4a4f5c;border-bottom:1px solid #d9d5cc;text-align:right}",
  ".r{text-align:right;font:600 13px Arial,sans-serif;white-space:nowrap}",
  ".m{font:11px monospace;color:#656873}",
  ".h{margin:0 0 10px;font-size:12px;color:#656873}",
].join("");

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

/** 2026-11-16 → « lun. 16 nov. » */
export function shortDate(d: string): string {
  return `${WEEKDAYS[weekdayOf(d)].slice(0, 3).toLowerCase()}. ${Number(d.slice(8, 10))} ${MONTHS[Number(d.slice(5, 7)) - 1]}`;
}

export const pct = (n: number) => `${(Math.round(n * 10) / 10).toString().replace(".", ",")}&nbsp;%`;
const sum = (c: Counts) => ATTENDANCE_STATUSES.reduce((n, s) => n + c[s], 0);
const round = (n: number) => Math.round(n * 10) / 10;

/** Barre empilée : une part par code, son nombre écrit dessus quand la part est assez large. */
export function stackedBar(counts: Counts): string {
  const total = sum(counts);
  if (total === 0) return `<div class="e">aucun pointage</div>`;
  const cells = ATTENDANCE_STATUSES.filter((s) => counts[s] > 0)
    .map((s) => {
      const w = (counts[s] / total) * 100;
      return `<td class="s" style="width:${round(w)}%;background:${REPORT_COLORS[s].bar}">${w >= 9 ? counts[s] : ""}</td>`;
    })
    .join("");
  return `<table class="t"><tr>${cells}</tr></table>`;
}

/** Barre simple 0–100 % avec un libellé (dessus si la place suffit, sinon à côté). */
export function rateBar(rate: number, color: string, text: string): string {
  const w = Math.max(0, Math.min(100, rate));
  const inside = w >= 12;
  return `<table class="t" style="background:#ece9e2"><tr>${w > 0 ? `<td class="s" style="width:${round(w)}%;background:${color}">${inside ? text : ""}</td>` : ""}${
    w < 100 ? `<td class="s" style="color:#4a4f5c;text-align:left;padding-left:4px">${inside ? "" : text}</td>` : ""
  }</tr></table>`;
}

/** Pastille colorée d'un code. */
export const chip = (s: AttendanceStatus, text: string = ATTENDANCE_INFO[s].code) =>
  `<span class="c" style="background:${REPORT_COLORS[s].bg};color:${REPORT_COLORS[s].fg}">${text}</span>`;

export function legend(): string {
  return ATTENDANCE_STATUSES.map((s) => `<span style="display:inline-block;margin:0 10px 6px 0;font-size:12px;color:#4a4f5c">${chip(s)} ${ATTENDANCE_INFO[s].label}</span>`).join("");
}

/** Présence par jour : une ligne par date, barre empilée chiffrée. */
export function byDateChart(rows: { date: string; counts: Counts }[]): string {
  return `<table class="t">${rows.map(({ date, counts }) => `<tr><td class="l">${shortDate(date)}</td><td style="padding:3px 0;width:100%">${stackedBar(counts)}</td></tr>`).join("")}</table>`;
}

/** Répartition des codes : une barre par code, le nombre dessus et la part à droite. */
export function distributionChart(counts: Counts): string {
  const total = Math.max(1, sum(counts));
  const max = Math.max(1, ...ATTENDANCE_STATUSES.map((s) => counts[s]));
  const body = ATTENDANCE_STATUSES.map(
    (s) =>
      `<tr><td class="l">${chip(s)} ${ATTENDANCE_INFO[s].label}</td><td style="padding:3px 0;width:100%">${rateBar((counts[s] / max) * 100, REPORT_COLORS[s].bar, String(counts[s]))}</td><td class="l" style="padding:3px 0 3px 8px;text-align:right">${pct((counts[s] / total) * 100)}</td></tr>`,
  ).join("");
  return `<table class="t">${body}</table>`;
}
