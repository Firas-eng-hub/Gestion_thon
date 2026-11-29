// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

vi.mock("./lib/auth", () => ({ requireAdmin: async () => ({}), requireChef: async () => ({ _id: undefined }), requireUser: async () => ({}), currentUser: async () => null }));

const modules = import.meta.glob("./**/*.ts");

describe("opérants de l'appel", () => {
  test("ligne + sans ligne ; un opérant sans ligne pointé ailleurs disparaît des autres lignes", async () => {
    const t = convexTest(schema, modules);
    const ids = await t.run(async (ctx) => {
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", active: true });
      const lineA = await ctx.db.insert("lines", { site: "2", name: "A", active: true });
      const lineB = await ctx.db.insert("lines", { site: "2", name: "B", active: true });
      await ctx.db.insert("operators", { matricule: "1", fullName: "Sur A", lineId: lineA, active: true });
      await ctx.db.insert("operators", { matricule: "2", fullName: "Sur B", lineId: lineB, active: true });
      const free = await ctx.db.insert("operators", { matricule: "3", fullName: "Sans ligne", active: true });
      await ctx.db.insert("operators", { matricule: "4", fullName: "Inactif", active: false });
      const dayA = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId: lineA, chefId: chef, status: "draft" });
      const dayB = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId: lineB, chefId: chef, status: "draft" });
      return { dayA, dayB, free };
    });
    const names = async (dayId: typeof ids.dayA) => (await t.query(api.days.get, { dayId })).operators.map((o) => o.fullName);

    expect(await names(ids.dayA)).toEqual(["Sans ligne", "Sur A"]);
    expect(await names(ids.dayB)).toEqual(["Sans ligne", "Sur B"]);

    // « Reste présent » sur A pointe aussi l'opérant sans ligne : il n'est plus proposé sur B.
    await t.mutation(api.days.markAllPresent, { dayId: ids.dayA });
    expect(await names(ids.dayA)).toEqual(["Sans ligne", "Sur A"]);
    expect(await names(ids.dayB)).toEqual(["Sur B"]);
  });
});
