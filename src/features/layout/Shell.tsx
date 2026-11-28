import { useEffect, useState, type ReactNode } from "react";
import { NavLink } from "react-router";
import { useConvexConnectionState } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import type { Doc } from "../../../convex/_generated/dataModel";

export type NavItem = { to: string; label: string; icon: string; end?: boolean };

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
    <div role="alert" className="sticky top-0 z-30 bg-amber-500 px-4 py-2 text-center text-sm font-semibold text-amber-950">
      Hors connexion : les modifications ne seront pas enregistrées tant que le réseau n'est pas revenu.
    </div>
  );
}

export function Shell({ user, nav, children }: { user: Doc<"users"> & { line: Doc<"lines"> | null }; nav: NavItem[]; children: ReactNode }) {
  const { signOut } = useAuthActions();
  return (
    <div className="min-h-dvh pb-24">
      <OfflineBanner />
      <header className="bg-brand-700 px-4 pb-3 pt-[max(0.75rem,env(safe-area-inset-top))] text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-bold">{user.fullName}</p>
            <p className="truncate text-xs text-brand-100">
              {user.role === "admin" ? "Administrateur" : "Chef de ligne"}
              {user.line ? ` · Ligne ${user.line.site} / ${user.line.name}` : ""}
            </p>
          </div>
          <button type="button" onClick={() => void signOut()} className="min-h-10 rounded-lg px-3 text-sm font-semibold text-brand-100 ring-1 ring-brand-100/40 active:bg-brand-900">
            Déconnexion
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-3 py-4 sm:px-4">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto flex max-w-3xl">
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              end={n.end}
              className={({ isActive }) =>
                `flex min-h-16 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? "text-brand-700" : "text-slate-500"}`
              }
            >
              <span aria-hidden className="text-xl leading-none">{n.icon}</span>
              {n.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  );
}
