import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../lib/attendance";
import { dateStats, operatorStats, totals, type PresenceReport } from "../lib/reportStats";
import { byDateChart, distributionChart, esc, legend, pct, rateBar, shortDate } from "./charts";

export function reportTitle(r: PresenceReport): string {
  return r.kind === "weekly" ? "Rapport hebdomadaire de présence" : "Rapport mensuel de présence";
}

export function periodLabel(r: PresenceReport): string {
  return `du ${shortDate(r.from)} au ${shortDate(r.to)} ${r.to.slice(0, 4)}`;
}

const section = (title: string, body: string) =>
  `<tr><td style="padding:20px 24px 0"><h2 style="margin:0 0 10px;font:500 16px Georgia,serif;color:#1a1f2b">${title}</h2>${body}</td></tr>`;

function kpis(r: PresenceReport): string {
  const t = totals(r);
  const items: [string, string][] = [
    ["Présence", pct(t.rate)],
    ["Absences (A)", String(t.counts.absent)],
    ["Congés, repos, récup.", String(t.counts.conge + t.counts.repos + t.counts.recuperation)],
    ["Autorisations", String(t.counts.autorisation)],
    ["Opérants", String(t.operators)],
  ];
  const cells = items
    .map(([k, val]) => `<td style="padding:10px;border:1px solid #e3e0d8;background:#fbfaf7;vertical-align:top"><div style="font:500 18px monospace;color:#1a1f2b;white-space:nowrap">${val}</div><div style="font-size:11px;color:#656873">${k}</div></td>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>${cells}</tr></table>`;
}

/** Tous les opérants : jours par code et barre de présence, les plus absents d'abord. */
function operatorsTable(r: PresenceReport): string {
  const th = (s: string, align = "center") => `<th style="padding:6px 4px;font-size:11px;font-weight:600;color:#4a4f5c;text-align:${align};border-bottom:1px solid #d9d5cc">${s}</th>`;
  const rows = r.operators
    .map((o) => ({ o, s: operatorStats(o) }))
    .sort((a, b) => b.s.counts.absent - a.s.counts.absent || a.s.rate - b.s.rate || a.o.fullName.localeCompare(b.o.fullName, "fr"))
    .map(({ o, s }) => {
      const td = (v: number, color: string) => `<td style="padding:5px 4px;font:12px monospace;text-align:center;color:${v ? color : "#b0aea8"}">${v}</td>`;
      return `<tr style="border-bottom:1px solid #eeebe4"><td style="padding:5px 4px;font:12px monospace;color:#656873">${esc(o.matricule)}</td><td style="padding:5px 4px;font-size:13px;color:#1a1f2b">${esc(o.fullName)}</td>${ATTENDANCE_STATUSES.map((st) => td(s.counts[st], st === "absent" ? "#b3362f" : "#1a1f2b")).join("")}<td style="padding:5px 4px;width:90px">${rateBar(s.rate, s.rate >= 90 ? "#2e7d4f" : s.rate >= 75 ? "#a65f17" : "#b3362f")}<div style="font:11px monospace;color:#4a4f5c;text-align:right">${s.pointed ? pct(s.rate) : "—"}</div></td></tr>`;
    })
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>${th("Mat.", "left")}${th("Nom et prénom", "left")}${ATTENDANCE_STATUSES.map((s) => th(ATTENDANCE_INFO[s].code)).join("")}${th("Présence", "right")}</tr>${rows}</table>`;
}

/** Le corps HTML de l'e-mail (styles en ligne, mise en page en tableaux, 640 px max). */
export function reportHtml(r: PresenceReport): string {
  const t = totals(r);
  const body =
    t.operators === 0
      ? section("Aucune donnée", `<p style="font-size:14px;color:#4a4f5c">Aucun opérant ni pointage sur la période.</p>`)
      : [
          section("En bref", kpis(r)),
          section("Présence par jour", `${byDateChart(dateStats(r))}<div style="margin-top:8px">${legend()}</div>`),
          section("Répartition des codes", distributionChart(t.counts)),
          section(`Tous les opérants (${t.operators})`, operatorsTable(r)),
        ].join("");
  return `<!doctype html><html lang="fr"><body style="margin:0;background:#f3f1ec;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f1ec"><tr><td align="center" style="padding:16px 8px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#fbfaf7;border:1px solid #e3e0d8;border-radius:14px">
<tr><td style="padding:24px 24px 0"><div style="font-size:12px;color:#656873">Gestion Thon · BK Food</div><h1 style="margin:4px 0 2px;font:500 22px Georgia,serif;color:#1a1f2b">${reportTitle(r)}</h1><div style="width:32px;height:1px;background:#b8945f;margin:8px 0"></div><div style="font-size:13px;color:#4a4f5c">${periodLabel(r)}</div></td></tr>
${body}
<tr><td style="padding:20px 24px 24px;font-size:12px;color:#656873">Le détail jour par jour, avec un calendrier en couleurs, est dans le fichier Excel joint. Ce rapport est généré à l'envoi : aucun fichier n'est conservé sur le serveur.</td></tr>
</table></td></tr></table></body></html>`;
}
