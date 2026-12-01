import type { ReactNode } from "react";
import { useAuthActions } from "@convex-dev/auth/react";
import { LogOut, WifiOff, type LucideIcon } from "lucide-react";
import type { Doc } from "../../../convex/_generated/dataModel";
import { BrandMark } from "../../components/brand/BrandLogo";
import { BottomNav } from "./BottomNav";
import { useDisconnected } from "../../lib/useConnection";

/** also : autres chemins qui allument cet onglet (ex. le détail d'une journée pour « Journées »). */
export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean; also?: string[] };

/** Bandeau affiché quand la connexion au serveur est perdue. */
function OfflineBanner() {
  const disconnected = useDisconnected();
  if (!disconnected) return null;
  return (
    <div role="alert" className="sticky top-0 z-30 flex items-center justify-center gap-2 border-b border-warn/20 bg-[#fdf6ec] px-4 py-2 text-sm text-warn">
      <WifiOff size={16} strokeWidth={1.5} aria-hidden />
      Hors connexion, les saisies ne sont pas enregistrées
    </div>
  );
}

export function Shell({ user, nav, children }: { user: Doc<"users"> & { line: Doc<"lines"> | null }; nav: NavItem[]; children: ReactNode }) {
  const { signOut } = useAuthActions();
  return (
    <div className="min-h-dvh pb-32">
      <OfflineBanner />
      <header className="border-b border-line bg-card pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-3 px-4">
          <div className="flex min-w-0 items-center gap-3">
            <BrandMark size={36} className="shrink-0" />
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium leading-5 text-fg">{user.fullName}</p>
              <p className="truncate text-xs leading-4 text-fg3">
                {user.role === "admin" ? "Administrateur" : "Chef de ligne"}
                {user.line ? ` · Ligne ${user.line.site} / ${user.line.name}` : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex h-10 items-center gap-2 rounded-[10px] px-3 text-sm text-fg2 transition-colors duration-150 hover:bg-raised hover:text-fg"
          >
            <LogOut size={16} strokeWidth={1.5} aria-hidden />
            Déconnexion
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl animate-rise px-4 py-6">{children}</main>
      <BottomNav nav={nav} />
    </div>
  );
}
