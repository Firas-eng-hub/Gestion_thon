import mark from "../../assets/bkfood/mark.svg";

/** Logo BK Food fixe : le poisson dans son disque (en-tête de l'app). Le logo animé est réservé à la connexion. */
export function BrandMark({ size = 32, className }: { size?: number; className?: string }) {
  return <img src={mark} alt="" aria-hidden width={size} height={size} className={className} />;
}
