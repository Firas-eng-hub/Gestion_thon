import { createContext, useCallback, useContext, useEffect, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes, type SelectHTMLAttributes, type TextareaHTMLAttributes } from "react";
import { errorMessage } from "../lib/format";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/* ---------- Bouton ---------- */
type Variant = "primary" | "secondary" | "danger" | "ghost" | "success";
const variants: Record<Variant, string> = {
  primary: "bg-brand-700 text-white active:bg-brand-900 disabled:bg-slate-400",
  secondary: "bg-white text-brand-700 ring-1 ring-brand-700/30 active:bg-brand-50 disabled:text-slate-400",
  danger: "bg-red-600 text-white active:bg-red-800 disabled:bg-slate-400",
  success: "bg-emerald-600 text-white active:bg-emerald-800 disabled:bg-slate-400",
  ghost: "text-brand-700 active:bg-brand-50 disabled:text-slate-400",
};

export function Button({ variant = "primary", className, block, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; block?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      className={cx(
        "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-base font-semibold transition-colors disabled:cursor-not-allowed",
        variants[variant],
        block && "w-full",
        className,
      )}
    />
  );
}

/* ---------- Champs ---------- */
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

const inputCls = "block w-full min-h-12 rounded-xl border border-slate-300 bg-white px-3 text-base outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/30 disabled:bg-slate-100";

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cx(inputCls, props.className)} />;
}

/** Champ numérique : clavier numérique sur mobile, valeur vide = undefined. */
export function NumberInput({ value, onChange, ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "type"> & { value: number | undefined; onChange: (n: number | undefined) => void }) {
  return (
    <input
      {...props}
      type="number"
      inputMode="numeric"
      min={0}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value === "" ? undefined : Number(e.target.value))}
      className={cx(inputCls, props.className)}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cx(inputCls, "pr-8", props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cx(inputCls, "min-h-24 py-2", props.className)} />;
}

/* ---------- Mise en page ---------- */
export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200", className)}>{children}</div>;
}

export function PageTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h1 className="text-xl font-bold text-brand-900">{children}</h1>
      {action}
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: "slate" | "green" | "amber" | "red" | "blue" }) {
  const tones = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-100 text-emerald-800",
    amber: "bg-amber-100 text-amber-800",
    red: "bg-red-100 text-red-800",
    blue: "bg-brand-100 text-brand-700",
  };
  return <span className={cx("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export function Spinner({ label = "Chargement…" }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-10 text-slate-500" role="status">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-slate-300 border-t-brand-600" />
      {label}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-slate-500">{children}</p>;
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
  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[92dvh] w-full overflow-y-auto rounded-t-2xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-lg sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-brand-900">{title}</h2>
          <button type="button" onClick={onClose} className="h-10 w-10 rounded-full text-2xl leading-none text-slate-500 active:bg-slate-100" aria-label="Fermer">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

/* ---------- Notifications ---------- */
type Toast = { id: number; text: string; tone: "ok" | "error" };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === "error" ? 6000 : 2500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex flex-col items-center gap-2 px-4">
        {toasts.map((t) => (
          <div key={t.id} role="alert" className={cx("max-w-md rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg", t.tone === "error" ? "bg-red-600" : "bg-slate-900")}>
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
        <p className="mb-4">{req?.text}</p>
        <div className="grid grid-cols-2 gap-2">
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
        if (okText) toast(okText);
        return r;
      } catch (e) {
        console.error(e);
        toast(errorMessage(e), "error");
        return undefined;
      } finally {
        setBusy(false);
      }
    },
    [toast],
  );
  return { run, busy };
}

/** Choix segmenté (gros boutons tactiles). */
export function Segmented<T extends string>({ value, options, onChange, disabled }: { value: T | undefined; options: { value: T; label: string; tone?: string }[]; onChange: (v: T) => void; disabled?: boolean }) {
  return (
    <div className="flex gap-1.5">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          disabled={disabled}
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={cx(
            "min-h-11 flex-1 rounded-lg px-2 text-sm font-semibold ring-1 transition-colors disabled:opacity-60",
            value === o.value ? (o.tone ?? "bg-brand-700 text-white ring-brand-700") : "bg-white text-slate-700 ring-slate-300",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
