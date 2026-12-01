/** Références de cellules Excel (lignes et colonnes numérotées à partir de 1). */
export function colName(col: number): string {
  let s = "";
  for (let n = col; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

export const cellRef = (row: number, col: number) => `${colName(col)}${row}`;

/** 'Feuille'!$A$2:$A$9 */
export function rangeRef(sheet: string, fromRow: number, col: number, toRow: number, toCol = col): string {
  return `'${sheet.replace(/'/g, "''")}'!$${colName(col)}$${fromRow}:$${colName(toCol)}$${toRow}`;
}

export const escapeXml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
