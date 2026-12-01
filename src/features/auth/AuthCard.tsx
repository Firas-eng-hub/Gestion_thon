import type { ReactNode } from "react";
import "./auth.css";
import { AnimatedLogo } from "../../components/brand/AnimatedLogo";
import { InstallApp } from "./InstallApp";

/** Cadre commun des écrans hors connexion (connexion, nouveau mot de passe). En-tête compact : le formulaire tient au-dessus du clavier. */
export function AuthCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="auth-bg flex min-h-dvh flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-sm">
        <div className="mb-5">
          <AnimatedLogo className="w-full max-w-[200px]" />
          <div className="mt-4 flex animate-rise items-baseline gap-3">
            <p className="font-serif text-lg font-medium leading-6 text-fg">Gestion de stock</p>
            <span aria-hidden className="h-px w-6 self-center bg-gold" />
            <p className="truncate text-xs text-fg3">Atelier emballage</p>
          </div>
        </div>
        <div className="animate-rise space-y-4 rounded-[14px] border border-line bg-card p-5">{children}</div>
        {footer && <div className="mt-4 text-center text-sm text-fg3">{footer}</div>}
        <InstallApp />
      </div>
    </div>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-[10px] bg-bad/10 px-3 py-2.5 text-sm text-bad">{children}</p>;
}
