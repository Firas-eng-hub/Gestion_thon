import { Check, ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";

type Choice = { id: "appel" | "prod"; label: string; detail: string; icon: LucideIcon; done?: boolean; todo?: boolean };

/** Accueil de la journée : deux grandes tuiles, Appel et Production. */
export function DayHome({ choices, onChoose }: { choices: Choice[]; onChoose: (id: Choice["id"]) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
      {choices.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onChoose(c.id)}
          className="flex min-h-36 flex-col justify-between rounded-[14px] border border-line bg-card p-4 text-left transition-colors duration-150 hover:border-accent/40 hover:bg-raised/40"
        >
          <span className="flex items-start justify-between">
            <span className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-accent-soft text-accent">
              <c.icon size={20} strokeWidth={1.5} aria-hidden />
            </span>
            {c.done && <Check size={16} strokeWidth={2} className="text-ok" aria-label="terminé" />}
            {!c.done && c.todo && <span aria-label="à compléter" className="mt-1 h-2 w-2 rounded-full bg-warn" />}
          </span>
          <span>
            <span className="flex items-center justify-between font-serif text-xl font-medium text-fg">
              {c.label}
              <ChevronRight size={18} strokeWidth={1.5} className="text-fg3" aria-hidden />
            </span>
            <span className="mt-0.5 block text-sm text-fg2">{c.detail}</span>
          </span>
        </button>
      ))}
    </div>
  );
}

/** Lien de retour vers l'accueil de la journée. */
export function BackHome({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="-ml-1 inline-flex h-11 items-center gap-1 text-[15px] text-fg2 hover:text-fg">
      <ChevronLeft size={18} strokeWidth={1.5} aria-hidden />
      Accueil
      <span className="text-fg3">·</span>
      <span className="font-medium text-fg">{label}</span>
    </button>
  );
}
