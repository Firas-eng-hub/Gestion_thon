import writeXlsxFile from "write-excel-file/universal";
import type { Cell, Sheet } from "write-excel-file/universal";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../lib/attendance";
import { REPORT_COLORS, dateStats, operatorStats, totals, type PresenceReport } from "../lib/reportStats";

const head = (value: string): Cell => ({ value, fontWeight: "bold", backgroundColor: "#ece9e2" });
const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
const round1 = (n: number) => Math.round(n * 10) / 10;

/** Synthèse : une ligne par opérant, le nombre de jours par code et le taux de présence. */
function summarySheet(r: PresenceReport): Sheet<never> {
  const headers = ["Matricule", "Nom et prénom", "Site", "Ligne", ...ATTENDANCE_STATUSES.map((s) => ATTENDANCE_INFO[s].code), "Non pointé", "Présence %"];
  const rows: Cell[][] = r.operators.map((o) => {
    const s = operatorStats(o);
    return [
      { value: Number(o.matricule) || o.matricule },
      { value: o.fullName },
      { value: o.site || undefined },
      { value: o.line || undefined },
      ...ATTENDANCE_STATUSES.map((st): Cell => ({ value: s.counts[st], align: "center" })),
      { value: s.missing, align: "center" },
      { value: round1(s.rate), align: "right" },
    ];
  });
  const t = totals(r);
  rows.push([
    { value: "Total", fontWeight: "bold" },
    { value: `${t.operators} opérants` },
    { value: undefined },
    { value: undefined },
    ...ATTENDANCE_STATUSES.map((st): Cell => ({ value: t.counts[st], fontWeight: "bold", align: "center" })),
    { value: undefined },
    { value: round1(t.rate), fontWeight: "bold", align: "right" },
  ]);
  return {
    sheet: "Synthèse",
    stickyRowsCount: 1,
    columns: [{ width: 11 }, { width: 28 }, { width: 6 }, { width: 12 }, ...ATTENDANCE_STATUSES.map(() => ({ width: 7 })), { width: 11 }, { width: 11 }],
    data: [headers.map(head), ...rows],
  };
}

/** Calendrier : opérants en lignes, jours en colonnes, chaque case colorée selon le code (la vue graphique). */
function calendarSheet(r: PresenceReport): Sheet<never> {
  const headers = [head("Matricule"), head("Nom et prénom"), ...r.dates.map((d) => ({ ...head(ddmm(d)), align: "center" as const }))];
  const rows: Cell[][] = r.operators.map((o) => [
    { value: Number(o.matricule) || o.matricule },
    { value: o.fullName },
    ...o.cells.map((c): Cell =>
      c ? { value: ATTENDANCE_INFO[c].code, align: "center", backgroundColor: REPORT_COLORS[c].bg, textColor: REPORT_COLORS[c].fg } : { value: undefined },
    ),
  ]);
  const legend: Cell[][] = [
    [],
    [{ value: "Légende", fontWeight: "bold" }],
    ...ATTENDANCE_STATUSES.map((s): Cell[] => [
      { value: ATTENDANCE_INFO[s].code, align: "center", backgroundColor: REPORT_COLORS[s].bg, textColor: REPORT_COLORS[s].fg },
      { value: ATTENDANCE_INFO[s].label },
    ]),
  ];
  return {
    sheet: "Calendrier",
    stickyRowsCount: 1,
    stickyColumnsCount: 2,
    columns: [{ width: 11 }, { width: 28 }, ...r.dates.map(() => ({ width: 6 }))],
    data: [headers, ...rows, ...legend],
  };
}

/** Par jour : le nombre d'opérants par code pour chaque date. */
function byDateSheet(r: PresenceReport): Sheet<never> {
  const headers = ["Date", ...ATTENDANCE_STATUSES.map((s) => ATTENDANCE_INFO[s].label)];
  return {
    sheet: "Par jour",
    stickyRowsCount: 1,
    columns: [{ width: 12 }, ...ATTENDANCE_STATUSES.map(() => ({ width: 13 }))],
    data: [headers.map(head), ...dateStats(r).map(({ date, counts }) => [{ value: date }, ...ATTENDANCE_STATUSES.map((s): Cell => ({ value: counts[s], align: "center" }))])],
  };
}

function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Le classeur Excel du rapport, encodé en base64 pour la pièce jointe. */
export async function reportWorkbook(r: PresenceReport): Promise<string> {
  const blob = await writeXlsxFile([summarySheet(r), calendarSheet(r), byDateSheet(r)]).toBlob();
  return toBase64(new Uint8Array(await blob.arrayBuffer()));
}
