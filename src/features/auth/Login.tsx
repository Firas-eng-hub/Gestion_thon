import { useState, type FormEvent } from "react";
import { useSignInWithUsernamePassword } from "@convex-dev/auth/methods/username-password/react";
import { useSignInWithEmailPassword, useStartPasswordRecovery } from "@convex-dev/auth/methods/email-password/react";
import { api } from "../../../convex/_generated/api";
import { Button, Field, Input, PasswordInput } from "../../components/ui";
import { AuthCard, AuthError } from "./AuthCard";
import { authMessage } from "./messages";

export function Login() {
  const [mode, setMode] = useState<"login" | "forgot">("login");
  return mode === "login" ? <SignIn onForgot={() => setMode("forgot")} /> : <Forgot onBack={() => setMode("login")} />;
}

/** Chef : matricule. Admin : e-mail (ou matricule). */
function SignIn({ onForgot }: { onForgot: () => void }) {
  const byUsername = useSignInWithUsernamePassword(api.auth);
  const byEmail = useSignInWithEmailPassword(api.auth);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const pending = byUsername.pending || byEmail.pending;

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const id = identifier.trim();
    const res = id.includes("@")
      ? await byEmail.signIn({ email: id, password })
      : await byUsername.signIn({ username: id, password });
    if (res.status !== "complete") {
      const err = res.userError;
      // Pas d'indice sur la longueur du mot de passe à la connexion.
      setError(err.error === "PASSWORD_TOO_SHORT" || err.error === "PASSWORD_TOO_LONG" ? authMessage({ error: "INVALID_CREDENTIALS" }) : authMessage(err));
    }
  }

  return (
    <AuthCard footer="Pas de compte ? Demandez-le à l'administrateur">
      <form onSubmit={onSubmit} className="space-y-4">
        <h1 className="font-serif text-xl font-medium text-fg">Connexion</h1>
        <Field label="Matricule ou e-mail" hint="Chef de ligne : matricule. Administrateur : e-mail">
          <Input id="username" name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} value={identifier} onChange={(e) => setIdentifier(e.target.value)} required disabled={pending} />
        </Field>
        <Field label="Mot de passe">
          <PasswordInput id="password" name="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={pending} />
        </Field>
        {error && <AuthError>{error}</AuthError>}
        <Button type="submit" block disabled={pending}>
          {pending ? "Connexion…" : "Se connecter"}
        </Button>
        <button type="button" onClick={onForgot} className="block w-full text-center text-sm text-accent hover:underline">
          Mot de passe oublié
        </button>
      </form>
    </AuthCard>
  );
}

function Forgot({ onBack }: { onBack: () => void }) {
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
