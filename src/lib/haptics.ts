/**
 * Petite vibration de confirmation (Android ; iPhone ne vibre pas depuis le web, l'appel ne fait rien).
 * tap : action enregistrée · success : journée signée ou validée · error : action refusée.
 */
const PATTERNS = { tap: 12, success: [18, 60, 18], error: [40, 60, 40] } as const;

export function haptic(kind: keyof typeof PATTERNS = "tap") {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(PATTERNS[kind] as number | number[]);
  } catch {
    // vibration refusée par le navigateur : rien à faire
  }
}
