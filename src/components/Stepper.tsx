import { Minus, Plus } from "lucide-react";
import { cx } from "./ui";
import { haptic } from "../lib/haptics";

/**
 * Nombre avec gros boutons − / + (48 px) de part et d'autre : pour les petites quantités
 * (déchets) qu'on ajuste au pouce sans ouvrir le clavier. Le champ reste saisissable au clavier numérique.
 */
export function Stepper({ value, onChange, label, min = 0, disabled }: { value: number | undefined; onChange: (n: number | undefined) => void; label: string; min?: number; disabled?: boolean }) {
  const n = value ?? 0;
  const step = (d: number) => {
    const next = Math.max(min, n + d);
    if (next !== n) haptic("tap");
    onChange(next);
  };
  const btn = "grid h-12 w-11 shrink-0 place-items-center text-fg2 transition-colors duration-150 hover:bg-raised hover:text-fg active:bg-raised disabled:opacity-40";
  return (
    <div className={cx("flex h-12 overflow-hidden rounded-[10px] border border-line-strong bg-card focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20", disabled && "bg-raised")}>
      <button type="button" className={cx(btn, "border-r border-line")} onClick={() => step(-1)} disabled={disabled || n <= min} aria-label={`${label} : moins 1`}>
        <Minus size={18} strokeWidth={1.5} aria-hidden />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        aria-label={label}
        value={value ?? ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
        onFocus={(e) => e.target.select()}
        className="w-full min-w-0 bg-transparent text-center font-mono text-[15px] text-fg outline-none"
      />
      <button type="button" className={cx(btn, "border-l border-line")} onClick={() => step(1)} disabled={disabled} aria-label={`${label} : plus 1`}>
        <Plus size={18} strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}
