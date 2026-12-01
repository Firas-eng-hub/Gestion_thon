import { useState, type FormEvent, type KeyboardEvent } from "react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { useSignInWithEmailPassword } from "@convex-dev/auth/methods/email-password/react";
import { ArrowBigUp, WifiOff } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button, Field, PasswordInput, Segmented } from "../../components/ui";
import { useDisconnected } from "../../lib/useConnection";
import { AuthCard, AuthError } from "./AuthCard";
import { IdentifierField } from "./IdentifierField";
import { readLastLogin, saveLastLogin, type LoginRole } from "./lastLogin";
import { authMessage } from "./messages";

const OFFLINE = "Pas de connexion internet. Vérifiez le Wi-Fi ou les données mobiles, puis réessayez.";

/** Connexion. Chef : matricule. Admin : e-mail ou matricule. Le profil et le matricule du chef sont retenus. */
export function SignIn({ onForgot }: { onForgot: () => void }) {
  const byUsername = useSignInWithUsernamePassword(api.auth);
  const byEmail = useSignInWithEmailPassword(api.auth);
  const [saved] = useState(readLastLogin);
  const [role, setRole] = useState<LoginRole>(saved.role);
  const [identifier, setIdentifier] = useState(saved.role === "chef" ? (saved.matricule ?? "") : "");
  const [remembered, setRemembered] = useState(saved.role === "chef" && !!saved.matricule);
  const [letters, setLetters] = useState(/\D/.test(saved.matricule ?? ""));
  const [password, setPassword] = useState("");
  const [caps, setCaps] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offline = useDisconnected();
  const pending = byUsername.pending || byEmail.pending;

  function chooseRole(r: LoginRole) {
    setRole(r);
    setError(null);
    const keep = r === "chef" && !!saved.matricule;
    setIdentifier(keep ? saved.matricule! : "");
    setRemembered(keep);
  }

  function forget() {
    setRemembered(false);
    setIdentifier("");
    saveLastLogin({ role: "chef" });
  }

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => setCaps(e.getModifierState?.("CapsLock") ?? false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!navigator.onLine) return setError(OFFLINE);
    const id = identifier.trim();
    const res =
      role === "admin" && id.includes("@")
        ? await byEmail.signIn({ email: id, password })
        : await byUsername.signIn({ username: id, password });
    if (res.status === "complete") return saveLastLogin({ role, matricule: role === "chef" ? id : undefined });
    const err = res.userError;
    if (!navigator.onLine) return setError(OFFLINE);
    // Pas d'indice sur la longueur du mot de passe à la connexion.
    setError(err.error === "PASSWORD_TOO_SHORT" || err.error === "PASSWORD_TOO_LONG" ? authMessage({ error: "INVALID_CREDENTIALS" }) : authMessage(err));
  }

  return (
    <AuthCard footer={role === "chef" ? "Pas de compte ou mot de passe oublié ? Demandez-le à l'administrateur." : "Pas de compte ? Demandez-le à l'administrateur."}>
      <form onSubmit={onSubmit} className="space-y-4">
        <h1 className="font-serif text-xl font-medium text-fg">Connexion</h1>
        <Segmented<LoginRole>
          label="Profil"
          value={role}
          onChange={chooseRole}
          disabled={pending}
          options={[
            { value: "chef", label: "Chef de ligne" },
            { value: "admin", label: "Administrateur" },
          ]}
        />
        {offline && (
          <p role="status" className="flex items-start gap-2 rounded-[10px] bg-warn/10 px-3 py-2.5 text-sm text-warn">
            <WifiOff size={16} strokeWidth={1.5} aria-hidden className="mt-0.5 shrink-0" />
            Pas de connexion internet pour le moment.
          </p>
        )}
        <IdentifierField
          role={role}
          value={identifier}
          onChange={setIdentifier}
          remembered={remembered}
          onForget={forget}
          letters={letters}
          onLetters={setLetters}
          disabled={pending}
        />
        <Field label="Mot de passe">
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            autoFocus={remembered}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={onKey}
            onKeyUp={onKey}
            onBlur={() => setCaps(false)}
            required
            disabled={pending}
          />
        </Field>
        {caps && (
          <p className="-mt-2 flex items-center gap-1.5 text-xs text-warn">
            <ArrowBigUp size={16} strokeWidth={1.5} aria-hidden /> Majuscules activées
          </p>
        )}
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" block disabled={pending}>
          {pending && <span aria-hidden className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />}
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
        {role === "admin" && (
          <button type="button" onClick={onForgot} className="block h-10 w-full text-center text-sm text-accent hover:underline">
            Mot de passe oublié
          </button>
        )}
      </form>
    </AuthCard>
  );
}
