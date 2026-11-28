import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { ChevronRight, Plus, Search, Upload } from "lucide-react";
import { Badge, Button, Empty, Field, Input, List, PageTitle, Select, Sheet, Spinner, Textarea, useRunner, useToast } from "../../components/ui";

export function Operators() {
  const operators = useQuery(api.operators.list, { includeInactive: true });
  const lines = useQuery(api.referentiel.listLines);
  const [q, setQ] = useState("");
  const [lineFilter, setLineFilter] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<Doc<"operators"> | "new" | null>(null);
  const [importing, setImporting] = useState(false);

  if (operators === undefined || lines === undefined) return <Spinner />;
  const lineName = new Map(lines.map((l) => [l._id, `${l.site} / ${l.name}`]));
  const f = q.trim().toLowerCase();
  const shown = operators.filter(
    (o) =>
      (showInactive || o.active) &&
      (!lineFilter || (lineFilter === "none" ? !o.lineId : o.lineId === lineFilter)) &&
      (!f || o.fullName.toLowerCase().includes(f) || o.matricule.toLowerCase().includes(f)),
  );

  const activeCount = operators.filter((o) => o.active).length;
  return (
    <div>
      <PageTitle
        meta={`${activeCount} actifs`}
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            <Plus size={16} strokeWidth={1.5} aria-hidden />
            Ajouter
          </Button>
        }
      >
        Opérants
      </PageTitle>
      <div className="mb-4 space-y-3">
        <div className="relative">
          <Search size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg3" />
          <Input aria-label="Rechercher" placeholder="Nom ou matricule" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <Select aria-label="Ligne" value={lineFilter} onChange={(e) => setLineFilter(e.target.value)}>
              <option value="">Toutes les lignes</option>
              <option value="none">Sans ligne</option>
              {lines.map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
            </Select>
          </div>
          <Button variant="secondary" className="shrink-0" onClick={() => setImporting(true)}>
            <Upload size={16} strokeWidth={1.5} aria-hidden />
            Importer
          </Button>
        </div>
        <label className="flex items-center gap-2 text-sm text-fg2">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Afficher les opérants désactivés
        </label>
      </div>
      {shown.length === 0 ? (
        <Empty>Aucun opérant</Empty>
      ) : (
        <List>
          {shown.map((o) => (
            <li key={o._id}>
              <button type="button" onClick={() => setEditing(o)} className="flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150 hover:bg-raised/60">
                <span className="w-12 shrink-0 font-mono text-xs text-fg3">{o.matricule}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] text-fg">{o.fullName}</span>
                  <span className="block text-xs text-fg3">{o.lineId ? `Ligne ${lineName.get(o.lineId)}` : "Sans ligne"}</span>
                </span>
                {!o.active && <Badge tone="bad">Désactivé</Badge>}
                <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
              </button>
            </li>
          ))}
        </List>
      )}
      {editing && <OperatorSheet op={editing === "new" ? null : editing} lines={lines} onClose={() => setEditing(null)} />}
      {importing && <ImportSheet lines={lines} onClose={() => setImporting(false)} />}
    </div>
  );
}

function OperatorSheet({ op, lines, onClose }: { op: Doc<"operators"> | null; lines: Doc<"lines">[]; onClose: () => void }) {
  const save = useMutation(api.operators.save);
  const { run, busy } = useRunner();
  const [matricule, setMatricule] = useState(op?.matricule ?? "");
  const [fullName, setFullName] = useState(op?.fullName ?? "");
  const [lineId, setLineId] = useState<string>(op?.lineId ?? "");
  const [active, setActive] = useState(op?.active ?? true);

  async function submit() {
    const ok = await run(
      () => save({ operatorId: op?._id, matricule, fullName, lineId: (lineId || undefined) as Id<"lines"> | undefined, active }),
      op ? "Opérant modifié" : "Opérant ajouté",
    );
    if (ok !== undefined) onClose();
  }

  return (
    <Sheet open title={op ? "Modifier l'opérant" : "Nouvel opérant"} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Matricule"><Input inputMode="numeric" value={matricule} onChange={(e) => setMatricule(e.target.value)} /></Field>
        <Field label="Nom et prénom"><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
        <Field label="Ligne" hint="Changer la ligne mute l'opérant : il apparaîtra dans l'appel de la nouvelle ligne.">
          <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
            <option value="">— Sans ligne —</option>
            {lines.filter((l) => l.active || l._id === lineId).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
          </Select>
        </Field>
        {op && (
          <label className="flex min-h-12 items-center gap-3 rounded-[10px] border border-line px-3 py-2">
            <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--color-accent)]" checked={active} onChange={(e) => setActive(e.target.checked)} />
            <span className="text-sm text-fg">Actif <span className="text-fg3">· décocher le retire de l'appel, l'historique est conservé</span></span>
          </label>
        )}
        <Button block disabled={busy || !matricule.trim() || !fullName.trim()} onClick={() => void submit()}>Enregistrer</Button>
      </div>
    </Sheet>
  );
}

/** Import : une ligne par opérant, « matricule;nom prénom » (ou tabulation / virgule). */
function ImportSheet({ lines, onClose }: { lines: Doc<"lines">[]; onClose: () => void }) {
  const importMany = useMutation(api.operators.importMany);
  const toast = useToast();
  const { run, busy } = useRunner();
  const [text, setText] = useState("");
  const [lineId, setLineId] = useState("");
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^([^;,\t]+)[;,\t]\s*(.+)$/.exec(l) ?? /^(\S+)\s+(.+)$/.exec(l);
      return m ? { matricule: m[1].trim(), fullName: m[2].trim() } : null;
    });
  const valid = rows.filter((r): r is { matricule: string; fullName: string } => r !== null && !/^mat/i.test(r.matricule));
  const invalid = rows.length - valid.length;

  return (
    <Sheet open title="Importer des opérants" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-fg2">
          Collez une liste, par exemple depuis Excel, une ligne par opérant : <code className="font-mono text-fg">matricule;nom prénom</code>. Les matricules existants sont mis à jour.
        </p>
        <Textarea rows={8} className="font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={"6083;Fathia Dhahri\n6501;Lamia Jlassi"} />
        <Field label="Ligne des opérants importés">
          <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
            <option value="">— Sans ligne —</option>
            {lines.filter((l) => l.active).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
          </Select>
        </Field>
        <p className="font-mono text-sm text-fg2">{valid.length} reconnu(s){invalid > 0 ? ` · ${invalid} ignorée(s)` : ""}</p>
        <Button
          block
          disabled={busy || valid.length === 0}
          onClick={async () => {
            const r = await run(() => importMany({ rows: valid, lineId: (lineId || undefined) as Id<"lines"> | undefined }));
            if (r) {
              toast(`${r.created} créé(s), ${r.updated} mis à jour.`);
              onClose();
            }
          }}
        >
          Importer
        </Button>
      </div>
    </Sheet>
  );
}
