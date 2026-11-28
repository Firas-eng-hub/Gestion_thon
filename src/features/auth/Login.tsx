import { useState, type FormEvent } from "react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import { Button, Field, Input } from "../../components/ui";
import { LogoMark } from "../../components/Logo";

const MESSAGES: Record<string, string> = {
  USER_NOT_FOUND: "Matricule ou mot de passe incorrect.",
  INVALID_CREDENTIALS: "Matricule ou mot de passe incorrect.",
  RATE_LIMITED: "Trop d'essais. Patientez une minute puis réessayez.",
  PASSWORD_TOO_SHORT: "Matricule ou mot de passe incorrect.",
};

export function Login() {
  const { signIn, pending } = useSignInWithUsernamePassword(api.auth);
  const [matricule, setMatricule] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await signIn({ username: matricule.trim(), password });
    if (res.status !== "complete") {
      const code = res.userError.error;
      if (code === "OTHER_ERROR") {
        const cause = (res.userError as { cause?: unknown }).cause;
        const msg = cause instanceof ConvexError && typeof cause.data === "string" ? cause.data : "Connexion impossible. Vérifiez le réseau.";
        setError(msg);
      } else setError(MESSAGES[code] ?? "Connexion impossible.");
    }
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-4 py-12">
      <div className="w-full max-w-sm animate-rise">
        <div className="mb-8 flex items-center gap-3">
          <LogoMark size={40} />
          <div>
            <p className="text-lg font-medium leading-6 text-fg">Gestion Thon</p>
            <p className="text-sm text-fg3">Atelier emballage · BK Food</p>
          </div>
        </div>
        <form onSubmit={onSubmit} className="space-y-4 rounded-2xl border border-line bg-card p-6">
          <h1 className="text-xl font-medium text-fg">Connexion</h1>
          <Field label="Matricule">
            <Input id="username" name="username" autoComplete="username" autoCapitalize="none" value={matricule} onChange={(e) => setMatricule(e.target.value)} required disabled={pending} />
          </Field>
          <Field label="Mot de passe">
            <Input id="password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={pending} />
          </Field>
          {error && <p role="alert" className="rounded-[10px] bg-bad/10 px-3 py-2.5 text-sm text-bad">{error}</p>}
          <Button type="submit" block disabled={pending}>
            {pending ? "Connexion…" : "Se connecter"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-fg3">Pas de compte ? Demandez-le à l'administrateur</p>
      </div>
    </div>
  );
}
