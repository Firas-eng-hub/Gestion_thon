import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import { components, internal } from "./_generated/api";

/**
 * Connexion par matricule + mot de passe.
 *
 * L'inscription publique (`signUpWithUsernamePassword`) n'est volontairement
 * PAS exportée : seuls les admins créent les comptes (voir `users.createChef`).
 */
const auth = setupConvexAuth({
  component: components.auth,
  sessionMaxLifetimeSeconds: 30 * 24 * 3600,
});
export const { signOut, refreshSession, isAuthenticated } = auth;

export const { signInWithUsernamePassword, changePassword } = setupUsernamePassword(auth, {
  component: components.authPassword,
  usernameComponent: components.authUsername,
}).attachUserCallbacks({
  createUser: internal.users.rejectSelfSignUp,
  onSignIn: internal.users.checkActiveOnSignIn,
});
