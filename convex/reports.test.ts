// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, test, vi } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";
import { datesBetween, previousMonth, previousWeek } from "./lib/dates";
import { operatorStats, totals, type PresenceReport } from "./lib/reportStats";
import { reportWorkbook } from "./reports/excel";
import { reportHtml } from "./reports/html";

vi.mock("./lib/auth", () => ({ requireAdmin: async () => ({}), requireChef: async () => ({}), requireUser: async () => ({}), currentUser: async () => null }));
const modules = import.meta.glob("./**/*.ts");

describe("rapports de présence", () => {
  test("périodes : semaine précédente (lundi → dimanche) et mois précédent", () => {
    expect(previousWeek("2026-11-30")).toEqual({ from: "2026-11-23", to: "2026-11-29" }); // lundi
    expect(previousWeek("2026-11-28")).toEqual({ from: "2026-11-16", to: "2026-11-22" }); // samedi
    expect(previousMonth("2026-12-01")).toEqual({ from: "2026-11-01", to: "2026-11-30" });
    expect(previousMonth("2026-03-01")).toEqual({ from: "2026-02-01", to: "2026-02-28" });
    expect(datesBetween("2026-11-29", "2026-12-01")).toEqual(["2026-11-29", "2026-11-30", "2026-12-01"]);
  });

  test("données : l'appel prime sur le planning, tous les opérants actifs sont listés", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      const lineId = await ctx.db.insert("lines", { site: "1", name: "Emb", active: true });
      const chef = await ctx.db.insert("users", { role: "chef", matricule: "c1", fullName: "Chef", lineId, active: true });
      const a = await ctx.db.insert("operators", { matricule: "201", fullName: "Amel", lineId, site: "1", active: true });
      await ctx.db.insert("operators", { matricule: "202", fullName: "Badr", lineId, active: true });
      const d = await ctx.db.insert("productionDays", { date: "2026-11-17", lineId, chefId: chef, status: "validated" });
      await ctx.db.insert("attendance", { dayId: d, operatorId: a, status: "absent" });
      await ctx.db.insert("plannedAttendance", { operatorId: a, date: "2026-11-17", status: "conge" });
      await ctx.db.insert("plannedAttendance", { operatorId: a, date: "2026-11-18", status: "repos" });
    });
    const data = await t.query(internal.reports.data.presence, { from: "2026-11-16", to: "2026-11-22" });
    expect(data.dates).toHaveLength(7);
    expect(data.operators.map((o) => o.fullName)).toEqual(["Amel", "Badr"]);
    expect(data.operators[0].cells.slice(0, 3)).toEqual([null, "absent", "repos"]);
    expect(data.operators[0].line).toBe("1 / Emb");
  });

  test("statistiques, e-mail HTML et classeur Excel", async () => {
    const report: PresenceReport = {
      kind: "weekly",
      from: "2026-11-16",
      to: "2026-11-18",
      dates: ["2026-11-16", "2026-11-17", "2026-11-18"],
      operators: [
        { matricule: "201", fullName: "Amel <b>", site: "1", line: "1 / Emb", cells: ["present", "absent", "autorisation"] },
        { matricule: "202", fullName: "Badr", site: "", line: "", cells: ["conge", null, "present"] },
      ],
    };
    const s = operatorStats(report.operators[0]);
    expect(s.counts).toMatchObject({ present: 1, absent: 1, autorisation: 1 });
    expect(Math.round(s.rate)).toBe(67);
    expect(totals(report).counts.present).toBe(2);

    const html = reportHtml(report);
    expect(html).toContain("Rapport hebdomadaire de présence");
    expect(html).toContain("Amel &lt;b&gt;"); // noms échappés
    expect(html).not.toContain("<script");

    const b64 = await reportWorkbook(report);
    expect(b64.startsWith("UEsDB")).toBe(true); // archive zip (xlsx)
  });

  test("100 opérants sur un mois : l'e-mail reste sous 100 Ko (Gmail coupe à 102 Ko)", () => {
    const dates = datesBetween("2026-10-01", "2026-10-31");
    const codes = ["present", "absent", "conge", "repos", "autorisation", "recuperation"] as const;
    const report: PresenceReport = {
      kind: "monthly",
      from: dates[0],
      to: dates[dates.length - 1],
      dates,
      operators: Array.from({ length: 100 }, (_, i) => ({
        matricule: String(6000 + i),
        fullName: `Opérant au nom assez long numéro ${i}`,
        site: "1",
        line: "1 / Emb",
        cells: dates.map((_, j) => codes[(i + j) % codes.length]),
      })),
    };
    const html = reportHtml(report);
    expect(new TextEncoder().encode(html).length).toBeLessThan(100 * 1024);
    expect(html).toContain("et 90 autre(s)"); // « À surveiller » limité à 10
  });
});
