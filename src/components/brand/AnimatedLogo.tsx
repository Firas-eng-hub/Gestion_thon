import { useId, useState } from "react";
import { cx } from "../ui";
import { FISH, LETTERS, RING, TAGLINE } from "./logoPaths";
import "./logo.css";

/**
 * Logo BK Food en SVG interactif, réservé à l'écran de connexion : il se dessine à l'apparition,
 * le poisson nage sur place, et donne un coup de queue au survol, au toucher ou au focus clavier.
 * Partout ailleurs : logo fixe (BrandLogo, BrandMark).
 * tone « light » : texte marine (fond clair) ; « dark » : texte blanc (fond marine).
 * Animations dans index.css (.bk-logo), coupées si l'utilisateur réduit les animations.
 */
export function AnimatedLogo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  const id = useId().replace(/:/g, "");
  const [playing, setPlaying] = useState(false);
  const play = () => setPlaying(true);
  const gold = `bk-gold-${id}`;
  const goldTag = `bk-gold-tag-${id}`;

  return (
    <svg
      viewBox="0 0 180 55"
      role="img"
      aria-label="BK Food, la conserverie tunisienne"
      tabIndex={0}
      onPointerEnter={play}
      onClick={play}
      onFocus={play}
      onAnimationEnd={(e) => (e.target as Element).classList.contains("bk-tail") && setPlaying(false)}
      className={cx("bk-logo cursor-pointer rounded-md outline-none focus-visible:ring-2 focus-visible:ring-gold/60", playing && "is-playing", className)}
    >
      <defs>
        <linearGradient id={gold} x1="4" y1="8" x2="44" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#fcf6b2" />
          <stop offset="0.35" stopColor="#ddb96b" />
          <stop offset="0.7" stopColor="#c99240" />
          <stop offset="1" stopColor="#8f5a24" />
        </linearGradient>
        <linearGradient id={goldTag} x1="53" y1="0" x2="180" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#c99240" />
          <stop offset="0.5" stopColor="#ddb96b" />
          <stop offset="1" stopColor="#c99240" />
        </linearGradient>
      </defs>

      <circle className="bk-disc" cx="23.02" cy="27.5" r="22.53" fill="#00233a" />
      <path className="bk-ring" d={RING} fill={`url(#${gold})`} />

      <g className="bk-fish">
        <g className="bk-head">
          <path d={FISH.head} fill={`url(#${gold})`} />
          <path d={FISH.headLight} fill="#ffcb4e" />
        </g>
        <g className="bk-eye">
          <circle cx="13.8" cy="27.5" r="1.23" fill={`url(#${gold})`} />
          <path d={FISH.eyeLight} fill="#ffcb4e" />
        </g>
        <g className="bk-gills">
          <path d={FISH.gills} fill={`url(#${gold})`} />
          <path d={FISH.gillsLight} fill="#ffcb4e" />
        </g>
        <g className="bk-tail">
          <path d={FISH.tail} fill={`url(#${gold})`} />
          <path d={FISH.tailLight} fill="#ffcb4e" />
        </g>
      </g>

      <g fill={tone === "light" ? "#00233a" : "#ffffff"}>
        {LETTERS.map((d, i) => (
          <path key={i} className="bk-letter" style={{ "--i": i } as React.CSSProperties} d={d} />
        ))}
      </g>
      <g className="bk-tag" fill={`url(#${goldTag})`}>
        {TAGLINE.map((d, i) => (
          <path key={i} d={d} />
        ))}
      </g>
    </svg>
  );
}
