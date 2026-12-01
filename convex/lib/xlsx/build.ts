import writeXlsxFile, { type Sheet } from "write-excel-file/universal";
import type { ExportSheet } from "../exportSheets";
import type { Overview } from "../overview";
import { frDate } from "./dataSheet";
import { detailSheets } from "./detailSheets";
import { decorateWorkbook, type SheetExtras } from "./inject";
import { productionBook } from "./productionBook";

/** Écrit les feuilles puis ajoute graphiques et barres de données (extras[i] = feuille i + 1). */
export async function buildWorkbook(sheets: Sheet<never>[], extras: SheetExtras[]): Promise<Uint8Array> {
  const blob = await writeXlsxFile(sheets, { fontFamily: "Calibri", fontSize: 10 }).toBlob();
  return decorateWorkbook(new Uint8Array(await blob.arrayBuffer()), extras);
}

/**
 * Le classeur de l'export (manuel ou de secours) : tableau de bord avec graphiques en tête,
 * puis les fiches détaillées, puis les données des graphiques.
 */
export async function exportWorkbook(input: { sheets: ExportSheet[]; overview: Overview; from: string; to: string }): Promise<Uint8Array> {
  const subtitle = `Export du ${frDate(input.from)} au ${frDate(input.to)} · ${input.overview.daysCount} journée(s)`;
  const prod = productionBook(input.overview, { dash: "Tableau de bord", data: "Données graphiques" }, subtitle);
  const detail = detailSheets(input.sheets);
  return buildWorkbook(
    [prod.sheets[0], ...detail.sheets, prod.sheets[1]],
    [prod.extras[0], ...detail.visuals.map((visuals) => ({ visuals })), prod.extras[1]],
  );
}

export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
