// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { strFromU8, unzipSync } from "fflate";
import { api, internal } from "./_generated/api";
import schema from "./schema";
import { exportWorkbook } from "./lib/xlsx/build";

vi.mock("./lib/auth", () => ({ requireAdmin: async () => ({}), requireChef: async () => ({}), requireUser: async () => ({}), currentUser: async () => null }));
const modules = import.meta.glob("./**/*.ts");

const checklist = {
  eliminationAncienArticle: true,
  cartonSemiComplet: true,
  nettoyageLigne: false,
  preparationNouvelArticle: true,
  verificationDatage: true,
  controle5Premiers: false,
  suiviEffectifs: true,
};

/** Une journée ancienne (largement plus de 30 jours) avec appel, article, affectations, chariots, datage. */
async function seedOldDay(t: ReturnType<typeof convexTest>, exportedAt?: number) {
  return t.run(async (ctx) => {
    const lineId = await ctx.db.insert("lines", { site: "2", name: "Emb", active: true });
    const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", lineId, active: true });
    const articleId = await ctx.db.insert("articles", { name: "Thon 160g", active: true });
    const op1 = await ctx.db.insert("operators", { matricule: "T1", fullName: "Op 1", lineId, active: true });
    const op2 = await ctx.db.insert("operators", { matricule: "T2", fullName: "Op 2", lineId, active: true });
    const d = await ctx.db.insert("productionDays", { date: "2025-03-10", lineId, chefId: chef, status: "validated", exportedAt });
    const run = await ctx.db.insert("articleRuns", { dayId: d, articleId, lot: "L1", startTime: "07:00", checklist });
    await ctx.db.insert("runAssignments", { dayId: d, runId: run, operatorId: op1, task: "R" });
    await ctx.db.insert("attendance", { dayId: d, operatorId: op1, status: "present" });
    await ctx.db.insert("attendance", { dayId: d, operatorId: op2, status: "absent" });
    const base = { dayId: d, runId: run, nChariot: "1", nbBoites: 100, dechetCF: 1, dechetMC: 0, dechetDS: 2, dechetBE: 0, dechetBQ: 0 };
    await ctx.db.insert("cartonEntries", { ...base, hDebut: "07:10", hFin: "07:40", qCartons: 10 });
    await ctx.db.insert("cartonEntries", { ...base, hDebut: "09:05", hFin: "09:30", qCartons: 4 });
    await ctx.db.insert("printControls", { dayId: d, runId: run, time: "07:05", support: "boite", agrement: "A", dateProd: "10/03", dateExp: "10/03", lot: "L1" });
    return d;
  });
}

const period = { from: "2025-03-01", to: "2025-03-31" };

describe("historique et export de secours", () => {
  test("la purge garde un résumé : le tableau de bord donne les mêmes chiffres après", async () => {
    const t = convexTest(schema, modules);
    await seedOldDay(t, Date.now());
    const before = await t.query(api.dashboard.overview, period);
    expect(before.totals.totalCartons).toBe(14);

    expect(await t.mutation(internal.purge.run, {})).toBe(1);
    const left = await t.run(async (ctx) => ({
      days: (await ctx.db.query("productionDays").collect()).length,
      entries: (await ctx.db.query("cartonEntries").collect()).length,
      stats: (await ctx.db.query("dailyStats").collect()).length,
    }));
    expect(left).toEqual({ days: 0, entries: 0, stats: 1 });

    const after = await t.query(api.dashboard.overview, period);
    expect(after).toEqual(before);
  });

  test("une journée non exportée n'est pas purgée ; l'export de secours la prépare puis la marque", async () => {
    const t = convexTest(schema, modules);
    const d = await seedOldDay(t);
    expect(await t.mutation(internal.purge.run, {})).toBe(0);

    const p = await t.query(internal.backup.pending, { today: "2026-12-01" });
    expect(p?.dayIds).toEqual([d]);
    expect(p?.sheets.find((s) => s.name === "FOR-012 Mise en carton")?.rows).toHaveLength(2);
    // Classeur avec graphiques Excel natifs sur la feuille « Tableau de bord ».
    const files = unzipSync(await exportWorkbook(p!));
    expect(strFromU8(files["xl/workbook.xml"])).toContain('name="Tableau de bord"');
    expect(Object.keys(files).filter((f) => f.startsWith("xl/charts/")).length).toBeGreaterThanOrEqual(6);
    expect(strFromU8(files["xl/worksheets/sheet1.xml"])).toContain("<drawing r:id=");
    expect(strFromU8(files["[Content_Types].xml"])).toContain("drawingml.chart+xml");

    await t.mutation(internal.backup.markExported, { dayIds: p!.dayIds });
    expect(await t.query(internal.backup.pending, { today: "2026-12-01" })).toBeNull();
    expect(await t.mutation(internal.purge.run, {})).toBe(1);
  });

  test("rien à exporter avant 30 jours", async () => {
    const t = convexTest(schema, modules);
    await seedOldDay(t);
    expect(await t.query(internal.backup.pending, { today: "2025-04-05" })).toBeNull();
  });
});
