// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

// Le contrôle de rôle n'est pas l'objet de ce test : requireAdmin est neutralisé.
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

describe("dashboard.overview", () => {
  test("renvoie les séries des graphiques", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      const lineId = await ctx.db.insert("lines", { site: "2", name: "Emb", active: true });
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", lineId, active: true });
      const articleId = await ctx.db.insert("articles", { name: "Thon 160g", active: true });
      const op1 = await ctx.db.insert("operators", { matricule: "T1", fullName: "Op 1", lineId, active: true });
      const op2 = await ctx.db.insert("operators", { matricule: "T2", fullName: "Op 2", lineId, active: true });
      const d1 = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId, chefId: chef, status: "validated" });
      await ctx.db.insert("productionDays", { date: "2026-11-28", lineId, chefId: chef, status: "draft" });
      const run = await ctx.db.insert("articleRuns", { dayId: d1, articleId, lot: "L1", startTime: "07:00", checklist });
      await ctx.db.insert("runAssignments", { dayId: d1, runId: run, operatorId: op1, task: "R" });
      await ctx.db.insert("runAssignments", { dayId: d1, runId: run, operatorId: op2, task: "P" });
      await ctx.db.insert("attendance", { dayId: d1, operatorId: op1, status: "present" });
      await ctx.db.insert("attendance", { dayId: d1, operatorId: op2, status: "absent" });
      const base = { dayId: d1, runId: run, nChariot: "1", nbBoites: 100, dechetCF: 1, dechetMC: 0, dechetDS: 2, dechetBE: 0, dechetBQ: 0 };
      await ctx.db.insert("cartonEntries", { ...base, hDebut: "07:10", hFin: "07:40", qCartons: 10 });
      await ctx.db.insert("cartonEntries", { ...base, hDebut: "09:05", hFin: "09:30", qCartons: 4 });
    });

    const res = await t.query(api.dashboard.overview, { from: "2026-11-20", to: "2026-11-28" });
    expect(res.statuses).toEqual({ draft: 1, submitted: 0, validated: 1 });
    expect(res.attendanceTotals).toMatchObject({ present: 1, absent: 1, conge: 0, autorisation: 0 });
    expect(res.tasks).toEqual({ R: 1, S: 0, P: 1 });
    expect(res.byHour).toEqual([
      { hour: 7, cartons: 10 },
      { hour: 8, cartons: 0 },
      { hour: 9, cartons: 4 },
    ]);
    expect(res.runsCount).toBe(1);
    expect(res.checklist).toHaveLength(7);
    expect(res.checklist.find((c) => c.key === "nettoyageLigne")?.pct).toBe(0);
    expect(res.checklist.find((c) => c.key === "suiviEffectifs")?.pct).toBe(100);
    expect(res.byDate.map((d) => d.totalCartons)).toEqual([14, 0]);
  });
});
