import type { Cell, Sheet } from "write-excel-file/universal";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../attendance";
import type { ExportSheet } from "../exportSheets";
import { REPORT_COLORS } from "../reportStats";
import type { CellVisual } from "./inject";
import { cellRef } from "./refs";
import { headCell, XL } from "./theme";

const BARS: Record<string, string> = {
  "Total cartons": XL.marine,
  "Q. cartons": XL.marine,
  "Nbre boîtes": XL.marine2,
  "Total boîtes": XL.marine2,
  "Cadence (cartons/min)": XL.gold,
  "Durée (min)": XL.gold,
};
const STATUS_TONE: Record<string, { bg: string; fg: string }> = {
  Validée: REPORT_COLORS.present,
  Transmise: REPORT_COLORS.autorisation,
  Brouillon: { bg: "#ece9e2", fg: XL.fg2 },
};

/** Couleur de fond d'une cellule selon son contenu (codes de présence, statut de la journée, coches). */
function tone(header: string, v: string | number): { backgroundColor?: string; textColor?: string } {
  if (header === "Statut") {
    const code = ATTENDANCE_STATUSES.find((s) => ATTENDANCE_INFO[s].code === v);
    if (code) return { backgroundColor: REPORT_COLORS[code].bg, textColor: REPORT_COLORS[code].fg };
    const st = STATUS_TONE[String(v)];
    if (st) return { backgroundColor: st.bg, textColor: st.fg };
  }
  if (v === "OK") return { backgroundColor: REPORT_COLORS.present.bg, textColor: REPORT_COLORS.present.fg };
  return {};
}

/** Les feuilles détaillées de l'export : en-têtes marine figés, lignes alternées, couleurs et barres de données. */
export function detailSheets(list: ExportSheet[]): { sheets: Sheet<never>[]; visuals: CellVisual[][] } {
  const sheets: Sheet<never>[] = [];
  const visuals: CellVisual[][] = [];
  for (const { name, headers: h, rows } of list) {
    const headers = h.length ? h : ["(aucune donnée)"];
    const data: Cell[][] = [
      headers.map(headCell),
      ...rows.map((r, i) =>
        r.map((v, j): Cell => ({
          value: v === "" ? undefined : v,
          backgroundColor: i % 2 ? XL.page : undefined,
          bottomBorderStyle: "hair",
          bottomBorderColor: XL.line,
          ...(typeof v === "number" && !Number.isInteger(v) ? { format: "0.00" } : {}),
          ...tone(headers[j], v),
        })),
      ),
    ];
    const vis: CellVisual[] = [];
    if (rows.length > 0) {
      headers.forEach((head, j) => {
        const sqref = `${cellRef(2, j + 1)}:${cellRef(rows.length + 1, j + 1)}`;
        if (BARS[head]) vis.push({ kind: "bar", sqref, color: BARS[head] });
        else if (head.startsWith("% ")) vis.push({ kind: "scale", sqref, low: "#ffffff", high: "#f3c6c1" });
      });
    }
    sheets.push({
      sheet: name.slice(0, 31),
      stickyRowsCount: 1,
      showGridLines: false,
      columns: headers.map((x) => ({ width: Math.min(40, Math.max(11, x.length + 3)) })),
      data,
    });
    visuals.push(vis);
  }
  return { sheets, visuals };
}
