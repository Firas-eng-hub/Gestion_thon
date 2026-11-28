// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

vi.mock("./lib/auth", () => ({ requireAdmin: async () => ({}), requireChef: async () => ({}), requireUser: async () => ({}), currentUser: async () => null }));

const modules = import.meta.glob("./**/*.ts");
const checklist = {
  eliminationAncienArticle: true,
  cartonSemiComplet: true,
  nettoyageLigne: true,
  preparationNouvelArticle: true,
  verificationDatage: true,
  controle5Premiers: true,
  suiviEffectifs: true,
};

describe("articles et affectations", () => {
  test("un opérant n'est que sur un article en cours ; libre une fois l'article terminé", async () => {
    const t = convexTest(schema, modules);
    const ids = await t.run(async (ctx) => {
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", active: true });
      const lineA = await ctx.db.insert("lines", { site: "2", name: "Ligne A", active: true });
      const lineB = await ctx.db.insert("lines", { site: "2", name: "Ligne B", active: true });
      const articleId = await ctx.db.insert("articles", { name: "Thon", active: true });
      const op = await ctx.db.insert("operators", { matricule: "101", fullName: "Op 1", lineId: lineA, active: true });
      const dayA = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId: lineA, chefId: chef, status: "draft" });
      const dayB = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId: lineB, chefId: chef, status: "draft" });
      for (const dayId of [dayA, dayB]) await ctx.db.insert("attendance", { dayId, operatorId: op, status: "present" });
      return { articleId, op, dayA, dayB };
    });
    const base = { articleId: ids.articleId, lot: "L1", checklist };

    // Création avec affectation directe.
    const run1 = await t.mutation(api.runs.saveRun, { ...base, dayId: ids.dayA, startTime: "07:00", assignments: [{ operatorId: ids.op, task: "R" }] });
    let day = await t.query(api.days.get, { dayId: ids.dayA });
    expect(day.runs[0].assignments).toMatchObject([{ operatorId: ids.op, task: "R" }]);
    expect(day.busy).toHaveLength(1);

    // Ailleurs (ligne B) : refusé tant que l'article de la ligne A tourne.
    const runB = await t.mutation(api.runs.saveRun, { ...base, dayId: ids.dayB, startTime: "08:00" });
    await expect(t.mutation(api.runs.setAssignment, { runId: runB, operatorId: ids.op, task: "S" })).rejects.toThrow(/déjà sur Thon/);

    // Plusieurs articles en cours sur la même ligne : le 2e ne peut pas reprendre l'opérant du 1er.
    await expect(
      t.mutation(api.runs.saveRun, { ...base, dayId: ids.dayA, startTime: "09:00", assignments: [{ operatorId: ids.op, task: "P" }] }),
    ).rejects.toThrow(/déjà sur Thon/);
    await t.mutation(api.runs.saveRun, { ...base, dayId: ids.dayA, startTime: "09:00" });
    day = await t.query(api.days.get, { dayId: ids.dayA });
    expect(day.runs.filter((r) => !r.endTime)).toHaveLength(2);

    // Bouton Terminer : l'opérant devient libre pour la ligne B.
    await t.mutation(api.runs.endRun, { runId: run1, endTime: "10:00" });
    await t.mutation(api.runs.setAssignment, { runId: runB, operatorId: ids.op, task: "S" });
    expect((await t.query(api.days.get, { dayId: ids.dayB })).runs[0].assignments).toHaveLength(1);

    // Journée transmise : le chef la reprend (brouillon) pour ajouter un article, puis la signe à nouveau.
    await t.run((ctx) => ctx.db.patch(ids.dayA, { status: "submitted", chefSignedAt: 1 }));
    await t.mutation(api.days.recall, { dayId: ids.dayA });
    const reopened = (await t.query(api.days.get, { dayId: ids.dayA })).day;
    expect(reopened.status).toBe("draft");
    expect(reopened.chefSignedAt).toBeUndefined();
    await expect(t.mutation(api.days.recall, { dayId: ids.dayA })).rejects.toThrow(/transmise/);
  });
});
