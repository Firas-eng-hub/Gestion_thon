import type { Cell } from "write-excel-file/universal";

/** Couleurs « Atelier » (design.md) pour les classeurs Excel. */
export const XL = {
  marine: "#00233a",
  marine2: "#2f4f6a",
  gold: "#c99240",
  page: "#f5f3ee",
  tile: "#f4f1ea",
  line: "#e4dfd3",
  fg: "#1a1f2b",
  fg2: "#4a5263",
  fg3: "#8a8f99",
  ok: "#2e7d4f",
  bad: "#b3362f",
  warn: "#b06d12",
  white: "#ffffff",
};

/** Palette des séries (graphiques à plusieurs couleurs). */
export const SERIES = [XL.marine, XL.gold, "#2f6fae", "#2e7d4f", "#b3362f", "#7b5ea7", "#1f8a8a", "#b06d12", "#8a8f99"];

export const FMT = { int: "#,##0", dec: "#,##0.00", pct: '0.0" %"' };

/** Ligne d'une cellule fusionnée sur n colonnes (les cellules couvertes restent vides). */
export function spanRow(cell: Exclude<Cell, null | undefined | string | number | boolean | Date>, n: number): Cell[] {
  return [{ ...cell, columnSpan: n }, ...Array.from({ length: n - 1 }, () => null)];
}

/** Bandeau de titre et sous-titre doré d'une feuille de synthèse. */
export function titleRows(title: string, subtitle: string, width: number): Cell[][] {
  return [
    spanRow({ value: title, fontSize: 18, fontWeight: "bold", textColor: XL.white, backgroundColor: XL.marine, height: 36, alignVertical: "center", indent: 1 }, width),
    spanRow({ value: subtitle, fontSize: 11, textColor: XL.fg2, backgroundColor: XL.page, height: 22, alignVertical: "center", indent: 1, bottomBorderStyle: "medium", bottomBorderColor: XL.gold }, width),
    [],
  ];
}

export type Kpi = { label: string; value: number; format: string; hint?: string; tone?: "ok" | "bad" | "warn" };

/** Tuiles d'indicateurs : libellé, grand chiffre, précision (chaque tuile sur 2 colonnes). */
export function kpiRows(kpis: Kpi[]): Cell[][] {
  const tile = { backgroundColor: XL.tile, leftBorderStyle: "thick" as const, leftBorderColor: XL.gold };
  const label: Cell[] = [];
  const value: Cell[] = [];
  const hint: Cell[] = [];
  for (const k of kpis) {
    label.push(...spanRow({ ...tile, value: k.label, fontSize: 9, textColor: XL.fg2, indent: 1, height: 18, alignVertical: "bottom" }, 2));
    value.push(
      ...spanRow({ ...tile, value: k.value, format: k.format, fontSize: 20, fontWeight: "bold", textColor: k.tone ? XL[k.tone] : XL.marine, indent: 1, height: 32, align: "left" }, 2),
    );
    hint.push(...spanRow({ ...tile, value: k.hint ?? "", fontSize: 8, textColor: XL.fg3, indent: 1, height: 16, alignVertical: "top" }, 2));
  }
  return [label, value, hint, []];
}

/** En-tête de tableau : fond marine, texte blanc. */
export const headCell = (value: string): Cell => ({
  value,
  fontWeight: "bold",
  textColor: XL.white,
  backgroundColor: XL.marine,
  alignVertical: "center",
  height: 22,
  wrap: true,
});

/** Titre de section dans une feuille de données. */
export const sectionCell = (value: string): Cell => ({ value, fontSize: 12, fontWeight: "bold", textColor: XL.marine, bottomBorderStyle: "thin", bottomBorderColor: XL.gold, height: 22 });

/** Cellule de tableau, lignes alternées sur fond pierre. */
export function bodyCell(value: string | number | undefined, i: number, format?: string): Cell {
  return { value, format, backgroundColor: i % 2 ? XL.page : undefined, textColor: XL.fg, bottomBorderStyle: "hair", bottomBorderColor: XL.line };
}
