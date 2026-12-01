import { createContext, useCallback, useContext, useEffect, useState, type ReactNode, type ComponentProps, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { ChevronDown, Eye, EyeOff, X } from "lucide-react";
import { errorMessage } from "../lib/format";
import { haptic } from "../lib/haptics";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Bouton ---------- */
type Variant = "primary" | "secondary" | "danger" | "ghost" | "success";
const variants: Record<Variant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover disabled:bg-fg3/40",
  success: "bg-accent text-white hover:bg-accent-hover disabled:bg-fg3/40",
  secondary: "bg-card text-fg border border-line-strong hover:bg-raised disabled:text-fg3",
  danger: "bg-bad text-white hover:bg-bad/90 disabled:bg-fg3/40",
  ghost: "text-fg2 hover:bg-raised disabled:text-fg3",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  block,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean; size?: "md" | "sm" }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-[10px] font-medium transition-[background-color,color,transform] duration-150 ease-out active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100",
        size === "md" ? "h-12 px-5 text-[15px]" : "h-10 px-4 text-sm",
        variants[variant],
        block && "w-full",
        className,
      )}
    />
  );
}

/* ---------- Champs ---------- */
/** Libellé du champ courant : sert de nom accessible quand le champ contient aussi un bouton. */
const FieldLabelCtx = createContext<string | undefined>(undefined);

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <FieldLabelCtx.Provider value={label}>
    <label className="block">
      <span className="mb-1.5 block text-sm text-fg2">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-fg3">{hint}</span>}
    </label>
    </FieldLabelCtx.Provider>
  );
}

const inputCls =
  "block w-full h-12 rounded-[10px] border border-line-strong bg-card px-3 text-[15px] text-fg placeholder:text-fg3 outline-none transition-colors duration-150 focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:bg-raised disabled:text-fg2";

export function Input(props: ComponentProps<"input">) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}

/** Champ mot de passe avec bouton pour afficher ou masquer la saisie. */
export function PasswordInput({ className, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const [visible, setVisible] = useState(false);
  const label = useContext(FieldLabelCtx);
  const Icon = visible ? EyeOff : Eye;
  return (
    <div className="relative">
      <input aria-label={label} {...props} type={visible ? "text" : "password"} className={cx(inputCls, "pr-12", className)} />
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => setVisible((v) => !v)}
        disabled={props.disabled}
        aria-label={visible ? "Masquer le mot de passe" : "Afficher le mot de passe"}
        aria-pressed={visible}
        className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-fg3 transition-colors duration-150 hover:text-fg disabled:opacity-50"
      >
        <Icon size={18} strokeWidth={1.5} aria-hidden />
      </button>
    </div>
  );
}

/** Champ numérique : clavier numérique sur mobile, valeur vide = undefined. */
export function NumberInput({
  value,
  onChange,
  ...props
}: Omit<ComponentProps<"input">, "value" | "onChange" | "type"> & { value: number | undefined; onChange: (n: number | undefined) => void }) {
  return (
    <input
      {...props}
      type="number"
      inputMode="numeric"
      min={0}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
      className={cx(inputCls, "font-mono", props.className)}
    />
  );
}

export function Select({ className, ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <div className="relative">
      <select {...props} className={cx(inputCls, "appearance-none pr-10", className)} />
      <ChevronDown aria-hidden size={16} strokeWidth={1.5} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-fg3" />
    </div>
  );
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputCls, "h-auto min-h-24 py-3", props.className)} />;
}

/* ---------- Mise en page ---------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-[14px] border border-line bg-card p-4", className)}>{children}</div>;
}

export function PageTitle({ children, action, meta }: { children: ReactNode; action?: ReactNode; meta?: ReactNode }) {
  return (
    <div className="mb-5 flex items-end justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-2xl font-medium leading-tight text-fg">{children}</h1>
        {meta && <p className="mt-1 text-sm text-fg2">{meta}</p>}
        <span aria-hidden className="mt-2.5 block h-px w-8 bg-gold" />
      </div>
      {action}
    </div>
  );
}

/** Titre de section avec, à droite, le code de la fiche papier correspondante. */
export function SectionTitle({ children, code }: { children: ReactNode; code?: string }) {
  return (
    <div className="mb-3 flex items-baseline justify-between gap-3">
      <h2 className="text-base font-medium text-fg">{children}</h2>
      {code && <span className="font-mono text-xs text-fg3">{code}</span>}
    </div>
  );
}

type Tone = "neutral" | "ok" | "warn" | "bad" | "accent";
const tones: Record<Tone, string> = {
  neutral: "bg-raised text-fg2",
  ok: "bg-ok/10 text-ok",
  warn: "bg-warn/10 text-warn",
  bad: "bg-bad/10 text-bad",
  accent: "bg-accent-soft text-accent",
};

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: Tone }) {
  return <span className={cx("inline-flex h-6 shrink-0 items-center rounded-md px-2 text-xs font-medium", tones[tone])}>{children}</span>;
}

/** Point de statut (présent, absent, congé…). */
export function Dot({ tone }: { tone: Tone }) {
  const c = { neutral: "bg-fg3", ok: "bg-ok", warn: "bg-warn", bad: "bg-bad", accent: "bg-accent" }[tone];
  return <span aria-hidden className={cx("inline-block h-2 w-2 shrink-0 rounded-full", c)} />;
}

export function Spinner({ label = "Chargement" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-sm text-fg3" role="status">
      <span className="h-4 w-4 animate-spin rounded-full border-2 border-line-strong border-t-fg2" />
      {label}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-[14px] border border-dashed border-line-strong px-4 py-8 text-center text-sm text-fg3">{children}</p>;
}

/** Liste dans une carte, lignes séparées par des filets. */
export function List({ children }: { children: ReactNode }) {
  return <ul className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-card">{children}</ul>;
}

/* ---------- Feuille modale (bas d'écran sur mobile) ---------- */
export function Sheet({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  // Portail : un ancêtre animé (transform) casserait position: fixed.
  return createPortal(
    <div className="fixed inset-0 z-40 flex animate-fade items-end justify-center bg-fg/30 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92dvh] w-full animate-sheet overflow-y-auto rounded-t-[20px] bg-card px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-4 sm:max-w-lg sm:rounded-[20px]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-5 flex items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-medium text-fg">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-[10px] text-fg3 transition-colors duration-150 hover:bg-raised hover:text-fg"
            aria-label="Fermer"
          >
            <X size={18} strokeWidth={1.5} />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}

/* ---------- Notifications ---------- */
type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    // Un seul message à la fois : le dernier remplace le précédent.
    setToasts([{ id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 2400);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-28 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            role="alert"
            className={cx("max-w-md animate-rise rounded-[10px] px-4 py-3 text-sm text-white", t.tone === "error" ? "bg-bad" : "bg-fg")}
          >
            {t.text}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);

/* ---------- Confirmation (remplace window.confirm, plus lisible sur mobile) ---------- */
type ConfirmReq = { text: string; okLabel: string; danger: boolean; resolve: (ok: boolean) => void };
const ConfirmCtx = createContext<(text: string, opts?: { okLabel?: string; danger?: boolean }) => Promise<boolean>>(async () => false);

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [req, setReq] = useState<ConfirmReq | null>(null);
  const ask = useCallback(
    (text: string, opts?: { okLabel?: string; danger?: boolean }) =>
      new Promise<boolean>((resolve) => setReq({ text, okLabel: opts?.okLabel ?? "Confirmer", danger: opts?.danger ?? false, resolve })),
    [],
  );
  const close = (ok: boolean) => {
    req?.resolve(ok);
    setReq(null);
  };
  return (
    <ConfirmCtx.Provider value={ask}>
      {children}
      <Sheet open={req !== null} title="Confirmation" onClose={() => close(false)}>
        <p className="mb-6 text-[15px] text-fg2">{req?.text}</p>
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" onClick={() => close(false)}>Annuler</Button>
          <Button variant={req?.danger ? "danger" : "primary"} onClick={() => close(true)}>{req?.okLabel}</Button>
        </div>
      </Sheet>
    </ConfirmCtx.Provider>
  );
}

export const useConfirm = () => useContext(ConfirmCtx);

/**
 * Exécute une action asynchrone (mutation Convex…) en gérant l'état « en cours »
 * et en affichant l'erreur éventuelle en français.
 */
export function useRunner() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const run = useCallback(
    async <T,>(fn: () => Promise<T>, okText?: string): Promise<T | undefined> => {
      setBusy(true);
      try {
        const r = await fn();
        if (okText) {
          toast(okText);
          haptic("tap");
        }
        return r;
      } catch (e) {
        console.error(e);
        toast(errorMessage(e), "error");
        haptic("error");
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );
  return { run, busy };
}

/**
 * Choix segmenté (gros boutons tactiles).
 * `selected` : classes de l'option choisie, pour les statuts (présent, absent…).
 */
export function Segmented<T extends string>({
  value,
  options,
  onChange,
  disabled,
  label,
}: {
  value: T | undefined;
  options: { value: T; label: ReactNode; selected?: string }[];
  onChange: (v: T) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-[10px] bg-raised p-1">
      {options.map((o) => {
        const on = value === o.value;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={on}
            disabled={disabled}
            onClick={() => onChange(o.value)}
            className={cx(
              "h-10 min-w-0 flex-1 truncate rounded-md px-2 text-sm transition-colors duration-150 disabled:opacity-60",
              on ? (o.selected ?? "bg-card font-medium text-fg shadow-[0_1px_2px_rgba(17,24,39,0.08)]") : "text-fg2 hover:text-fg",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}
