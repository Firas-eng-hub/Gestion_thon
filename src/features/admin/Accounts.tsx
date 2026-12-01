import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { ChevronRight, Plus } from "lucide-react";
import { Badge, Button, Field, Input, List, PageTitle, Segmented, Select, Sheet, useRunner } from "../../components/ui";
import { ListSkeleton } from "../../components/Skeleton";

type Account = Doc<"users"> & { line: Doc<"lines"> | null };

export function Accounts() {
  const accounts = useQuery(api.users.listAccounts);
  const lines = useQuery(api.referentiel.listLines);
  const me = useQuery(api.users.me);
  const [editing, setEditing] = useState<Account | "new" | null>(null);
  if (accounts === undefined || lines === undefined) return <ListSkeleton rows={4} filters={false} />;
  const sorted = [...accounts].sort((a, b) => a.role.localeCompare(b.role) || a.fullName.localeCompare(b.fullName, "fr"));

  return (
    <div>
      <PageTitle
        meta="Chefs de ligne et administrateurs. Les opérants n'ont pas de compte"
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus size={16} strokeWidth={1.5} aria-hidden />
            Créer
          </Button>
        }
      >
        Comptes
      </PageTitle>
      <List>
        {sorted.map((a) => (
          <li key={a._id}>
            <button type="button" onClick={() => setEditing(a)} className="flex min-h-16 w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-raised/60">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-medium text-fg">
                  {a.fullName}
                  {a._id === me?._id && <span className="font-normal text-fg3"> · vous</span>}
                </span>
                <span className="block truncate text-xs text-fg3">
                  <span className="font-mono">{a.matricule}</span>
                  {a.line ? ` · Ligne ${a.line.site} / ${a.line.name}` : ""}
                </span>
              </span>
              {!a.active && <Badge tone="bad">Désactivé</Badge>}
              <Badge tone={a.role === "admin" ? "accent" : "neutral"}>{a.role === "admin" ? "Admin" : "Chef"}</Badge>
              <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
            </button>
          </li>
        ))}
      </List>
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
          <Field label="Mot de passe initial" hint="8 caractères minimum, à communiquer à la personne">
            <Input type="text" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
          </Field>
        )}
        {account && (
          <label className="flex min-h-12 items-center gap-3 rounded-[10px] border border-line px-3 py-2">
            <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--color-accent)]" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span className="text-sm text-fg">Compte actif <span className="text-fg3">· décocher déconnecte immédiatement la personne</span></span>
          </label>
        )}
        <Button block disabled={busy || !fullName.trim() || (!account && (!matricule.trim() || password.length < 8))} onClick={() => void submit()}>
          Enregistrer
        </Button>
        {account && (
          <div className="space-y-3 border-t border-line pt-5">
            <Field label="Nouveau mot de passe" hint="Déconnecte la personne de tous ses appareils">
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
