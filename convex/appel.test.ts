// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";
import type { Doc } from "./_generated/dataModel";
import { CHECKLIST_ITEMS } from "../src/features/production/types";

vi.mock("./lib/auth", () => ({ requireAdmin: async () => ({}), requireChef: async () => ({ _id: undefined }), requireUser: async () => ({}), currentUser: async () => null }));

const modules = import.meta.glob("./**/*.ts");

describe("opérants de l'appel", () => {
  test("tous les opérants actifs affichés ; à pointer : ligne + sans ligne non pointé ailleurs", async () => {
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
    const get = (dayId: typeof ids.dayA) => t.query(api.days.get, { dayId });
    const names = async (dayId: typeof ids.dayA) => (await get(dayId)).operators.map((o) => o.fullName);
    const required = async (dayId: typeof ids.dayA) => {
      const d = await get(dayId);
      return d.operators.filter((o) => d.requiredIds.includes(o._id)).map((o) => o.fullName);
    };

    expect(await names(ids.dayA)).toEqual(["Sans ligne", "Sur A", "Sur B"]);
    expect(await names(ids.dayB)).toEqual(["Sans ligne", "Sur A", "Sur B"]);
    expect(await required(ids.dayA)).toEqual(["Sans ligne", "Sur A"]);
    expect(await required(ids.dayB)).toEqual(["Sans ligne", "Sur B"]);

    // « Reste présent » sur A pointe l'opérant sans ligne : il reste affiché sur B, mais n'est plus à pointer.
    await t.mutation(api.days.markAllPresent, { dayId: ids.dayA });
    expect(await names(ids.dayB)).toEqual(["Sans ligne", "Sur A", "Sur B"]);
    expect(await required(ids.dayB)).toEqual(["Sur B"]);
    expect((await get(ids.dayA)).toPoint).toBe(0);
    expect((await get(ids.dayB)).elsewhere.map((e) => e.lineName)).toEqual(["A", "A"]);
  });
  test("affecter un opérant d'une autre ligne le pointe présent sur cette journée", async () => {
    const t = convexTest(schema, modules);
    const ids = await t.run(async (ctx) => {
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", active: true });
      const lineA = await ctx.db.insert("lines", { site: "2", name: "A", active: true });
      const lineB = await ctx.db.insert("lines", { site: "2", name: "B", active: true });
      const fromB = await ctx.db.insert("operators", { matricule: "2", fullName: "Sur B", lineId: lineB, active: true });
      const absent = await ctx.db.insert("operators", { matricule: "5", fullName: "Absent", lineId: lineA, active: true });
      const article = await ctx.db.insert("articles", { name: "Thon 160 g", active: true });
      const dayA = await ctx.db.insert("productionDays", { date: "2026-11-27", lineId: lineA, chefId: chef, status: "draft" });
      await ctx.db.insert("attendance", { dayId: dayA, operatorId: absent, status: "absent" });
      const checklist = Object.fromEntries(CHECKLIST_ITEMS.map(([k]) => [k, false])) as Doc<"articleRuns">["checklist"];
      const runId = await ctx.db.insert("articleRuns", { dayId: dayA, articleId: article, lot: "L1", startTime: "08:00", checklist });
      return { dayA, fromB, absent, runId };
    });
    await t.mutation(api.runs.setAssignment, { runId: ids.runId, operatorId: ids.fromB, task: "R" });
    const day = await t.query(api.days.get, { dayId: ids.dayA });
    expect(day.attendance.find((a) => a.operatorId === ids.fromB)?.status).toBe("present");
    expect(day.runs[0].assignments.map((a) => a.operatorId)).toEqual([ids.fromB]);
    await expect(t.mutation(api.runs.setAssignment, { runId: ids.runId, operatorId: ids.absent, task: "S" })).rejects.toThrow(/présents/);
  });
});
