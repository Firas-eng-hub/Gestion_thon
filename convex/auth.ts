import { setupConvexAuth } from "@convex-dev/auth/server";
import { setupUsernamePassword } from "@convex-dev/auth/methods/username-password/server";
import { setupEmailPassword } from "@convex-dev/auth/methods/email-password/server";
import { components, internal } from "./_generated/api";
import { env } from "./_generated/server";

/**
 * Deux façons de se connecter, avec le même mot de passe :
 * - matricule + mot de passe (chefs de ligne, et admin) ;
 * - e-mail + mot de passe (admin seulement, voir `users.checkActiveOnSignIn`).
 *   L'e-mail sert aussi à « Mot de passe oublié » (lien envoyé par Resend).
 *
 * Les inscriptions publiques (`signUpWith…`) ne sont volontairement PAS
 * exportées : seuls les admins créent les comptes (`users.createAccount`).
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

const siteUrl = (env.SITE_URL ?? "http://localhost:5173").replace(/\/$/, "");

export const {
  signInWithEmailPassword,
  startChangeEmail,
  completeChangeEmail,
  startPasswordRecovery,
  checkPasswordRecovery,
  completePasswordRecovery,
} = setupEmailPassword(auth, {
  component: components.authEmail,
  passwordComponent: components.authPassword,
  emailSender: {
    kind: "resend",
    sendEmail: components.resend.lib.sendEmail,
    apiKey: env.RESEND_API_KEY ?? "",
    // Sans domaine vérifié chez Resend, seul onboarding@resend.dev est accepté,
    // et uniquement vers l'adresse du compte Resend.
    from: env.AUTH_EMAIL_FROM ?? "Gestion de stock <onboarding@resend.dev>",
  },
  urls: {
    signUp: `${siteUrl}/`, // inscription publique désactivée
    changeEmail: `${siteUrl}/confirmer-email`,
    recovery: `${siteUrl}/nouveau-mot-de-passe`,
  },
}).attachUserCallbacks({
  createUser: internal.users.rejectSelfSignUp,
  onSignIn: internal.users.checkActiveOnSignIn,
});
