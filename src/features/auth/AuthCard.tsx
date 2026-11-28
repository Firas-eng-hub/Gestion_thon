import type { ReactNode } from "react";
import { Link } from "react-router";
import { ChevronLeft } from "lucide-react";
import { AnimatedLogo } from "../../components/brand/AnimatedLogo";

/** Cadre commun des écrans hors connexion (connexion, nouveau mot de passe). */
export function AuthCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-sm">
        <Link to="/" className="-ml-1 mb-6 inline-flex h-10 items-center gap-1 text-sm text-fg2 hover:text-fg">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
          Accueil
        </Link>
        <div className="mb-8">
          <AnimatedLogo className="w-full max-w-[280px]" />
          <div className="mt-6 animate-rise">
            <p className="font-serif text-xl font-medium leading-7 text-fg">Gestion Thon</p>
            <span aria-hidden className="my-2 block h-px w-8 bg-gold" />
            <p className="text-sm text-fg3">Atelier emballage · fiches de production</p>
          </div>
        </div>
        <div className="animate-rise space-y-4 rounded-[14px] border border-line bg-card p-6">{children}</div>
        {footer && <div className="mt-4 text-center text-sm text-fg3">{footer}</div>}
      </div>
    </div>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-[10px] bg-bad/10 px-3 py-2.5 text-sm text-bad">{children}</p>;
}
