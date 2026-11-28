import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query, type MutationCtx } from "./_generated/server";
import { components } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { currentUser, requireAdmin } from "./lib/auth";
import { vRole } from "./schema";

export const PASSWORD_MIN_LENGTH = 8;

const vMethod = v.union(
  v.object({ name: v.literal("usernamePassword"), profile: v.object({}) }),
  v.object({ name: v.literal("emailPassword"), profile: v.object({}) }),
);

/** Callback de Convex Auth : l'inscription libre est interdite. */
export const rejectSelfSignUp = internalMutation({
  args: { method: vMethod },
  returns: v.id("users"),
  handler: async () => {
    throw new ConvexError("Les comptes sont créés par l'administrateur.");
  },
});

/** Callback de Convex Auth : refuse la connexion d'un compte désactivé. */
export const checkActiveOnSignIn = internalMutation({
  args: { method: vMethod, userId: v.id("users") },
  returns: v.null(),
  handler: async (ctx, { method, userId }) => {
    const user = await ctx.db.get(userId);
    if (user === null || !user.active) throw new ConvexError("Ce compte est désactivé.");
    if (method.name === "emailPassword" && user.role !== "admin") {
      throw new ConvexError("Les chefs de ligne se connectent avec leur matricule.");
    }
    return null;
  },
});

/** L'utilisateur connecté (null si non connecté ou désactivé). */
export const me = query({
  args: {},
  handler: async (ctx) => {
    const user = await currentUser(ctx);
    if (user === null) return null;
    const line = user.lineId ? await ctx.db.get(user.lineId) : null;
    return { ...user, line };
  },
});

/** L'e-mail de connexion de l'admin connecté (null s'il n'en a pas encore). */
export const myEmail = query({
  args: {},
  returns: v.union(v.string(), v.null()),
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    return ctx.runQuery(components.authEmail.verifiedEmails.getPrimaryEmail, { userId: admin._id });
  },
});

export const listAccounts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db.query("users").collect();
    return Promise.all(
      users.map(async (u) => ({ ...u, line: u.lineId ? await ctx.db.get(u.lineId) : null })),
    );
  },
});

function cleanMatricule(m: string) {
  const s = m.trim();
  if (!/^[A-Za-z0-9._-]{1,30}$/.test(s)) throw new ConvexError("Matricule invalide (lettres, chiffres, . _ -).");
  return s;
}

async function setPassword(ctx: MutationCtx, userId: Id<"users">, password: string) {
  const res = await ctx.runMutation(components.authPassword.public._internal_dangerous_setPassword, {
    userId,
    password,
    minimumLength: PASSWORD_MIN_LENGTH,
  });
  if (!res.success) {
    throw new ConvexError(`Mot de passe refusé : au moins ${PASSWORD_MIN_LENGTH} caractères, sans espace au début ni à la fin, pas trop courant.`);
  }
}

/** Crée un compte (utilisée par l'admin et par le seed). */
async function createAccountImpl(
  ctx: MutationCtx,
  args: { role: "admin" | "chef"; matricule: string; fullName: string; lineId?: Id<"lines">; password: string },
) {
  const matricule = cleanMatricule(args.matricule);
  const existing = await ctx.db.query("users").withIndex("by_matricule", (q) => q.eq("matricule", matricule)).first();
  if (existing) throw new ConvexError("Ce matricule a déjà un compte.");
  if (args.role === "chef" && !args.lineId) throw new ConvexError("Un chef de ligne doit avoir une ligne.");
  const userId = await ctx.db.insert("users", {
    role: args.role,
    matricule,
    fullName: args.fullName.trim(),
    lineId: args.lineId,
    active: true,
  });
  await ctx.runMutation(components.auth.public.markUserIdCreated, { userId });
  const res = await ctx.runMutation(components.authUsername.public.setUsername, { userId, username: matricule });
  if (!res.success) throw new ConvexError("Ce matricule est déjà utilisé.");
  await setPassword(ctx, userId, args.password);
  return userId;
}

export const createAccount = mutation({
  args: {
    role: vRole,
    matricule: v.string(),
    fullName: v.string(),
    lineId: v.optional(v.id("lines")),
    password: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return createAccountImpl(ctx, args);
  },
});

async function revokeAllSessions(ctx: MutationCtx, userId: Id<"users">) {
  const sessions = await ctx.runQuery(components.auth.public.listSessions, { userId });
  if (sessions.length > 0) {
    await ctx.runMutation(components.auth.public.revokeSessions, {
      sessionIds: sessions.map((s) => s.sessionId),
    });
  }
}

export const updateAccount = mutation({
  args: {
    userId: v.id("users"),
    fullName: v.string(),
    lineId: v.optional(v.id("lines")),
    active: v.boolean(),
  },
  handler: async (ctx, { userId, fullName, lineId, active }) => {
    const admin = await requireAdmin(ctx);
    const user = await ctx.db.get(userId);
    if (!user) throw new ConvexError("Compte introuvable.");
    if (user._id === admin._id && !active) throw new ConvexError("Vous ne pouvez pas désactiver votre propre compte.");
    if (user.role === "chef" && !lineId) throw new ConvexError("Un chef de ligne doit avoir une ligne.");
    await ctx.db.patch(userId, { fullName: fullName.trim(), lineId, active });
    if (!active) await revokeAllSessions(ctx, userId);
  },
});

export const resetPassword = mutation({
  args: { userId: v.id("users"), password: v.string() },
  handler: async (ctx, { userId, password }) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get(userId);
    if (!user) throw new ConvexError("Compte introuvable.");
    await setPassword(ctx, userId, password);
    await revokeAllSessions(ctx, userId);
  },
});

/**
 * Création du premier admin, en ligne de commande uniquement :
 * npx convex run users:seedAdmin '{"matricule":"admin","fullName":"Administrateur","password":"..."}'
 */
export const seedAdmin = internalMutation({
  args: { matricule: v.string(), fullName: v.string(), password: v.string() },
  handler: async (ctx, args) => {
    return createAccountImpl(ctx, { ...args, role: "admin" });
  },
});
