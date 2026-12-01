import { nowTime } from "../../../lib/format";
import type { EntryData, RunData } from "../types";

/** Formulaire d'un chariot (FOR-PRD-012) : champs texte en chaînes, quantités en nombres (vide = undefined). */
export type EntryForm = {
  nChariot: string;
  qteVisuel?: number;
  hDebut: string;
  hFin: string;
  dateProduction: string;
  nLot: string;
  numPalette: string;
  qCartons?: number;
  nbBoites?: number;
  dechetCF?: number;
  dechetMC?: number;
  dechetDS?: number;
  dechetBE?: number;
  dechetBQ?: number;
  dechetConserve?: number;
};

/** Numéro suivant : « 12 » → « 13 », « C-07 » → « C-08 » ; vide si le numéro ne finit pas par un nombre. */
export function nextChariot(n: string | undefined): string {
  const m = n?.trim().match(/^(.*?)(\d+)$/);
  if (!m) return "";
  const next = String(Number(m[2]) + 1).padStart(m[2].length, "0");
  return m[1] + next;
}

/** Chariot à corriger : reprend ses valeurs. */
export function formFromEntry(e: EntryData): EntryForm {
  return { ...e, dateProduction: e.dateProduction ?? "", nLot: e.nLot ?? "", numPalette: e.numPalette ?? "" };
}

/**
 * Nouveau chariot, prérempli d'après le précédent : numéro + 1, début = fin du précédent,
 * même date, lot et palette ; quantités vides, déchets à 0.
 */
type Prev = { nChariot: string; hFin: string; dateProduction?: string; nLot?: string; numPalette?: string };

export function newForm(prev: Prev | undefined, r: RunData, dayDate: string): EntryForm {
  return {
    nChariot: nextChariot(prev?.nChariot),
    hDebut: prev?.hFin ?? r.startTime,
    hFin: nowTime(),
    dateProduction: prev?.dateProduction || dayDate,
    nLot: prev?.nLot || r.lot,
    numPalette: prev?.numPalette ?? "",
    dechetCF: 0,
    dechetMC: 0,
    dechetDS: 0,
    dechetBE: 0,
    dechetBQ: 0,
  };
}
