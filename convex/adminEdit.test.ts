// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

// L'utilisateur connecté est choisi par le test (getAuthUserId passe par un composant absent de convex-test).
const who = vi.hoisted(() => ({ user: null as null | Record<string, unknown> }));
vi.mock("./lib/auth", () => ({
  currentUser: async () => who.user,
  requireUser: async () => who.user,
  requireAdmin: async () => who.user,
  requireChef: async () => who.user,
}));

const modules = import.meta.glob("./**/*.ts");

describe("correction d'une journée validée", () => {
  test("le chef ne peut plus rien modifier ; l'admin corrige, la correction est tracée", async () => {
    const t = convexTest(schema, modules);
    const ids = await t.run(async (ctx) => {
      const lineId = await ctx.db.insert("lines", { site: "2", name: "Emb", active: true });
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", lineId, active: true });
      const admin = await ctx.db.insert("users", { role: "admin", matricule: "a1", fullName: "Admin", active: true });
      const op = await ctx.db.insert("operators", { matricule: "101", fullName: "Op 1", lineId, active: true });
      const dayId = await ctx.db.insert("productionDays", {
        date: "2026-11-27", lineId, chefId: chef, status: "validated", adminSignedBy: admin, adminSignedAt: 1, exportedAt: 2,
      });
      await ctx.db.insert("attendance", { dayId, operatorId: op, status: "present" });
      return { chef, admin, op, dayId };
    });
    const users = await t.run(async (ctx) => ({ chef: await ctx.db.get(ids.chef), admin: await ctx.db.get(ids.admin) }));
    const asChef = () => {
      who.user = users.chef;
      return t;
    };
    const asAdmin = () => {
      who.user = users.admin;
      return t;
    };
    const args = { dayId: ids.dayId, operatorId: ids.op, status: "absent" as const, motif: "malade" };

    expect((await asChef().query(api.days.get, { dayId: ids.dayId })).canEdit).toBe(false);
    await expect(asChef().mutation(api.days.setAttendance, args)).rejects.toThrow(/validée/);

    expect((await asAdmin().query(api.days.get, { dayId: ids.dayId })).canEdit).toBe(true);
    await asAdmin().mutation(api.days.setAttendance, args);
    const after = await asAdmin().query(api.days.get, { dayId: ids.dayId });
    expect(after.day.status).toBe("validated");
    expect(after.attendance[0]).toMatchObject({ status: "absent", motif: "malade" });
    expect(after.day.editedAfterValidationBy).toBe(ids.admin);
    expect(after.editorName).toBe("Admin");
    expect(after.day.exportedAt).toBeUndefined();
  });
});
