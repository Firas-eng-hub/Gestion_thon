import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export const vRole = v.union(v.literal("admin"), v.literal("chef"));
export const vDayStatus = v.union(v.literal("draft"), v.literal("submitted"), v.literal("validated"));
/** Les codes de présence : voir convex/lib/attendance.ts (libellés et codes courts). */
export const vAttendance = v.union(
  v.literal("present"),
  v.literal("absent"),
  v.literal("conge"),
  v.literal("repos"),
  v.literal("autorisation"),
  v.literal("recuperation"),
);
export const vTask = v.union(v.literal("R"), v.literal("S"), v.literal("P"));
export const vSupport = v.union(v.literal("boite"), v.literal("carton"));

/** Les 7 points de la checklist FOR-PRD-023. */
export const vChecklist = v.object({
  eliminationAncienArticle: v.boolean(),
  cartonSemiComplet: v.boolean(),
  nettoyageLigne: v.boolean(),
  preparationNouvelArticle: v.boolean(),
  verificationDatage: v.boolean(),
  controle5Premiers: v.boolean(),
  suiviEffectifs: v.boolean(),
});

/** Sommes d'indicateurs (voir Totals dans lib/metrics.ts). */
export const vTotals = v.object({
  entries: v.number(),
  cartons: v.number(),
  boites: v.number(),
  cf: v.number(),
  mc: v.number(),
  ds: v.number(),
  be: v.number(),
  bq: v.number(),
  minutes: v.number(),
});
const vCount = v.number();

/** Résumé d'une journée (une ligne, une date) : ce qu'il faut au tableau de bord, sans le détail. */
export const vDaySummary = v.object({
  date: v.string(),
  lineId: v.id("lines"),
  status: vDayStatus,
  totals: vTotals,
  byArticle: v.array(v.object({ articleId: v.id("articles"), totals: vTotals })),
  byHour: v.array(v.object({ hour: v.number(), cartons: v.number() })),
  attendance: v.object({ present: vCount, absent: vCount, conge: vCount, repos: vCount, autorisation: vCount, recuperation: vCount }),
  absences: v.array(v.object({ operatorId: v.id("operators"), absences: vCount, autorisations: vCount })),
  tasks: v.object({ R: vCount, S: vCount, P: vCount }),
  runsCount: vCount,
  /** Nombre d'articles dont le point de la checklist est coché, par clé de vChecklist. */
  checklist: v.record(v.string(), vCount),
});

export default defineSchema({
  /** Comptes (admin, chef). Les opérants n'ont PAS de compte. */
  users: defineTable({
    role: vRole,
    matricule: v.string(),
    fullName: v.string(),
    lineId: v.optional(v.id("lines")),
    active: v.boolean(),
  })
    .index("by_matricule", ["matricule"])
    .index("by_role", ["role"]),

  lines: defineTable({
    site: v.string(),
    name: v.string(),
    active: v.boolean(),
  }),

  articles: defineTable({
    name: v.string(),
    active: v.boolean(),
  }).index("by_name", ["name"]),

  operators: defineTable({
    matricule: v.string(),
    fullName: v.string(),
    /** Site 1 ou 2. */
    site: v.optional(v.string()),
    /** Congé hebdomadaire : 0 = dimanche … 6 = samedi. Pointé « C » par « Reste présent ». */
    dayOff: v.optional(v.number()),
    lineId: v.optional(v.id("lines")),
    active: v.boolean(),
  })
    .index("by_matricule", ["matricule"])
    .index("by_line", ["lineId"]),

  /** Planning saisi par l'admin dans le calendrier de l'opérant (congé prévu, repos…), repris par l'appel. */
  plannedAttendance: defineTable({
    operatorId: v.id("operators"),
    date: v.string(),
    status: vAttendance,
    motif: v.optional(v.string()),
  })
    .index("by_operator_date", ["operatorId", "date"])
    .index("by_date", ["date"]),

  /** Une journée de production par ligne et par date (YYYY-MM-DD). */
  productionDays: defineTable({
    date: v.string(),
    lineId: v.id("lines"),
    chefId: v.id("users"),
    observations: v.optional(v.string()),
    status: vDayStatus,
    chefSignedAt: v.optional(v.number()),
    adminSignedBy: v.optional(v.id("users")),
    adminSignedAt: v.optional(v.number()),
    adminComment: v.optional(v.string()),
    exportedAt: v.optional(v.number()),
    /** Le chef a terminé l'appel : ensuite, une présence se corrige opérant par opérant (fenêtre + confirmation). */
    appelDoneAt: v.optional(v.number()),
    /** Dernière correction de l'admin après la validation (trace). */
    editedAfterValidationAt: v.optional(v.number()),
    editedAfterValidationBy: v.optional(v.id("users")),
  })
    .index("by_line_date", ["lineId", "date"])
    .index("by_date", ["date"])
    .index("by_status", ["status"]),

  /** L'appel. */
  attendance: defineTable({
    dayId: v.id("productionDays"),
    operatorId: v.id("operators"),
    status: vAttendance,
    motif: v.optional(v.string()),
  })
    .index("by_day", ["dayId"])
    .index("by_day_operator", ["dayId", "operatorId"])
    .index("by_operator", ["operatorId"]),

  /** Un article passé sur la ligne dans la journée (FOR-PRD-023). */
  articleRuns: defineTable({
    dayId: v.id("productionDays"),
    articleId: v.id("articles"),
    lot: v.string(),
    startTime: v.string(),
    /** Heure de fin (bouton « Terminer ») ; absente = article en cours. */
    endTime: v.optional(v.string()),
    checklist: vChecklist,
  }).index("by_day", ["dayId"]),

  /** Affectation R/S/P (FOR-PRD-024). */
  runAssignments: defineTable({
    dayId: v.id("productionDays"),
    runId: v.id("articleRuns"),
    operatorId: v.id("operators"),
    task: vTask,
  })
    .index("by_run", ["runId"])
    .index("by_day", ["dayId"]),

  /** Une ligne par chariot (FOR-PRD-012). Heures au format HH:MM. */
  cartonEntries: defineTable({
    dayId: v.id("productionDays"),
    runId: v.id("articleRuns"),
    nChariot: v.string(),
    qteVisuel: v.optional(v.number()),
    hDebut: v.string(),
    hFin: v.string(),
    dateProduction: v.optional(v.string()),
    nLot: v.optional(v.string()),
    numPalette: v.optional(v.string()),
    qCartons: v.number(),
    nbBoites: v.number(),
    dechetCF: v.number(),
    dechetMC: v.number(),
    dechetDS: v.number(),
    dechetBE: v.number(),
    dechetBQ: v.number(),
    dechetConserve: v.optional(v.number()),
  })
    .index("by_run", ["runId"])
    .index("by_day", ["dayId"]),

  /** Contrôle impression et datage (FOR-PRD-013). */
  printControls: defineTable({
    dayId: v.id("productionDays"),
    runId: v.id("articleRuns"),
    time: v.string(),
    support: vSupport,
    agrement: v.string(),
    dateProd: v.string(),
    dateExp: v.string(),
    lot: v.string(),
  })
    .index("by_run", ["runId"])
    .index("by_day", ["dayId"]),

  /** Résumé conservé sans limite quand la purge supprime une journée (≈ 1 Ko par ligne et par jour). */
  dailyStats: defineTable(vDaySummary).index("by_date", ["date"]),
});
