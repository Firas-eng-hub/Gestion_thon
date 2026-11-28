import { Check, ChevronRight } from "lucide-react";
import { Button, cx } from "../../components/ui";

/** count : petit compteur ; state : « done » (coche) ou « todo » (point orange : il reste quelque chose à faire). */
export type Tab<T extends string> = { id: T; label: string; count?: string | null; state?: "done" | "todo" | null };

function Marker({ t }: { t: Tab<string> }) {
  if (t.state === "done") return <Check size={14} strokeWidth={2} className="shrink-0 text-ok" aria-label="terminé" />;
  return (
    <>
      {t.count && <span className="font-mono text-xs font-normal text-fg3">{t.count}</span>}
      {t.state === "todo" && <span aria-label="à compléter" className="h-1.5 w-1.5 shrink-0 rounded-full bg-warn" />}
    </>
  );
}

function TabList<T extends string>({ tabs, value, onChange, label, variant }: { tabs: Tab<T>[]; value: T; onChange: (t: T) => void; label: string; variant: "section" | "sub" }) {
  const section = variant === "section";
  return (
    <div role="tablist" aria-label={label} className={section ? "flex gap-1 rounded-[10px] bg-raised p-1" : "flex gap-1 border-b border-line"}>
      {tabs.map((t) => {
        const on = value === t.id;
        return (
          <button
            key={t.id}
            role="tab"
            type="button"
            aria-selected={on}
            onClick={() => onChange(t.id)}
            className={cx(
              "flex min-w-0 flex-1 items-center justify-center gap-1.5 px-1 transition-colors duration-150",
              section ? "h-11 rounded-md text-[15px]" : "-mb-px h-10 border-b-2 text-sm",
              section && (on ? "bg-card font-medium text-fg shadow-[0_1px_2px_rgba(17,24,39,0.08)]" : "text-fg2 hover:text-fg"),
              !section && (on ? "border-accent font-medium text-fg" : "border-transparent text-fg2 hover:text-fg"),
            )}
          >
            <span className="truncate">{t.label}</span>
            <Marker t={t} />
          </button>
        );
      })}
    </div>
  );
}

/** Onglets principaux de la journée (Appel / Production) : gros boutons segmentés. */
export const SectionTabs = <T extends string>(p: { tabs: Tab<T>[]; value: T; onChange: (t: T) => void }) => (
  <TabList {...p} label="Sections de la journée" variant="section" />
);

/** Sous-onglets de la production (Articles, Carton, Datage, Visa) : texte souligné, plus discret. */
export const SubTabs = <T extends string>(p: { tabs: Tab<T>[]; value: T; onChange: (t: T) => void; label: string }) => <TabList {...p} variant="sub" />;

/** Bas de chaque fiche : passe à l'étape suivante, dans l'ordre du papier. */
export function NextStep({ label, hint, onClick }: { label: string; hint?: string; onClick: () => void }) {
  return (
    <div className="mt-6 border-t border-line pt-4">
      {hint && <p className="mb-2 text-center text-xs text-fg3">{hint}</p>}
      <Button block variant="secondary" onClick={onClick}>
        {label}
        <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
      </Button>
    </div>
  );
}
