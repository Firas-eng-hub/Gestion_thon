import "./install.css";
import { cx } from "../../components/ui";

/**
 * Petit téléphone en SVG : l'icône BK Food descend se poser dans la grille de l'écran d'accueil.
 * phase : hidden (avant la 1re animation), landing (l'icône descend), landed (posée), installed (posée + coche dorée).
 */
export type PhonePhase = "hidden" | "landing" | "landed" | "installed";

export function InstallPhone({ phase, onLanded, className = "h-28 w-[4.75rem]" }: { phase: PhonePhase; onLanded?: () => void; className?: string }) {
  const tiles = [
    [44, 30], [60, 30], [76, 30],
    [44, 46], [76, 46],
    [44, 62], [60, 62], [76, 62],
  ];
  return (
    <svg
      viewBox="20 0 80 120"
      aria-hidden
      className={cx("pwa-phone shrink-0", className, phase !== "hidden" && `is-${phase}`)}
      onAnimationEnd={(e) => (e.target as Element).classList.contains("pwa-drop") && onLanded?.()}
    >
      <rect x="34" y="8" width="52" height="104" rx="10" fill="#fbfaf7" stroke="#00233a" strokeWidth="2.5" />
      <rect x="52" y="13" width="16" height="3" rx="1.5" fill="#00233a" opacity="0.25" />
      {tiles.map(([x, y]) => (
        <rect key={`${x}-${y}`} className="pwa-tile" x={x - 6} y={y - 6} width="12" height="12" rx="3.5" fill="#ece9e2" />
      ))}
      <path className="pwa-arrow" d="M60 -2 v10 m-4 -4 l4 4 l4 -4" fill="none" stroke="#c99240" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <g className="pwa-drop">
        <rect x="53" y="39" width="14" height="14" rx="4" fill="#00233a" />
        <circle cx="60" cy="46" r="4.3" fill="none" stroke="#c99240" strokeWidth="1.6" />
        <path d="M57.6 46.2 q1.4 -1.6 3.2 -0.4 l1.4 -1 v2.6 l-1.4 -1 q-1.8 1.2 -3.2 -0.2z" fill="#ddb96b" />
      </g>
      <path className="pwa-check" d="M54 94 l4 4 l8 -8" fill="none" stroke="#c99240" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="50" y="104" width="20" height="2.5" rx="1.25" fill="#00233a" opacity="0.2" />
    </svg>
  );
}
