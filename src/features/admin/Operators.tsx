import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { ChevronRight, Plus, Search, Upload } from "lucide-react";
import { Badge, Button, Empty, Input, List, PageTitle, Select, Spinner } from "../../components/ui";
import { WEEKDAYS } from "../../../convex/lib/attendance";
import { OperatorSheet } from "./operators/OperatorSheet";
import { ImportSheet } from "./operators/ImportSheet";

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
                  <span className="block text-xs text-fg3">
                    {[
                      o.site ? `Site ${o.site}` : null,
                      o.lineId ? `Ligne ${lineName.get(o.lineId)}` : "Sans ligne",
                      o.dayOff !== undefined ? `Congé le ${WEEKDAYS[o.dayOff].toLowerCase()}` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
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
