import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { ChevronRight, Plus, Search, Upload, X } from "lucide-react";
import { Badge, Button, Empty, Input, List, PageTitle, Select } from "../../components/ui";
import { ListSkeleton } from "../../components/Skeleton";
import { WEEKDAYS } from "../../../convex/lib/attendance";
import { OperatorSheet } from "./operators/OperatorSheet";
import { ImportSheet } from "./operators/ImportSheet";

/** Minuscules sans accents : « Hédi » se trouve en tapant « hedi ». */
const fold = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function Operators() {
  const operators = useQuery(api.operators.list, { includeInactive: true });
  const lines = useQuery(api.referentiel.listLines);
  const [q, setQ] = useState("");
  const [lineFilter, setLineFilter] = useState("");
  const [siteFilter, setSiteFilter] = useState("");
  const [showInactive, setShowInactive] = useState(false);
  const [editing, setEditing] = useState<Doc<"operators"> | "new" | null>(null);
  const [importing, setImporting] = useState(false);

  if (operators === undefined || lines === undefined) return <ListSkeleton rows={8} />;
  const lineName = new Map(lines.map((l) => [l._id, `${l.site} / ${l.name}`]));
  const f = fold(q.trim());
  const sites = [...new Set(operators.map((o) => o.site).filter((s) => s !== undefined && s !== ""))].sort();
  const shown = operators.filter(
    (o) =>
      (showInactive || o.active) &&
      (!lineFilter || (lineFilter === "none" ? !o.lineId : o.lineId === lineFilter)) &&
      (!siteFilter || String(o.site ?? "") === siteFilter) &&
      (!f || fold(o.fullName).includes(f) || fold(o.matricule).startsWith(f)),
  );
  const filtered = !!(f || lineFilter || siteFilter || showInactive);
  const clear = () => {
    setQ("");
    setLineFilter("");
    setSiteFilter("");
    setShowInactive(false);
  };

  const activeCount = operators.filter((o) => o.active).length;
  return (
    <div>
      <PageTitle
        meta={`${activeCount} actifs`}
        action={
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" onClick={() => setImporting(true)}>
              <Upload size={16} strokeWidth={1.5} aria-hidden />
              Importer
            </Button>
            <Button size="sm" onClick={() => setEditing("new")}>
              <Plus size={16} strokeWidth={1.5} aria-hidden />
              Ajouter
            </Button>
          </div>
        }
      >
        Opérants
      </PageTitle>
      <div className="mb-4 space-y-3">
        <div className="relative">
          <Search size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg3" />
          <Input type="search" enterKeyHint="search" aria-label="Rechercher" placeholder="Nom ou matricule" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9 pr-11 [&::-webkit-search-cancel-button]:appearance-none" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Effacer la recherche" className="absolute right-1 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-fg3 transition-colors duration-150 hover:text-fg">
              <X size={16} strokeWidth={1.5} aria-hidden />
            </button>
          )}
        </div>
        <div className="flex gap-2">
          <div className="flex-1">
            <Select aria-label="Ligne" value={lineFilter} onChange={(e) => setLineFilter(e.target.value)}>
              <option value="">Toutes les lignes</option>
              <option value="none">Sans ligne</option>
              {lines.map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
            </Select>
          </div>
          {sites.length > 1 && (
            <div className="w-32 shrink-0">
              <Select aria-label="Site" value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)}>
                <option value="">Tous sites</option>
                {sites.map((s) => <option key={String(s)} value={String(s)}>Site {String(s)}</option>)}
              </Select>
            </div>
          )}
        </div>
        <label className="flex items-center gap-2 text-sm text-fg2">
          <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Afficher les opérants désactivés
        </label>
        <div className="flex min-h-8 items-center justify-between text-sm">
          <p className="text-fg3" aria-live="polite">
            <span className="font-mono text-fg">{shown.length}</span> opérant(s){filtered ? " trouvé(s)" : ""}
          </p>
          {filtered && (
            <button type="button" onClick={clear} className="h-8 rounded-[10px] px-2 text-accent hover:underline">
              Effacer les filtres
            </button>
          )}
        </div>
      </div>
      {shown.length === 0 ? (
        <Empty>{filtered ? "Aucun opérant ne correspond à ces filtres" : "Aucun opérant. Ajoutez-en un ou importez une liste."}</Empty>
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
