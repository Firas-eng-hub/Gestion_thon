import { useSyncExternalStore } from "react";

/**
 * Installation de l'application (PWA).
 * Chrome et Edge envoient « beforeinstallprompt » une seule fois, parfois avant l'affichage de l'écran de connexion :
 * ce module est importé dès main.tsx pour garder l'événement, puis le bouton « Installer » le rejoue.
 * iPhone / iPad (Safari) : pas d'événement, l'installation se fait par Partager → « Sur l'écran d'accueil ».
 */
type PromptEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: "accepted" | "dismissed" }> };

let deferred: PromptEvent | null = null;
let installed = typeof window !== "undefined" && isStandalone();
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function isStandalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as PromptEvent;
    emit();
  });
  window.addEventListener("appinstalled", () => {
    deferred = null;
    installed = true;
    emit();
  });
}

export type Platform = "ios" | "android" | "desktop";

function platform(): Platform {
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "desktop";
}

type State = { canPrompt: boolean; installed: boolean };
let snapshot: State = { canPrompt: false, installed };
function getSnapshot(): State {
  const next = { canPrompt: deferred !== null, installed };
  if (next.canPrompt !== snapshot.canPrompt || next.installed !== snapshot.installed) snapshot = next;
  return snapshot;
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** Ouvre la fenêtre d'installation du navigateur. Renvoie true si l'utilisateur a accepté. */
async function prompt(): Promise<boolean> {
  if (!deferred) return false;
  const e = deferred;
  deferred = null;
  emit();
  await e.prompt();
  const { outcome } = await e.userChoice;
  return outcome === "accepted";
}

export function useInstallApp() {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => snapshot);
  return { ...state, platform: platform(), prompt };
}
