import { ConvexError } from "convex/values";

const MESSAGES: Record<string, string> = {
  USER_NOT_FOUND: "Identifiant ou mot de passe incorrect.",
  INVALID_CREDENTIALS: "Identifiant ou mot de passe incorrect.",
  RATE_LIMITED: "Trop d'essais. Patientez une minute puis réessayez.",
  PASSWORD_TOO_SHORT: "Mot de passe trop court : 8 caractères minimum.",
  PASSWORD_TOO_LONG: "Mot de passe trop long.",
  PASSWORD_HAS_SURROUNDING_WHITESPACE: "Pas d'espace au début ni à la fin du mot de passe.",
  PASSWORD_TOO_COMMON: "Mot de passe trop courant, choisissez-en un autre.",
  INVALID_EMAIL: "Adresse e-mail invalide.",
  EMAIL_NOT_FOUND: "Aucun compte n'utilise cette adresse e-mail.",
  EMAIL_TAKEN: "Cette adresse e-mail est déjà utilisée.",
  INVALID_CHALLENGE: "Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.",
  INCORRECT_CODE: "Ce lien n'est pas valide. Demandez-en un nouveau.",
  MISSING_SECRET: "Ouvrez le lien sur le même appareil et le même navigateur que celui où vous l'avez demandé.",
  WRONG_USER: "Ce lien appartient à un autre compte.",
  NOT_LOGGED_IN: "Connectez-vous d'abord.",
};

/** Traduit une erreur Convex Auth (userError) en message français. */
export function authMessage(userError: { error: string; cause?: unknown }): string {
  if (userError.error === "OTHER_ERROR") {
    const cause = userError.cause;
    return cause instanceof ConvexError && typeof cause.data === "string" ? cause.data : "Action impossible. Vérifiez le réseau.";
  }
  return MESSAGES[userError.error] ?? "Action impossible.";
}
