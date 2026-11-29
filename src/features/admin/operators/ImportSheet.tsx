import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { Button, Field, Select, Sheet, Textarea, useRunner, useToast } from "../../../components/ui";

/** Import : une ligne par opérant, « matricule;nom prénom » (ou tabulation / virgule). */
export function ImportSheet({ lines, onClose }: { lines: Doc<"lines">[]; onClose: () => void }) {
  const importMany = useMutation(api.operators.importMany);
  const toast = useToast();
  const { run, busy } = useRunner();
  const [text, setText] = useState("");
  const [lineId, setLineId] = useState(() => {
    const active = lines.filter((l) => l.active);
    return active.length === 1 ? active[0]._id : "";
  });
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const m = /^([^;,\t]+)[;,\t]\s*(.+)$/.exec(l) ?? /^(\S+)\s+(.+)$/.exec(l);
      return m ? { matricule: m[1].trim(), fullName: m[2].trim() } : null;
    });
  const valid = rows.filter((r): r is { matricule: string; fullName: string } => r !== null && /^\d+$/.test(r.matricule));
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
              toast(`${r.created} créé(s), ${r.updated} mis à jour${r.ignored ? `, ${r.ignored} ignoré(s) (matricule non numérique)` : ""}.`);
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
