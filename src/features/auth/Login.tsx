import { useState, type FormEvent } from "react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import { Button, Field, Input } from "../../components/ui";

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
    <div className="flex min-h-dvh flex-col items-center justify-center bg-brand-700 px-4">
      <div className="mb-8 text-center text-white">
        <img src="/pwa-192x192.png" alt="" className="mx-auto mb-3 h-16 w-16 rounded-2xl bg-white p-2" />
        <h1 className="text-2xl font-bold">Gestion Thon</h1>
        <p className="text-brand-100">Atelier emballage</p>
      </div>
      <form onSubmit={onSubmit} className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-5 shadow-xl">
        <Field label="Matricule">
          <Input id="username" name="username" autoComplete="username" autoCapitalize="none" value={matricule} onChange={(e) => setMatricule(e.target.value)} required disabled={pending} />
        </Field>
        <Field label="Mot de passe">
          <Input id="password" name="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={pending} />
        </Field>
        {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <Button type="submit" block disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
        <p className="text-center text-xs text-slate-500">Pas de compte ? Demandez-le à l'administrateur.</p>
      </form>
    </div>
  );
}
