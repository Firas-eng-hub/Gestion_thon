import { useState } from "react";
import { useMutation } from "convex/react";
import { FileUp } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { Button, Field, Select, Sheet, Textarea, useRunner, useToast } from "../../../components/ui";
import { parseOperators } from "./parseOperators";

/** Import : liste copiée depuis Excel (ou fichier CSV / texte), voir parseOperators. */
export function ImportSheet({ lines, onClose }: { lines: Doc<"lines">[]; onClose: () => void }) {
  const importMany = useMutation(api.operators.importMany);
  const toast = useToast();
  const { run, busy } = useRunner();
  const [text, setText] = useState("");
  const [lineId, setLineId] = useState(() => {
    const active = lines.filter((l) => l.active);
    return active.length === 1 ? active[0]._id : "";
  });
  const { rows, rejected, duplicates } = parseOperators(text);

  return (
    <Sheet open title="Importer des opérants" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-fg2">
          Dans Excel, sélectionnez les colonnes (avec la ligne d'en-tête si vous voulez), copiez, puis collez ici. Il faut au moins le matricule et le nom, dans n'importe quel ordre. Les matricules existants sont mis à jour.
        </p>
        <Textarea rows={8} className="font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={"Matricule\tNom\tPrénom\n6083\tDhahri\tFathia\n6501\tJlassi\tLamia"} />
        <label className="flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-line px-3 text-center text-sm text-fg2 hover:bg-raised">
          <FileUp size={16} strokeWidth={1.5} aria-hidden />
          Ou choisir un fichier CSV (Excel : Enregistrer sous → CSV)
          <input
            type="file"
            accept=".csv,.txt,text/csv,text/plain"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              if (f) setText(await f.text());
            }}
          />
        </label>
        <Field label="Ligne des opérants importés">
          <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
            <option value="">— Sans ligne —</option>
            {lines.filter((l) => l.active).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
          </Select>
        </Field>
        <p className="font-mono text-sm text-fg2">
          {rows.length} opérant(s) reconnu(s)
          {duplicates > 0 ? ` · ${duplicates} matricule(s) en double (dernier gardé)` : ""}
          {rejected.length > 0 ? <span className="text-warn"> · {rejected.length} ligne(s) refusée(s)</span> : null}
        </p>
        {rejected.length > 0 && (
          <ul className="max-h-40 space-y-1 overflow-y-auto rounded-[10px] bg-raised p-3 text-xs text-fg2">
            {rejected.map((r) => (
              <li key={r.line}>
                <span className="font-mono text-fg3">Ligne {r.line}</span> · {r.reason} : <span className="font-mono">{r.text.slice(0, 60)}</span>
              </li>
            ))}
          </ul>
        )}
        <Button
          block
          disabled={busy || rows.length === 0}
          onClick={async () => {
            const r = await run(() => importMany({ rows, lineId: (lineId || undefined) as Id<"lines"> | undefined }));
            if (r) {
              toast(`${r.created} créé(s), ${r.updated} mis à jour${r.ignored ? `, ${r.ignored} ignoré(s)` : ""}.`);
              onClose();
            }
          }}
        >
          {rows.length > 0 ? `Importer ${rows.length} opérant(s)` : "Importer"}
        </Button>
      </div>
    </Sheet>
  );
}
