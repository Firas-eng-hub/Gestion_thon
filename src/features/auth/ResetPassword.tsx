import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { useCompletePasswordRecovery } from "@convex-dev/auth/methods/email-password/react";
import { api } from "../../../convex/_generated/api";
import { Button, Field, PasswordInput, Spinner } from "../../components/ui";
import { AuthCard, AuthError } from "./AuthCard";
import { authMessage } from "./messages";

/** Page du lien « Mot de passe oublié » (/nouveau-mot-de-passe?code=…). */
export function ResetPassword() {
  const [params] = useSearchParams();
  const state = useCompletePasswordRecovery(api.auth, { emailCode: params.get("code") ?? "" });
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const back = <Link to="/" className="text-accent hover:underline">Retour à la connexion</Link>;

  if (state.status === "loading" || state.status === "complete") return <Spinner />;
  if (state.status === "error") {
    return (
      <AuthCard footer={back}>
        <h1 className="font-serif text-xl font-medium text-fg">Lien inutilisable</h1>
        <AuthError>{authMessage(state.userError)}</AuthError>
      </AuthCard>
    );
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (state.status !== "ready") return;
    setError(null);
    const res = await state.completePasswordRecovery({ newPassword: password });
    if (res.status === "error") setError(authMessage(res.userError));
  }

  return (
    <AuthCard footer={back}>
      <form onSubmit={onSubmit} className="space-y-4">
        <h1 className="font-serif text-xl font-medium text-fg">Nouveau mot de passe</h1>
        <Field label="Nouveau mot de passe" hint="8 caractères minimum">
          <PasswordInput autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} disabled={state.pending} />
        </Field>
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" block disabled={state.pending}>
          {state.pending ? "Enregistrement…" : "Enregistrer et se connecter"}
        </Button>
      </form>
    </AuthCard>
  );
}
