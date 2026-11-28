import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router";
import { useConvexConnectionState } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { LogOut, WifiOff, type LucideIcon } from "lucide-react";
import type { Doc } from "../../../convex/_generated/dataModel";
import { BrandMark } from "../../components/brand/BrandLogo";

export type NavItem = { to: string; label: string; icon: LucideIcon; end?: boolean };

/** Bandeau affiché quand la connexion au serveur est perdue. */
function OfflineBanner() {
  const conn = useConvexConnectionState();
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  // Laisse quelques secondes au premier démarrage avant d'alerter.
  const [grace, setGrace] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setGrace(false), 4000);
    return () => clearTimeout(t);
  }, []);
  const disconnected = !online || (!grace && !conn.isWebSocketConnected);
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
    <div className="min-h-dvh pb-24">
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
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-3xl">
          {nav.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-16 flex-1 flex-col items-center justify-center gap-1 text-xs transition-colors duration-150 ${isActive ? "font-medium text-accent" : "text-fg3 hover:text-fg2"}`
              }
            >
              <Icon size={20} strokeWidth={1.5} aria-hidden />
              {label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
