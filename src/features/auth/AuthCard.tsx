import type { ReactNode } from "react";
import { LogoMark } from "../../components/Logo";

/** Cadre commun des écrans hors connexion (connexion, nouveau mot de passe). */
export function AuthCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-sm animate-rise">
        <div className="mb-8 flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <p className="font-serif text-lg font-medium leading-6 text-fg">Gestion Thon</p>
            <span aria-hidden className="my-1 block h-px w-8 bg-kraft" />
            <p className="text-sm text-fg3">Atelier emballage · BK Food</p>
          </div>
        </div>
        <div className="space-y-4 rounded-[14px] border border-line bg-card p-6">{children}</div>
        {footer && <div className="mt-4 text-center text-sm text-fg3">{footer}</div>}
      </div>
    </div>
  );
}

export function AuthError({ children }: { children: ReactNode }) {
  return <p role="alert" className="rounded-[10px] bg-bad/10 px-3 py-2.5 text-sm text-bad">{children}</p>;
}
