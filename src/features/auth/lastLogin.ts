/**
 * Dernier profil choisi sur ce téléphone (chef ou admin) et matricule du dernier chef connecté.
 * Jamais le mot de passe. Stocké en localStorage, lu à l'ouverture de l'écran de connexion.
 */
export type LoginRole = "chef" | "admin";
type Saved = { role: LoginRole; matricule?: string };

const KEY = "bk-last-login";

export function readLastLogin(): Saved {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Saved | null;
    if (s && (s.role === "chef" || s.role === "admin")) return s;
  } catch {
    // stockage indisponible ou illisible : profil par défaut
  }
  return { role: "chef" };
}

export function saveLastLogin(s: Saved) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // navigation privée : on ne retient rien
  }
}
