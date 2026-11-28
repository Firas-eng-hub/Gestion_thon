import { describe, expect, it } from "vitest";
import { cadence, computeMetrics, durationMinutes, isValidTime, parseTime, pctDechet, type EntryLike } from "./metrics";

const entry = (p: Partial<EntryLike>): EntryLike => ({
  hDebut: "08:00",
  hFin: "08:10",
  qCartons: 0,
  nbBoites: 0,
  dechetCF: 0,
  dechetMC: 0,
  dechetDS: 0,
  dechetBE: 0,
  dechetBQ: 0,
  ...p,
});

describe("heures", () => {
  it("convertit HH:MM en minutes", () => {
    expect(parseTime("08:00")).toBe(480);
    expect(parseTime("9:41")).toBe(581);
  });
  it("refuse les heures invalides", () => {
    expect(isValidTime("24:00")).toBe(false);
    expect(isValidTime("8h00")).toBe(false);
    expect(isValidTime("12:60")).toBe(false);
  });
  it("calcule H. fin − H. début en minutes (1 h = 60 min)", () => {
    expect(durationMinutes("08:00", "08:18")).toBe(18);
    expect(durationMinutes("10:56", "11:11")).toBe(15);
    expect(durationMinutes("08:00", "10:30")).toBe(150);
  });
  it("gère le passage de minuit", () => {
    expect(durationMinutes("23:50", "00:10")).toBe(20);
  });
});

describe("% déchet = qté / (qté + total emballé) × 100", () => {
  it("exemple simple", () => {
    expect(pctDechet(10, 90)).toBeCloseTo(10);
    expect(pctDechet(1, 99)).toBeCloseTo(1);
  });
  it("vaut 0 quand tout est nul (pas de division par zéro)", () => {
    expect(pctDechet(0, 0)).toBe(0);
  });
});

describe("cadence = quantité / temps → par minute", () => {
  it("cartons/min", () => {
    expect(cadence(300, 60)).toBe(5);
  });
  it("vaut 0 si le temps est nul", () => {
    expect(cadence(100, 0)).toBe(0);
  });
});

describe("computeMetrics (synthèse FOR-PRD-012)", () => {
  // Deux chariots d'un même article.
  const entries = [
    entry({ hDebut: "08:00", hFin: "08:18", qCartons: 30, nbBoites: 3600, dechetCF: 1, dechetMC: 2, dechetDS: 7, dechetBE: 3, dechetBQ: 10 }),
    entry({ hDebut: "08:20", hFin: "08:52", qCartons: 30, nbBoites: 3600, dechetCF: 2, dechetMC: 0, dechetDS: 5, dechetBE: 0, dechetBQ: 2 }),
  ];
  const m = computeMetrics(entries);

  it("additionne les quantités", () => {
    expect(m.totalCartons).toBe(60);
    expect(m.totalBoites).toBe(7200);
    expect(m.totalDC).toBe(5); // CF 3 + MC 2
    expect(m.totalDB).toBe(27); // DS 12 + BE 3 + BQ 12
  });

  it("calcule les % déchets carton sur le total cartons", () => {
    expect(m.pctCF).toBeCloseTo((3 / 63) * 100);
    expect(m.pctMC).toBeCloseTo((2 / 62) * 100);
    expect(m.pctCarton).toBeCloseTo(m.pctCF + m.pctMC);
  });

  it("calcule les % déchets boîte sur le total boîtes", () => {
    expect(m.pctDS).toBeCloseTo((12 / 7212) * 100);
    expect(m.pctBQ).toBeCloseTo((12 / 7212) * 100);
    expect(m.pctBE).toBeCloseTo((3 / 7203) * 100);
    expect(m.pctBoite).toBeCloseTo(m.pctDS + m.pctBQ + m.pctBE);
  });

  it("temps = somme des durées (la pause entre chariots n'est pas comptée)", () => {
    expect(m.minutes).toBe(18 + 32);
  });

  it("cadence en cartons/min et boîtes/min", () => {
    expect(m.cadenceCartons).toBeCloseTo(60 / 50);
    expect(m.cadenceBoites).toBeCloseTo(7200 / 50);
  });

  it("liste vide → tout à zéro", () => {
    const z = computeMetrics([]);
    expect(z.totalCartons).toBe(0);
    expect(z.pctBoite).toBe(0);
    expect(z.cadenceCartons).toBe(0);
  });
});
