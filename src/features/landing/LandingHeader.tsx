import { Link } from "react-router";
import { BrandLogo } from "../../components/brand/BrandLogo";

/** Barre flottante : logo à gauche, connexion à droite. */
export function LandingHeader() {
  return (
    <header className="fixed inset-x-0 top-0 z-30 px-4 pt-[max(12px,env(safe-area-inset-top))]">
      <nav aria-label="Principal" className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 rounded-[14px] border border-line bg-card/95 pl-4 pr-2 backdrop-blur-md">
        <Link to="/" aria-label="Accueil Gestion Thon" className="rounded-md">
          <BrandLogo className="h-9 w-auto" />
        </Link>
        <Link
          to="/connexion"
          className="inline-flex h-10 items-center rounded-[10px] bg-accent px-4 text-sm font-semibold text-white transition-colors duration-200 hover:bg-accent-hover active:translate-y-px"
        >
          Se connecter
        </Link>
      </nav>
    </header>
  );
}
