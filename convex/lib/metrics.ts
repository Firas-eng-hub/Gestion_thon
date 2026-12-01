/**
 * Formules de l'atelier emballage (voir glossary.md).
 * SEULE source de vérité : importée par le backend Convex ET par le front.
 */

export type EntryLike = {
  hDebut: string;
  hFin: string;
  qCartons: number;
  nbBoites: number;
  dechetCF: number;
  dechetMC: number;
  dechetDS: number;
  dechetBE: number;
  dechetBQ: number;
};

export type Metrics = {
  totalCartons: number;
  totalBoites: number;
  qteCF: number;
  qteMC: number;
  qteDS: number;
  qteBE: number;
  qteBQ: number;
  /** Total déchets cartons (CF + MC), en quantité. */
  totalDC: number;
  /** Total déchets boîtes (DS + BE + BQ), en quantité. */
  totalDB: number;
  pctCF: number;
  pctMC: number;
  /** % déchet total carton = %CF + %MC */
  pctCarton: number;
  pctDS: number;
  pctBQ: number;
  pctBE: number;
  /** % déchet total boîte = %DS + %BQ + %BE */
  pctBoite: number;
  /** Temps de l'article en minutes (somme des durées des lignes). */
  minutes: number;
  /** Cadence en cartons/min. */
  cadenceCartons: number;
  /** Cadence en boîtes/min. */
  cadenceBoites: number;
};

/** "HH:MM" → minutes depuis minuit. Lève une erreur si le format est faux. */
export function parseTime(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) throw new Error(`Heure invalide : "${hhmm}" (format HH:MM)`);
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) throw new Error(`Heure invalide : "${hhmm}"`);
  return h * 60 + min;
}

export function isValidTime(hhmm: string): boolean {
  try {
    parseTime(hhmm);
    return true;
  } catch {
    return false;
  }
}

/** Durée H. fin − H. début en minutes. Si la fin est avant le début, on a passé minuit. */
export function durationMinutes(hDebut: string, hFin: string): number {
  const d = parseTime(hFin) - parseTime(hDebut);
  return d < 0 ? d + 24 * 60 : d;
}

/** % déchet = qté / (qté + total emballé) × 100. Renvoie 0 si tout est nul. */
export function pctDechet(qte: number, totalEmballe: number): number {
  const denom = qte + totalEmballe;
  return denom === 0 ? 0 : (qte / denom) * 100;
}

/** Cadence = quantité / temps (min). Renvoie 0 si le temps est nul. */
export function cadence(qte: number, minutes: number): number {
  return minutes === 0 ? 0 : qte / minutes;
}

const sum = <T>(xs: T[], f: (x: T) => number) => xs.reduce((acc, x) => acc + f(x), 0);

/**
 * Sommes brutes d'un ensemble de lignes FOR-PRD-012. Additionnables d'une journée à l'autre :
 * c'est ce que garde le résumé d'une journée purgée (table dailyStats).
 */
export type Totals = { entries: number; cartons: number; boites: number; cf: number; mc: number; ds: number; be: number; bq: number; minutes: number };

export const ZERO_TOTALS: Totals = { entries: 0, cartons: 0, boites: 0, cf: 0, mc: 0, ds: 0, be: 0, bq: 0, minutes: 0 };

export function sumEntries(entries: EntryLike[]): Totals {
  return {
    entries: entries.length,
    cartons: sum(entries, (e) => e.qCartons),
    boites: sum(entries, (e) => e.nbBoites),
    cf: sum(entries, (e) => e.dechetCF),
    mc: sum(entries, (e) => e.dechetMC),
    ds: sum(entries, (e) => e.dechetDS),
    be: sum(entries, (e) => e.dechetBE),
    bq: sum(entries, (e) => e.dechetBQ),
    minutes: sum(entries, (e) => durationMinutes(e.hDebut, e.hFin)),
  };
}

export function addTotals(a: Totals, b: Totals): Totals {
  const out = { ...a };
  for (const k of Object.keys(out) as (keyof Totals)[]) out[k] += b[k];
  return out;
}

/** Indicateurs pour un ensemble de lignes FOR-PRD-012 (un article, une journée, une période…). */
export function computeMetrics(entries: EntryLike[]): Metrics {
  return metricsFromTotals(sumEntries(entries));
}

/** Les mêmes indicateurs à partir des sommes (journées purgées comprises). */
export function metricsFromTotals(t: Totals): Metrics {
  const { cartons: totalCartons, boites: totalBoites, cf: qteCF, mc: qteMC, ds: qteDS, be: qteBE, bq: qteBQ, minutes } = t;

  const pctCF = pctDechet(qteCF, totalCartons);
  const pctMC = pctDechet(qteMC, totalCartons);
  const pctDS = pctDechet(qteDS, totalBoites);
  const pctBQ = pctDechet(qteBQ, totalBoites);
  const pctBE = pctDechet(qteBE, totalBoites);

  return {
    totalCartons,
    totalBoites,
    qteCF,
    qteMC,
    qteDS,
    qteBE,
    qteBQ,
    totalDC: qteCF + qteMC,
    totalDB: qteDS + qteBE + qteBQ,
    pctCF,
    pctMC,
    pctCarton: pctCF + pctMC,
    pctDS,
    pctBQ,
    pctBE,
    pctBoite: pctDS + pctBQ + pctBE,
    minutes,
    cadenceCartons: cadence(totalCartons, minutes),
    cadenceBoites: cadence(totalBoites, minutes),
  };
}
