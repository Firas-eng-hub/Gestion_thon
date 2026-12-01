import { useRef } from "react";
import { cx, Field, Input } from "../../components/ui";
import type { LoginRole } from "./lastLogin";

/**
 * Champ identifiant de la connexion.
 * Chef : matricule, clavier numérique par défaut (bouton « abc » si le matricule contient des lettres).
 * Admin : e-mail ou matricule, clavier e-mail.
 * Matricule retenu sur ce téléphone : affiché en clair avec « Ce n'est pas vous ? ».
 */
export function IdentifierField({
  role,
  value,
  onChange,
  remembered,
  onForget,
  letters,
  onLetters,
  disabled,
}: {
  role: LoginRole;
  value: string;
  onChange: (v: string) => void;
  remembered: boolean;
  onForget: () => void;
  letters: boolean;
  onLetters: (v: boolean) => void;
  disabled?: boolean;
}) {
  const ref = useRef<HTMLInputElement>(null);

  if (remembered) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-[10px] bg-raised px-3 py-2.5">
        <div className="min-w-0">
          <p className="text-xs text-fg3">Matricule</p>
          <p className="truncate font-mono text-[15px] text-fg">{value}</p>
        </div>
        <button type="button" onClick={onForget} disabled={disabled} className="h-10 shrink-0 rounded-[10px] px-2 text-sm text-accent hover:underline">
          Ce n'est pas vous ?
        </button>
      </div>
    );
  }

  // Le clavier du téléphone ne change qu'au prochain focus : on le redonne au champ.
  function toggleKeyboard() {
    onLetters(!letters);
    ref.current?.blur();
    setTimeout(() => ref.current?.focus(), 50);
  }

  if (role === "admin") {
    return (
      <Field label="E-mail ou matricule">
        <Input id="username" name="username" type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} required disabled={disabled} />
      </Field>
    );
  }

  return (
    <Field label="Matricule">
      <div className="relative">
        <Input
          ref={ref}
          aria-label="Matricule"
          id="username"
          name="username"
          type="text"
          inputMode={letters ? "text" : "numeric"}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          required
          disabled={disabled}
          className={cx("pr-16", !letters && "font-mono")}
        />
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={toggleKeyboard}
          disabled={disabled}
          aria-label={letters ? "Clavier chiffres" : "Clavier avec lettres"}
          className="absolute right-1 top-1/2 h-10 min-w-12 -translate-y-1/2 rounded-lg px-2 font-mono text-xs text-fg3 transition-colors duration-150 hover:bg-raised hover:text-fg disabled:opacity-50"
        >
          {letters ? "123" : "abc"}
        </button>
      </div>
    </Field>
  );
}
