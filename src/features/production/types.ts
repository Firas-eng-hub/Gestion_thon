import type { FunctionReturnType } from "convex/server";
import type { api } from "../../../convex/_generated/api";

export type DayData = FunctionReturnType<typeof api.days.get>;
export type RunData = DayData["runs"][number];
export type EntryData = RunData["entries"][number];
export type ControlData = RunData["controls"][number];

export const STATUS_LABEL = { draft: "Brouillon", submitted: "Transmise", validated: "Validée" } as const;
export const STATUS_TONE = { draft: "amber", submitted: "blue", validated: "green" } as const;

export const CHECKLIST_ITEMS = [
  ["eliminationAncienArticle", "Élimination des objets de l'ancien article (déchets, cartons…)"],
  ["cartonSemiComplet", "Mettre le carton semi complet à sa place"],
  ["nettoyageLigne", "Simple nettoyage de ligne"],
  ["preparationNouvelArticle", "Préparation des objets pour le nouvel article (cartons…)"],
  ["verificationDatage", "Mise à jour et vérification du datage"],
  ["controle5Premiers", "Contrôle des 5 premières boîtes et des 5 premiers cartons"],
  ["suiviEffectifs", "Remplissage du suivi des effectifs"],
] as const;

export type ChecklistKey = (typeof CHECKLIST_ITEMS)[number][0];
export type Checklist = Record<ChecklistKey, boolean>;
export const EMPTY_CHECKLIST: Checklist = Object.fromEntries(CHECKLIST_ITEMS.map(([k]) => [k, false])) as Checklist;

export const TASKS = [
  { value: "R", label: "R", full: "Remplissage" },
  { value: "S", label: "S", full: "Scotcheuse" },
  { value: "P", label: "P", full: "Palettisation" },
] as const;
