import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { AnimatedLogo } from "../../components/brand/AnimatedLogo";

/** Dernier appel à l'action et pied de page, sur le marine du logo. */
export function LandingFooter() {
  return (
    <footer className="bg-accent px-4 pb-[max(32px,env(safe-area-inset-bottom))] pt-20 text-white">
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-col items-start gap-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="max-w-[680px] text-balance font-serif text-3xl font-medium leading-tight sm:text-4xl">Prêt pour la journée ?</h2>
            <p className="mt-3 text-white/70">Connectez-vous avec le matricule ou l'e-mail donné par l'administration.</p>
          </div>
          <Link
            to="/connexion"
            className="inline-flex h-12 shrink-0 items-center gap-2 rounded-[10px] bg-gold px-5 text-base font-semibold text-accent transition-colors duration-200 hover:bg-[#ddb96b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-px"
          >
            Se connecter
            <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
          </Link>
        </div>
        <div className="mt-16 flex flex-col gap-6 border-t border-white/10 pt-8 sm:flex-row sm:items-center sm:justify-between">
          <AnimatedLogo tone="dark" className="w-48" />
          <div className="space-y-1 text-sm text-white/60 sm:text-right">
            <p>Gestion Thon · usage interne de l'atelier emballage</p>
            <a href="https://bkfood.com.tn" target="_blank" rel="noreferrer" className="text-gold hover:underline">
              bkfood.com.tn
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
