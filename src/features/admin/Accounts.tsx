import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { Badge, Button, Field, Input, PageTitle, Segmented, Select, Sheet, Spinner, useRunner } from "../../components/ui";

type Account = Doc<"users"> & { line: Doc<"lines"> | null };

export function Accounts() {
  const accounts = useQuery(api.users.listAccounts);
  const lines = useQuery(api.referentiel.listLines);
  const me = useQuery(api.users.me);
  const [editing, setEditing] = useState<Account | "new" | null>(null);
  if (accounts === undefined || lines === undefined) return <Spinner />;
  const sorted = [...accounts].sort((a, b) => a.role.localeCompare(b.role) || a.fullName.localeCompare(b.fullName, "fr"));

  return (
    <div>
      <PageTitle action={<Button onClick={() => setEditing("new")}>+ Créer</Button>}>Comptes</PageTitle>
      <p className="mb-3 text-sm text-slate-600">Chefs de ligne et administrateurs. Les opérants n'ont pas de compte.</p>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {sorted.map((a) => (
          <li key={a._id}>
            <button type="button" onClick={() => setEditing(a)} className="flex min-h-14 w-full items-center justify-between gap-2 px-3 py-2 text-left active:bg-slate-50">
              <div>
                <p className="font-semibold">{a.fullName}{a._id === me?._id ? " (vous)" : ""}</p>
                <p className="text-xs text-slate-500">
                  Matricule {a.matricule}
                  {a.line ? ` · Ligne ${a.line.site} / ${a.line.name}` : ""}
                </p>
              </div>
              <div className="flex gap-1">
                <Badge tone={a.role === "admin" ? "blue" : "slate"}>{a.role === "admin" ? "Admin" : "Chef"}</Badge>
                {!a.active && <Badge tone="red">Désactivé</Badge>}
              </div>
            </button>
          </li>
        ))}
      </ul>
      {editing && <AccountSheet account={editing === "new" ? null : editing} lines={lines} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AccountSheet({ account, lines, onClose }: { account: Account | null; lines: Doc<"lines">[]; onClose: () => void }) {
  const create = useMutation(api.users.createAccount);
  const update = useMutation(api.users.updateAccount);
  const reset = useMutation(api.users.resetPassword);
  const { run, busy } = useRunner();
  const [role, setRole] = useState<"chef" | "admin">(account?.role ?? "chef");
  const [matricule, setMatricule] = useState(account?.matricule ?? "");
  const [fullName, setFullName] = useState(account?.fullName ?? "");
  const [lineId, setLineId] = useState<string>(account?.lineId ?? "");
  const [active, setActive] = useState(account?.active ?? true);
  const [password, setPassword] = useState("");
  const line = (lineId || undefined) as Id<"lines"> | undefined;

  async function submit() {
    if (account) {
      const ok = await run(() => update({ userId: account._id, fullName, lineId: line, active }), "Compte modifié");
      if (ok !== undefined) onClose();
    } else {
      const ok = await run(() => create({ role, matricule, fullName, lineId: line, password }), "Compte créé");
      if (ok) onClose();
    }
  }

  return (
    <Sheet open title={account ? "Modifier le compte" : "Nouveau compte"} onClose={onClose}>
      <div className="space-y-4">
        {!account && (
          <Segmented<"chef" | "admin">
            value={role}
            onChange={setRole}
            options={[
              { value: "chef", label: "Chef de ligne" },
              { value: "admin", label: "Administrateur" },
            ]}
          />
        )}
        <Field label="Matricule (identifiant de connexion)">
          <Input value={matricule} disabled={!!account} autoCapitalize="none" onChange={(e) => setMatricule(e.target.value)} />
        </Field>
        <Field label="Nom et prénom"><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
        <Field label={role === "chef" ? "Ligne (obligatoire)" : "Ligne (facultatif)"}>
          <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
            <option value="">— Aucune —</option>
            {lines.filter((l) => l.active || l._id === lineId).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
          </Select>
        </Field>
        {!account && (
          <Field label="Mot de passe initial" hint="8 caractères minimum. Communiquez-le à la personne.">
            <Input type="text" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        {account && (
          <label className="flex min-h-12 items-center gap-3 rounded-xl bg-slate-50 px-3 ring-1 ring-slate-200">
            <input type="checkbox" className="h-6 w-6" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span>Compte actif (décocher déconnecte immédiatement la personne)</span>
          </label>
        )}
        <Button block disabled={busy || !fullName.trim() || (!account && (!matricule.trim() || password.length < 8))} onClick={() => void submit()}>
          Enregistrer
        </Button>
        {account && (
          <div className="space-y-2 border-t border-slate-200 pt-4">
            <Field label="Nouveau mot de passe" hint="Déconnecte la personne de tous ses appareils.">
              <Input type="text" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
            </Field>
            <Button
              block
              variant="secondary"
              disabled={busy || password.length < 8}
              onClick={async () => {
                const ok = await run(() => reset({ userId: account._id, password }), "Mot de passe réinitialisé");
                if (ok !== undefined) setPassword("");
              }}
            >
              Réinitialiser le mot de passe
            </Button>
          </div>
        )}
      </div>
    </Sheet>
  );
}
