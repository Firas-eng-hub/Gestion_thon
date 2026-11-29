import { REPORT_COLORS, dateStats, operatorStats, totals, type PresenceReport } from "../lib/reportStats";
import { EMAIL_CSS, byDateChart, distributionChart, esc, legend, pct, shortDate } from "./charts";

/** « À surveiller » : au plus N opérants dans l'e-mail, la suite est dans l'Excel. */
const WATCH_MAX = 10;

export function reportTitle(r: PresenceReport): string {
  return r.kind === "weekly" ? "Rapport hebdomadaire de présence" : "Rapport mensuel de présence";
}

export function periodLabel(r: PresenceReport): string {
  return `du ${shortDate(r.from)} au ${shortDate(r.to)} ${r.to.slice(0, 4)}`;
}

const section = (title: string, body: string, hint = "") =>
  `<tr><td style="padding:22px 24px 0"><h2 style="margin:0 0 4px;font:600 16px Georgia,serif;color:#1a1f2b">${title}</h2>${
    hint ? `<p class="h">${hint}</p>` : '<div style="height:8px"></div>'
  }${body}</td></tr>`;

const rateColor = (rate: number) => (rate >= 90 ? REPORT_COLORS.present.bar : rate >= 75 ? REPORT_COLORS.autorisation.bar : REPORT_COLORS.absent.bar);

/** Une phrase qui résume la période, lisible sans regarder les graphiques. */
function summary(r: PresenceReport): string {
  const t = totals(r);
  const off = t.counts.conge + t.counts.repos + t.counts.recuperation;
  const abs = t.counts.absent;
  return `${t.operators} opérant(s) suivis, <b style="color:${rateColor(t.rate)}">${pct(t.rate)} de présence</b>. ${
    abs === 0 ? "Aucune absence." : `<b style="color:${REPORT_COLORS.absent.bar}">${abs} absence(s)</b>.`
  } ${off} jour(s) de congé, repos ou récupération, ${t.counts.autorisation} autorisation(s).`;
}

function kpis(r: PresenceReport): string {
  const t = totals(r);
  const items: [string, string, string][] = [
    ["Présence", pct(t.rate), rateColor(t.rate)],
    ["Absences", String(t.counts.absent), REPORT_COLORS.absent.bar],
    ["Congés · repos · récup.", String(t.counts.conge + t.counts.repos + t.counts.recuperation), REPORT_COLORS.conge.bar],
    ["Autorisations", String(t.counts.autorisation), REPORT_COLORS.autorisation.bar],
  ];
  const cells = items
    .map(([k, val, color]) => `<td width="25%" style="padding:10px 8px;border:1px solid #e3e0d8;border-top:3px solid ${color};background:#ffffff;vertical-align:top"><div style="font:600 20px Arial,sans-serif;color:${color};white-space:nowrap">${val}</div><div style="font-size:11px;color:#656873">${k}</div></td>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>${cells}</tr></table>`;
}

/** À surveiller : les opérants absents (avec les dates) ou sous 75 % de présence. */
function watchList(r: PresenceReport): string | null {
  const rows = r.operators
    .map((o) => ({ o, s: operatorStats(o), absDates: r.dates.filter((_, i) => o.cells[i] === "absent") }))
    .filter(({ s, absDates }) => absDates.length > 0 || s.rate < 75)
    .sort((a, b) => b.absDates.length - a.absDates.length || a.s.rate - b.s.rate);
  if (rows.length === 0) return null;
  const more = rows.length - WATCH_MAX;
  return rows
    .slice(0, WATCH_MAX)
    .map(({ o, s, absDates }) => `<div style="padding:8px 10px;margin-bottom:6px;border-left:3px solid ${REPORT_COLORS.absent.bar};background:#fbf3f2;font-size:13px;color:#1a1f2b"><b>${esc(o.fullName)}</b> <span style="font:12px monospace;color:#656873">${esc(o.matricule)}</span><br><span style="font-size:12px;color:#4a4f5c">${
      absDates.length ? `Absent : ${absDates.map(shortDate).join(", ")}` : "Aucune absence"
    } · présence ${pct(s.rate)}</span></div>`)
    .join("") + (more > 0 ? `<p class="h">… et ${more} autre(s) : voir la feuille Synthèse de l'Excel joint.</p>` : "");
}

/** Tous les opérants, une ligne compacte chacun : absences, congés (C + R + RC), présence. Le détail par code est dans l'Excel. */
function operatorsTable(r: PresenceReport): string {
  const rows = r.operators
    .map((o) => ({ o, s: operatorStats(o) }))
    .sort((a, b) => b.s.counts.absent - a.s.counts.absent || a.s.rate - b.s.rate || a.o.fullName.localeCompare(b.o.fullName, "fr"))
    .map(({ o, s }) => {
      const off = s.counts.conge + s.counts.repos + s.counts.recuperation;
      const abs = s.counts.absent;
      return `<tr><td>${esc(o.fullName)} <span class="m">${esc(o.matricule)}</span></td><td class="r"${abs ? ` style="color:${REPORT_COLORS.absent.bar}"` : ' style="color:#b0aea8"'}>${abs}</td><td class="r" style="color:${off ? REPORT_COLORS.conge.bar : "#b0aea8"}">${off}</td><td class="r" style="color:${s.pointed ? rateColor(s.rate) : "#b0aea8"}">${s.pointed ? pct(s.rate) : "—"}</td></tr>`;
    })
    .join("");
  return `<table class="t o"><tr><th style="text-align:left">Opérant</th><th>Abs.</th><th>Congés</th><th>Présence</th></tr>${rows}</table>`;
}

/** Le corps HTML de l'e-mail (styles en ligne, mise en page en tableaux, 640 px max). */
export function reportHtml(r: PresenceReport): string {
  const t = totals(r);
  const watch = watchList(r);
  const body =
    t.operators === 0
      ? section("Aucune donnée", `<p style="font-size:14px;color:#4a4f5c">Aucun opérant ni pointage sur la période.</p>`)
      : [
          section("En bref", `<p style="margin:0 0 12px;font-size:14px;line-height:1.5;color:#1a1f2b">${summary(r)}</p>${kpis(r)}`),
          watch ? section("À surveiller", watch, "Opérants absents sur la période ou sous 75 % de présence.") : "",
          section("Présence par jour", `<div style="margin-bottom:8px">${legend()}</div>${byDateChart(dateStats(r))}`, "Chaque barre = les opérants pointés ce jour-là ; le chiffre indique combien par code."),
          section("Répartition des codes", distributionChart(t.counts), "Nombre de jours par code sur toute la période, et leur part."),
          section(`Tous les opérants (${t.operators})`, operatorsTable(r), "Les plus absents en premier. Congés = C + R + RC. Présence = jours travaillés (P + AUTO) ÷ jours où l'opérant devait travailler (P + AUTO + A). Le détail jour par jour est dans l'Excel."),
        ].join("");
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><style>${EMAIL_CSS}</style></head><body style="margin:0;background:#f3f1ec;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1ec"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fbfaf7;border:1px solid #e3e0d8;border-radius:14px">
<tr><td style="padding:24px 24px 0"><div style="font-size:12px;color:#656873">Gestion de stock · BK Food</div><h1 style="margin:4px 0 2px;font:600 22px Georgia,serif;color:#1a1f2b">${reportTitle(r)}</h1><div style="width:32px;height:2px;background:#b8945f;margin:8px 0"></div><div style="font-size:14px;color:#4a4f5c">${periodLabel(r)}</div></td></tr>
${body}
<tr><td style="padding:22px 24px 24px;font-size:12px;line-height:1.5;color:#656873">Le fichier Excel joint contient le détail jour par jour : synthèse, calendrier en couleurs et totaux par jour.<br>Ce rapport est généré à l'envoi : aucun fichier n'est conservé sur le serveur.</td></tr>
</table></td></tr></table></body></html>`;
}
