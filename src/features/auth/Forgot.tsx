import { useState, type FormEvent } from "react";
import { useStartPasswordRecovery } from "@convex-dev/auth/methods/email-password/react";
import { api } from "../../../convex/_generated/api";
import { Button, Field, Input } from "../../components/ui";
import { AuthCard, AuthError } from "./AuthCard";
import { authMessage } from "./messages";

/** « Mot de passe oublié » : lien envoyé par e-mail, administrateur seulement. */
export function Forgot({ onBack }: { onBack: () => void }) {
  const { startPasswordRecovery, pending } = useStartPasswordRecovery(api.auth);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await startPasswordRecovery({ email: email.trim() });
    if (res.success) setSentTo(res.sentTo);
    else setError(authMessage(res.userError));
  }

  const back = (
    <button type="button" onClick={onBack} className="text-accent hover:underline">
      Retour à la connexion
    </button>
  );

  if (sentTo) {
    return (
      <AuthCard footer={back}>
        <h1 className="font-serif text-xl font-medium text-fg">Vérifiez vos e-mails</h1>
        <p className="text-sm text-fg2">
          Un lien a été envoyé à <span className="font-medium text-fg">{sentTo}</span>. Il est valable 10 minutes. Ouvrez-le sur cet appareil, dans ce navigateur.
        </p>
      </AuthCard>
    );
  }

  return (
    <AuthCard footer={back}>
      <form onSubmit={onSubmit} className="space-y-4">
        <h1 className="font-serif text-xl font-medium text-fg">Mot de passe oublié</h1>
        <p className="text-sm text-fg2">Réservé à l'administrateur. Les chefs de ligne demandent un nouveau mot de passe à l'administrateur.</p>
        <Field label="E-mail">
          <Input type="email" autoComplete="email" autoCapitalize="none" value={email} onChange={(e) => setEmail(e.target.value)} required disabled={pending} />
        </Field>
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" block disabled={pending}>
          {pending ? "Envoi…" : "Recevoir un lien"}
        </Button>
      </form>
    </AuthCard>
  );
}
