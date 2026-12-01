import { NavLink, matchPath, useLocation } from "react-router";
import type { NavItem } from "./Shell";
import { haptic } from "../../lib/haptics";

/** Largeur de l'encoche (px) : bosse en creux sous le rond de l'onglet actif. */
const NOTCH = 88;

/** Encoche lisse : creux en cloche, de largeur NOTCH, profondeur 34 px. */
function Notch() {
  return (
    <svg width={NOTCH} height="64" viewBox={`0 0 ${NOTCH} 64`} className="-mx-px block shrink-0" aria-hidden>
      <path d="M0 0 C14 0 14 34 44 34 C74 34 74 0 88 0 V64 H0 Z" className="fill-card" />
    </svg>
  );
}

/**
 * Barre d'onglets flottante : l'onglet actif monte dans un rond marine, la barre se creuse dessous.
 * La bande (2 × largeur, encoche au milieu) glisse par translateX : aucune mesure en JavaScript.
 */
export function BottomNav({ nav }: { nav: NavItem[] }) {
  const { pathname } = useLocation();
  const found = nav.findIndex(
    (n) => matchPath({ path: n.to, end: n.end ?? false }, pathname) || n.also?.some((p) => matchPath(p, pathname)),
  );
  // Page hors onglets : barre plate, aucun rond.
  const none = found < 0;
  const active = Math.max(found, 0);
  const pos = (active + 0.5) / nav.length;
  const ActiveIcon = nav[active].icon;
  const slide = "transition-transform duration-300 ease-out motion-reduce:transition-none";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-20 px-3 pb-[max(env(safe-area-inset-bottom),12px)]">
      <div className="relative mx-auto h-16 max-w-3xl [filter:drop-shadow(0_0_1px_rgb(26_31_43/0.2))_drop-shadow(0_8px_20px_rgb(26_31_43/0.08))]">
        <div className="absolute inset-0 overflow-hidden rounded-[20px]">
          <div className={`flex h-16 w-[200%] ${slide}`} style={{ transform: `translateX(${(pos - 1) * 50}%)` }}>
            <div className="h-full flex-1 bg-card" />
            {none ? <div className="h-full w-[88px] shrink-0 bg-card" /> : <Notch />}
            <div className="h-full flex-1 bg-card" />
          </div>
        </div>

        <div className={`absolute top-0 left-0 w-full ${none ? "hidden" : ""}`}>
          <div className={`absolute -top-6 grid size-[52px] -translate-x-1/2 place-items-center rounded-full bg-accent text-card ${slide.replace("transform", "[left]")}`} style={{ left: `${pos * 100}%` }} aria-hidden>
            <ActiveIcon key={active} size={20} strokeWidth={1.5} className="animate-fade" />
          </div>
        </div>

        <div className="relative flex h-full">
          {nav.map(({ to, label, icon: Icon, end }, i) => {
            const on = i === active && !none;
            return (
              <NavLink
                key={to}
                to={to}
                end={end}
                onClick={() => haptic("tap")}
                aria-current={on ? "page" : undefined}
                className={`flex min-w-0 flex-1 flex-col items-center justify-end gap-1 pb-2.5 text-xs transition-colors duration-150 ${on ? "font-medium text-accent" : "text-fg3 hover:text-fg2"}`}
              >
                <Icon size={20} strokeWidth={1.5} aria-hidden className={`transition-opacity duration-150 ${on ? "opacity-0" : ""}`} />
                <span className="max-w-full truncate px-1">{label}</span>
              </NavLink>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
