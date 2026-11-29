import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/auth";
import { computeMetrics, durationMinutes } from "./lib/metrics";
import { ATTENDANCE_INFO, WEEKDAYS } from "./lib/attendance";

const STATUS_FR = { draft: "Brouillon", submitted: "Transmise", validated: "Validée" } as const;
const TASK_FR = { R: "Remplissage", S: "Scotcheuse", P: "Palettisation" } as const;
const round = (n: number, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const fmtTs = (ms?: number) => (ms ? new Date(ms + 3600_000).toISOString().slice(0, 16).replace("T", " ") : "");

/** Toutes les données d'une période, à plat, une liste de lignes par feuille Excel. */
export const data = query({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, { from, to }) => {
    await requireAdmin(ctx);
    const days = (
      await ctx.db
        .query("productionDays")
        .withIndex("by_date", (q) => q.gte("date", from).lte("date", to))
        .collect()
    ).sort((a, b) => a.date.localeCompare(b.date));

    const cache = new Map<string, unknown>();
    const get = async <T extends "lines" | "users" | "operators" | "articles">(id: Id<T>): Promise<Doc<T> | null> => {
      if (!cache.has(id)) cache.set(id, await ctx.db.get(id));
      return cache.get(id) as Doc<T> | null;
    };

    const journees = [];
    const appel = [];
    const articles = [];
    const effectifs = [];
    const miseEnCarton = [];
    const datage = [];
    const indicateurs = [];

    for (const d of days) {
      const line = await get(d.lineId);
      const chef = await get(d.chefId);
      const admin = d.adminSignedBy ? await get(d.adminSignedBy) : null;
      const base = { Date: d.date, Ligne: line ? `${line.site} / ${line.name}` : "" };
      journees.push({
        ...base,
        Statut: STATUS_FR[d.status],
        "Chef de ligne": chef?.fullName ?? "",
        "Visa chef": fmtTs(d.chefSignedAt),
        "Visa admin": admin?.fullName ?? "",
        "Date visa admin": fmtTs(d.adminSignedAt),
        "Corrigée après visa": fmtTs(d.editedAfterValidationAt),
        Observations: d.observations ?? "",
      });

      const [att, runs, asg, entries, ctrls] = await Promise.all([
        ctx.db.query("attendance").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ctx.db.query("articleRuns").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ctx.db.query("runAssignments").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ctx.db.query("cartonEntries").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
        ctx.db.query("printControls").withIndex("by_day", (q) => q.eq("dayId", d._id)).collect(),
      ]);

      for (const a of att) {
        const op = await get(a.operatorId);
        appel.push({
          ...base,
          Matricule: op?.matricule ?? "",
          "Nom prénom": op?.fullName ?? "",
          Site: op?.site ?? "",
          "Jour de congé": op?.dayOff !== undefined ? WEEKDAYS[op.dayOff] : "",
          Statut: ATTENDANCE_INFO[a.status].code,
          "Statut (libellé)": ATTENDANCE_INFO[a.status].label,
          Motif: a.motif ?? "",
        });
      }

      const runName = new Map<Id<"articleRuns">, { article: string; lot: string }>();
      for (const r of runs.sort((a, b) => a.startTime.localeCompare(b.startTime))) {
        const art = await get(r.articleId);
        runName.set(r._id, { article: art?.name ?? "", lot: r.lot });
        const c = r.checklist;
        const ok = (b: boolean) => (b ? "OK" : "");
        articles.push({
          ...base,
          Article: art?.name ?? "",
          Lot: r.lot,
          T: r.startTime,
          "1) Élimination ancien article": ok(c.eliminationAncienArticle),
          "2) Carton semi complet à sa place": ok(c.cartonSemiComplet),
          "3) Nettoyage de ligne": ok(c.nettoyageLigne),
          "4) Préparation nouvel article": ok(c.preparationNouvelArticle),
          "5) Vérification datage": ok(c.verificationDatage),
          "6) Contrôle 5 premières boîtes / cartons": ok(c.controle5Premiers),
          "7) Remplissage suivi effectifs": ok(c.suiviEffectifs),
        });
        const runEntries = entries.filter((e) => e.runId === r._id);
        const m = computeMetrics(runEntries);
        indicateurs.push({
          ...base,
          Article: art?.name ?? "",
          Lot: r.lot,
          "Total cartons": m.totalCartons,
          "Total boîtes": m.totalBoites,
          "Total DC": m.totalDC,
          "Total DB": m.totalDB,
          "% CF": round(m.pctCF),
          "% MC": round(m.pctMC),
          "% déchet carton": round(m.pctCarton),
          "% DS": round(m.pctDS),
          "% BQ": round(m.pctBQ),
          "% BE": round(m.pctBE),
          "% déchet boîte": round(m.pctBoite),
          "Temps (min)": m.minutes,
          "Cadence (cartons/min)": round(m.cadenceCartons),
          "Cadence (boîtes/min)": round(m.cadenceBoites),
        });
      }

      for (const a of asg) {
        const op = await get(a.operatorId);
        const rn = runName.get(a.runId);
        effectifs.push({ ...base, Article: rn?.article ?? "", Lot: rn?.lot ?? "", Matricule: op?.matricule ?? "", "Nom prénom": op?.fullName ?? "", Poste: TASK_FR[a.task] });
      }

      for (const e of entries.sort((a, b) => a.hDebut.localeCompare(b.hDebut))) {
        const rn = runName.get(e.runId);
        miseEnCarton.push({
          ...base,
          Article: rn?.article ?? "",
          "N° chariot": e.nChariot,
          "Qté visuel": e.qteVisuel ?? "",
          "H. début": e.hDebut,
          "H. fin": e.hFin,
          "Durée (min)": durationMinutes(e.hDebut, e.hFin),
          "Date production": e.dateProduction ?? "",
          "N° lot": e.nLot ?? "",
          "N° palette": e.numPalette ?? "",
          "Q. cartons": e.qCartons,
          "Nbre boîtes": e.nbBoites,
          "Déchets CF": e.dechetCF,
          "Déchets MC": e.dechetMC,
          "Déchets DS": e.dechetDS,
          "Déchets BE": e.dechetBE,
          "Déchets BQ": e.dechetBQ,
          "Déchet conservé": e.dechetConserve ?? "",
        });
      }

      for (const c of ctrls.sort((a, b) => a.time.localeCompare(b.time))) {
        const rn = runName.get(c.runId);
        datage.push({
          ...base,
          Article: rn?.article ?? "",
          T: c.time,
          Support: c.support === "boite" ? "Boîte" : "Carton",
          "Agrément sanitaire": c.agrement,
          "Date prod": c.dateProd,
          "Date EXP": c.dateExp,
          Lot: c.lot,
        });
      }
    }

    // Convex n'accepte que des clés ASCII : chaque feuille est renvoyée en en-têtes + lignes.
    const toSheet = (name: string, list: Record<string, string | number>[]) => {
      const headers = list.length ? Object.keys(list[0]) : [];
      return { name, headers, rows: list.map((r) => headers.map((h) => r[h])) };
    };
    return {
      dayIds: days.map((d) => d._id),
      sheets: [
        toSheet("Journées", journees),
        toSheet("Appel", appel),
        toSheet("FOR-012 Mise en carton", miseEnCarton),
        toSheet("FOR-013 Datage", datage),
        toSheet("FOR-023 Checklist", articles),
        toSheet("FOR-024 Effectifs", effectifs),
        toSheet("Indicateurs", indicateurs),
      ],
    };
  },
});

export const markExported = mutation({
  args: { dayIds: v.array(v.id("productionDays")) },
  handler: async (ctx, { dayIds }) => {
    await requireAdmin(ctx);
    const now = Date.now();
    for (const id of dayIds) {
      if (await ctx.db.get(id)) await ctx.db.patch(id, { exportedAt: now });
    }
  },
});
