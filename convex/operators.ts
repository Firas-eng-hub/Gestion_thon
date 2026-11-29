import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { requireAdmin, requireUser } from "./lib/auth";

/** Admin : tous les opérants. Chef : les opérants actifs de sa ligne et ceux sans ligne. */
export const list = query({
  args: { includeInactive: v.optional(v.boolean()) },
  handler: async (ctx, { includeInactive }) => {
    const user = await requireUser(ctx);
    let ops;
    if (user.role === "admin") {
      ops = await ctx.db.query("operators").collect();
      if (!includeInactive) ops = ops.filter((o) => o.active);
    } else {
      const [mine, none] = await Promise.all([
        ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", user.lineId)).collect(),
        ctx.db.query("operators").withIndex("by_line", (q) => q.eq("lineId", undefined)).collect(),
      ]);
      ops = [...mine, ...none].filter((o) => o.active);
    }
    return ops.sort((a, b) => a.fullName.localeCompare(b.fullName, "fr"));
  },
});

/** Le matricule (le « code » de l'opérant) est un nombre. */
const isMatricule = (m: string) => /^\d{1,10}$/.test(m);

async function assertUniqueMatricule(ctx: MutationCtx, matricule: string, selfId?: Id<"operators">) {
  const dup = await ctx.db.query("operators").withIndex("by_matricule", (q) => q.eq("matricule", matricule)).first();
  if (dup && dup._id !== selfId) throw new ConvexError(`Le matricule ${matricule} existe déjà (${dup.fullName}).`);
}

export const save = mutation({
  args: {
    operatorId: v.optional(v.id("operators")),
    matricule: v.string(),
    fullName: v.string(),
    site: v.optional(v.string()),
    dayOff: v.optional(v.number()),
    lineId: v.optional(v.id("lines")),
    active: v.boolean(),
  },
  handler: async (ctx, { operatorId, ...rest }) => {
    await requireAdmin(ctx);
    const matricule = rest.matricule.trim();
    const fullName = rest.fullName.trim();
    if (!matricule || !fullName) throw new ConvexError("Matricule et nom sont obligatoires.");
    if (!isMatricule(matricule)) throw new ConvexError("Le matricule est un nombre.");
    if (rest.site !== undefined && rest.site !== "1" && rest.site !== "2") throw new ConvexError("Site : 1 ou 2.");
    if (rest.dayOff !== undefined && !(Number.isInteger(rest.dayOff) && rest.dayOff >= 0 && rest.dayOff <= 6)) {
      throw new ConvexError("Jour de congé invalide.");
    }
    await assertUniqueMatricule(ctx, matricule, operatorId);
    const doc = {
      matricule,
      fullName,
      site: rest.site,
      dayOff: rest.dayOff,
      lineId: rest.lineId,
      active: rest.active,
    };
    if (operatorId) await ctx.db.patch(operatorId, doc);
    else return ctx.db.insert("operators", doc);
  },
});

/** Import en masse (CSV côté client) : crée les nouveaux matricules, met à jour les existants. */
export const importMany = mutation({
  args: {
    rows: v.array(v.object({ matricule: v.string(), fullName: v.string() })),
    lineId: v.optional(v.id("lines")),
  },
  handler: async (ctx, { rows, lineId }) => {
    await requireAdmin(ctx);
    let created = 0;
    let updated = 0;
    let ignored = 0;
    for (const r of rows) {
      const matricule = r.matricule.trim();
      const fullName = r.fullName.trim();
      if (!isMatricule(matricule) || !fullName) {
        ignored++;
        continue;
      }
      const existing = await ctx.db.query("operators").withIndex("by_matricule", (q) => q.eq("matricule", matricule)).first();
      if (existing) {
        await ctx.db.patch(existing._id, { fullName, lineId: lineId ?? existing.lineId, active: true });
        updated++;
      } else {
        await ctx.db.insert("operators", { matricule, fullName, lineId, active: true });
        created++;
      }
    }
    return { created, updated, ignored };
  },
});
