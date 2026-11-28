import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin, requireUser } from "./lib/auth";

/* ---------- Lignes ---------- */

export const listLines = query({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    return ctx.db.query("lines").collect();
  },
});

export const saveLine = mutation({
  args: { lineId: v.optional(v.id("lines")), site: v.string(), name: v.string(), active: v.boolean() },
  handler: async (ctx, { lineId, site, name, active }) => {
    await requireAdmin(ctx);
    if (!name.trim()) throw new ConvexError("Le nom de la ligne est obligatoire.");
    const doc = { site: site.trim(), name: name.trim(), active };
    if (lineId) await ctx.db.patch(lineId, doc);
    else return ctx.db.insert("lines", doc);
  },
});

/* ---------- Articles ---------- */

export const listArticles = query({
  args: {},
  handler: async (ctx) => {
    await requireUser(ctx);
    const all = await ctx.db.query("articles").collect();
    return all.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  },
});

export const saveArticle = mutation({
  args: { articleId: v.optional(v.id("articles")), name: v.string(), active: v.boolean() },
  handler: async (ctx, { articleId, name, active }) => {
    await requireAdmin(ctx);
    const clean = name.trim();
    if (!clean) throw new ConvexError("Le nom de l'article est obligatoire.");
    const dup = await ctx.db.query("articles").withIndex("by_name", (q) => q.eq("name", clean)).first();
    if (dup && dup._id !== articleId) throw new ConvexError("Cet article existe déjà.");
    if (articleId) await ctx.db.patch(articleId, { name: clean, active });
    else return ctx.db.insert("articles", { name: clean, active });
  },
});
