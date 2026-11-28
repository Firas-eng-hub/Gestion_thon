import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { useQuery } from "convex/react";
import { useCompleteChangeEmail, useStartChangeEmail } from "@convex-dev/auth/methods/email-password/react";
import { Mail } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button, Field, Input, PasswordInput, Sheet, Spinner } from "../../components/ui";
import { authMessage } from "../auth/messages";

/** Réglages : l'e-mail de connexion de l'admin, confirmé par un lien (Resend). */
export function AdminEmail() {
  const email = useQuery(api.users.myEmail);
  const { startChangeEmail, pending } = useStartChangeEmail(api.auth);
  const [open, setOpen] = useState(false);
  const [newEmail, setNewEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function close() {
    setOpen(false);
    setNewEmail("");
    setPassword("");
    setError(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const res = await startChangeEmail({ newEmail: newEmail.trim(), currentPassword: password });
    if (res.success) {
      setSentTo(newEmail.trim());
      close();
    } else setError(authMessage(res.userError));
  }

  return (
    <section>
      <h2 className="mb-3 text-base font-medium text-fg">E-mail de connexion</h2>
      <div className="flex items-center gap-4 rounded-[14px] border border-line bg-card p-4">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-raised text-fg2">
          <Mail size={18} strokeWidth={1.5} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          {email === undefined ? (
            <span className="block text-sm text-fg3">Chargement…</span>
          ) : email ? (
            <>
              <span className="block truncate font-mono text-[15px] text-fg">{email}</span>
              <span className="block text-sm text-fg2">Connexion et mot de passe oublié</span>
            </>
          ) : (
            <>
              <span className="block text-[15px] font-medium text-fg">Aucun e-mail</span>
              <span className="block text-sm text-fg2">Ajoutez-en un pour vous connecter avec et récupérer votre mot de passe</span>
            </>
          )}
        </span>
        <Button size="sm" variant="secondary" onClick={() => setOpen(true)}>
          {email ? "Changer" : "Ajouter"}
        </Button>
      </div>
      {sentTo && (
        <p className="mt-3 rounded-[10px] bg-accent-soft px-3 py-2.5 text-sm text-fg2">
          Lien de confirmation envoyé à <span className="font-medium text-fg">{sentTo}</span>. Ouvrez-le sur cet appareil, dans ce navigateur.
        </p>
      )}
      <Sheet open={open} title={email ? "Changer d'e-mail" : "Ajouter un e-mail"} onClose={close}>
        <form onSubmit={onSubmit} className="space-y-4">
          <Field label="E-mail">
            <Input type="email" autoComplete="email" autoCapitalize="none" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} required disabled={pending} />
          </Field>
          <Field label="Mot de passe actuel" hint="Pour confirmer que c'est bien vous">
            <PasswordInput autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required disabled={pending} />
          </Field>
          {error && <p role="alert" className="rounded-[10px] bg-bad/10 px-3 py-2.5 text-sm text-bad">{error}</p>}
          <Button type="submit" block disabled={pending}>
            {pending ? "Envoi…" : "Envoyer le lien de confirmation"}
          </Button>
        </form>
      </Sheet>
    </section>
  );
}

/** Page du lien de confirmation d'e-mail (/confirmer-email?code=…). */
export function ConfirmEmail() {
  const [params] = useSearchParams();
  const state = useCompleteChangeEmail(api.auth, { emailCode: params.get("code") ?? "" });
  if (state.status === "loading") return <Spinner />;
  return (
    <div className="mx-auto max-w-sm space-y-4 py-8 text-center">
      {state.status === "complete" ? (
        <p className="text-[15px] text-fg">E-mail confirmé. Vous pouvez maintenant vous connecter avec.</p>
      ) : (
        <p role="alert" className="rounded-[10px] bg-bad/10 px-3 py-2.5 text-sm text-bad">{authMessage(state.userError)}</p>
      )}
      <Link to="/admin/plus" className="text-sm text-accent hover:underline">Retour aux réglages</Link>
    </div>
  );
}
