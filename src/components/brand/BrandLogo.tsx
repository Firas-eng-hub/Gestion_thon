import logoOnLight from "../../assets/bkfood/logo-on-light.svg";
import logoOnDark from "../../assets/bkfood/logo-on-dark.svg";
import mark from "../../assets/bkfood/mark.svg";

/** Logo BK Food fixe (en-têtes, pied de page). tone « light » pour fond clair, « dark » pour fond marine. */
export function BrandLogo({ tone = "light", className }: { tone?: "light" | "dark"; className?: string }) {
  return <img src={tone === "light" ? logoOnLight : logoOnDark} alt="BK Food, la conserverie tunisienne" width={180} height={55} className={className} />;
}

/** Le poisson seul, dans son disque (en-tête de l'app). */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return <img src={mark} alt="" aria-hidden width={size} height={size} className={className} />;
}
