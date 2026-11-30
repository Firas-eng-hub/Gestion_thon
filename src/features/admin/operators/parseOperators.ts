/**
 * Lecture d'une liste d'opérants collée depuis Excel (ou un fichier CSV / texte).
 * Accepte : colonnes séparées par tabulation (copier-coller Excel), « ; » ou « , »,
 * ou « matricule nom prénom » séparés par des espaces ; le matricule peut être dans
 * n'importe quelle colonne, le nom et le prénom dans deux colonnes ; ligne d'en-tête reconnue.
 */
export type ParsedOperator = { matricule: string; fullName: string };
export type RejectedLine = { line: number; text: string; reason: string };

/** En JavaScript, \s couvre aussi les espaces insécables d'Excel. */
const SPACES = /\s+/g;
const HEADER_MAT = /^(matricule|mat|code|n°? ?mat\w*)$/i;
const HEADER_NAME = /^(nom|pr[ée]nom|nom ?(et|&)? ?pr[ée]nom|name)s?$/i;

/** « 6 083 », « 6083.0 », « MAT 6083 » → « 6083 » ; sinon null. */
export function asMatricule(cell: string): string | null {
  const c = cell.replace(SPACES, "").replace(/^(matricule|mat)[:.°-]?/i, "").replace(/[.,]0+$/, "");
  return /^\d{1,10}$/.test(c) ? c : null;
}

const hasLetter = (s: string) => /\p{L}/u.test(s);
const clean = (s: string) => s.replace(SPACES, " ").trim();

function splitCells(line: string): string[] {
  if (line.includes("\t")) return line.split("\t");
  if (line.includes(";")) return line.split(";");
  if (line.includes(",")) return line.split(",");
  return line.trim().split(SPACES);
}

export function parseOperators(text: string): { rows: ParsedOperator[]; rejected: RejectedLine[]; duplicates: number } {
  const rejected: RejectedLine[] = [];
  const byMat = new Map<string, ParsedOperator>();
  let duplicates = 0;
  let matCol: number | null = null;
  let nameCols: number[] = [];

  text.split(/\r?\n/).forEach((raw, i) => {
    if (!raw.trim()) return;
    const cells = splitCells(raw).map(clean);

    // Ligne d'en-tête : repère les colonnes Matricule / Nom / Prénom.
    const mi = cells.findIndex((c) => HEADER_MAT.test(c));
    if (mi >= 0 && cells.every((c) => !asMatricule(c))) {
      matCol = mi;
      nameCols = cells.map((c, j) => (HEADER_NAME.test(c) ? j : -1)).filter((j) => j >= 0);
      return;
    }

    let matricule: string | null;
    let fullName: string;
    if (matCol !== null) {
      const mc: number = matCol;
      matricule = asMatricule(cells[mc] ?? "");
      const cols = nameCols.length ? nameCols : cells.map((_, j) => j).filter((j) => j !== mc);
      fullName = clean(cols.map((j) => cells[j] ?? "").filter(hasLetter).join(" "));
    } else {
      // Sans en-tête : le matricule est la cellule numérique la plus longue (pas un n° d'ordre).
      const nums = cells.map((c, j) => ({ j, m: asMatricule(c) })).filter((x): x is { j: number; m: string } => x.m !== null);
      matricule = nums.sort((a, b) => b.m.length - a.m.length || a.j - b.j)[0]?.m ?? null;
      fullName = clean(cells.filter((c) => hasLetter(c) && !asMatricule(c)).join(" "));
    }

    if (!matricule) return void rejected.push({ line: i + 1, text: raw.trim(), reason: "matricule introuvable (un nombre)" });
    if (!fullName) return void rejected.push({ line: i + 1, text: raw.trim(), reason: "nom manquant" });
    if (byMat.has(matricule)) duplicates++;
    byMat.set(matricule, { matricule, fullName });
  });

  return { rows: [...byMat.values()], rejected, duplicates };
}
