// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import { ATTENDANCE_STATUSES, defaultStatus, weekdayOf } from "./lib/attendance";

// Le contrôle de rôle n'est pas l'objet de ce test : les helpers sont neutralisés.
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

describe("codes de présence", () => {
  test("statut proposé : planning, puis congé hebdomadaire, sinon présent", () => {
    expect(weekdayOf("2026-11-27")).toBe(5); // vendredi
    expect(defaultStatus("2026-11-27", 5)).toBe("conge");
    expect(defaultStatus("2026-11-26", 5)).toBe("present");
    expect(defaultStatus("2026-11-27", 5, "recuperation")).toBe("recuperation");
    expect(defaultStatus("2026-11-27", undefined)).toBe("present");
    expect(ATTENDANCE_STATUSES).not.toContain("retard");
  });

  test("« Reste présent » pointe le congé hebdomadaire et le planning ; le calendrier de l'admin corrige l'appel", async () => {
    const t = convexTest(schema, modules);
    const ids = await t.run(async (ctx) => {
      const lineId = await ctx.db.insert("lines", { site: "2", name: "Emb", active: true });
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", lineId, active: true });
      const articleId = await ctx.db.insert("articles", { name: "Thon", active: true });
      const op1 = await ctx.db.insert("operators", { matricule: "101", fullName: "Op 1", lineId, dayOff: 5, active: true });
      const op2 = await ctx.db.insert("operators", { matricule: "102", fullName: "Op 2", lineId, site: "2", active: true });
      const op3 = await ctx.db.insert("operators", { matricule: "103", fullName: "Op 3", lineId, active: true });
      await ctx.db.insert("plannedAttendance", { operatorId: op3, date: "2026-11-27", status: "repos" });
      const dayId = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId, chefId: chef, status: "draft" });
      const runId = await ctx.db.insert("articleRuns", { dayId, articleId, lot: "L1", startTime: "07:00", checklist });
      return { op1, op2, op3, dayId, runId, lineId, chef };
    });

    await t.mutation(api.days.markAllPresent, { dayId: ids.dayId });
    const day = await t.query(api.days.get, { dayId: ids.dayId });
    const statusOf = (id: string) => day.attendance.find((a) => a.operatorId === id)?.status;
    expect(statusOf(ids.op1)).toBe("conge");
    expect(statusOf(ids.op2)).toBe("present");
    expect(statusOf(ids.op3)).toBe("repos");
    expect(day.planned).toHaveLength(1);

    // Un opérant en congé ne peut pas être affecté.
    await expect(t.mutation(api.runs.setAssignment, { runId: ids.runId, operatorId: ids.op1, task: "R" })).rejects.toThrow();
    await t.mutation(api.runs.setAssignment, { runId: ids.runId, operatorId: ids.op2, task: "R" });

    // L'admin met Op 2 en autorisation (il reste affecté), puis absent (l'affectation saute).
    await t.mutation(api.presence.setDay, { operatorId: ids.op2, date: "2026-11-27", status: "autorisation", motif: "10h-12h" });
    let after = await t.query(api.days.get, { dayId: ids.dayId });
    expect(after.attendance.find((a) => a.operatorId === ids.op2)).toMatchObject({ status: "autorisation", motif: "10h-12h" });
    expect(after.runs[0].assignments).toHaveLength(1);
    await t.mutation(api.presence.setDay, { operatorId: ids.op2, date: "2026-11-27", status: "absent" });
    after = await t.query(api.days.get, { dayId: ids.dayId });
    expect(after.runs[0].assignments).toHaveLength(0);

    // Planning d'un jour sans journée, puis calendrier du mois.
    await t.mutation(api.presence.setDay, { operatorId: ids.op2, date: "2026-11-30", status: "conge" });
    const cal = await t.query(api.presence.calendar, { operatorId: ids.op2, month: "2026-11" });
    expect(cal).toEqual([
      expect.objectContaining({ date: "2026-11-27", status: "absent", source: "appel", validated: false }),
      expect.objectContaining({ date: "2026-11-30", status: "conge", source: "planning" }),
    ]);

    // Effacer retire le planning.
    await t.mutation(api.presence.setDay, { operatorId: ids.op2, date: "2026-11-30", status: null });
    expect(await t.query(api.presence.calendar, { operatorId: ids.op2, month: "2026-11" })).toHaveLength(1);

    // Journée validée : l'admin corrige encore, la correction est tracée et la journée redevient à exporter.
    await t.run((ctx) => ctx.db.patch(ids.dayId, { status: "validated", exportedAt: 1 }));
    await t.mutation(api.presence.setDay, { operatorId: ids.op2, date: "2026-11-27", status: "present" });
    const fixed = await t.query(api.days.get, { dayId: ids.dayId });
    expect(fixed.attendance.find((a) => a.operatorId === ids.op2)).toMatchObject({ status: "present" });
    expect(fixed.day.editedAfterValidationAt).toBeTypeOf("number");
    expect(fixed.day.exportedAt).toBeUndefined();
  });
});
