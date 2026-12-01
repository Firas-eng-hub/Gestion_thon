import type { Cell, Sheet } from "write-excel-file/universal";
import type { CellVisual } from "./inject";
import { cellRef, rangeRef } from "./refs";
import { bodyCell, headCell, sectionCell, titleRows } from "./theme";

export type Column = { head: string; format?: string; bar?: string; scale?: [string, string] };
export type TableRefs = {
  /** Plage et valeurs de la 1re colonne (catégories d'un graphique). */
  cat: { ref: string; values: string[] };
  /** Plage et valeurs de la colonne j (0 = 1re). */
  col: (j: number) => { ref: string; values: number[] };
};

/** Feuille de données empilant des tableaux titrés ; chaque tableau renvoie ses plages pour les graphiques. */
export class DataSheet {
  readonly name: string;
  rows: Cell[][];
  visuals: CellVisual[] = [];

  constructor(name: string, title: string, subtitle: string, width = 8) {
    this.name = name;
    this.rows = titleRows(title, subtitle, width);
  }

  add(title: string, columns: Column[], body: (string | number)[][]): TableRefs | null {
    if (body.length === 0) return null;
    this.rows.push([sectionCell(title)]);
    this.rows.push(columns.map((c) => headCell(c.head)));
    const first = this.rows.length + 1; // ligne Excel de la 1re donnée
    body.forEach((r, i) => this.rows.push(r.map((v, j) => bodyCell(v, i, columns[j]?.format))));
    const last = first + body.length - 1;
    columns.forEach((c, j) => {
      const sqref = `${cellRef(first, j + 1)}:${cellRef(last, j + 1)}`;
      if (c.bar) this.visuals.push({ kind: "bar", sqref, color: c.bar });
      if (c.scale) this.visuals.push({ kind: "scale", sqref, low: c.scale[0], high: c.scale[1] });
    });
    this.rows.push([]);
    return {
      cat: { ref: rangeRef(this.name, first, 1, last), values: body.map((r) => String(r[0])) },
      col: (j) => ({ ref: rangeRef(this.name, first, j + 1, last), values: body.map((r) => Number(r[j]) || 0) }),
    };
  }

  sheet(widths: number[]): Sheet<never> {
    return { sheet: this.name, data: this.rows, columns: widths.map((width) => ({ width })), showGridLines: false };
  }
}

/** dd/mm à partir de YYYY-MM-DD. */
export const ddmm = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}`;
export const frDate = (d: string) => `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}`;
