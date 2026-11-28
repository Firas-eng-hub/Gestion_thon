import { useState } from "react";
import type { Id } from "../../../convex/_generated/dataModel";
import { durationMinutes } from "../../../convex/lib/metrics";
import { Pencil, Plus } from "lucide-react";
import { Button, Empty, List } from "../../components/ui";
import { fmtInt } from "../../lib/format";
import { EntrySheet } from "./carton/EntrySheet";
import { MetricsCard } from "./MetricsCard";
import { RunPicker } from "./RunPicker";
import type { DayData, EntryData } from "./types";

const DECHETS = [
  ["CF", "dechetCF"],
  ["MC", "dechetMC"],
  ["DS", "dechetDS"],
  ["BE", "dechetBE"],
  ["BQ", "dechetBQ"],
] as const;

export function CartonTab({ data }: { data: DayData }) {
  const [runId, setRunId] = useState<Id<"articleRuns"> | undefined>(data.runs.at(-1)?._id);
  const [editing, setEditing] = useState<EntryData | "new" | null>(null);
  const current = data.runs.find((r) => r._id === runId) ?? data.runs.at(-1);

  if (data.runs.length === 0) return <Empty>Ajoutez d'abord un article dans l'onglet Articles</Empty>;
  if (!current) return null;

  return (
    <div className="space-y-4">
      <RunPicker runs={data.runs} value={current._id} onChange={setRunId} />
      <MetricsCard m={current.metrics} title={current.articleName} subtitle={`Lot ${current.lot}`} />
      {data.canEdit && (
        <Button block onClick={() => setEditing("new")}>
          <Plus size={18} strokeWidth={1.5} aria-hidden />
          Ajouter un chariot
        </Button>
      )}
      {current.entries.length === 0 ? (
        <Empty>Aucun chariot saisi pour cet article</Empty>
      ) : (
        <List>
          {current.entries.map((e) => {
            const dech = e.dechetCF + e.dechetMC + e.dechetDS + e.dechetBE + e.dechetBQ;
            return (
              <li key={e._id}>
                <button
                  type="button"
                  disabled={!data.canEdit}
                  onClick={() => setEditing(e)}
                  className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-raised/60 disabled:hover:bg-transparent"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-[15px] font-medium text-fg">Chariot {e.nChariot}</p>
                      <p className="font-mono text-xs text-fg3">
                        {e.hDebut}–{e.hFin} · {durationMinutes(e.hDebut, e.hFin)} min
                      </p>
                    </div>
                    <p className="mt-0.5 text-sm text-fg2">
                      {fmtInt(e.qCartons)} cartons · {fmtInt(e.nbBoites)} boîtes
                      {e.numPalette ? ` · palette ${e.numPalette}` : ""}
                    </p>
                    <p className="mt-0.5 font-mono text-xs text-fg3">
                      {dech > 0 ? (
                        <span className="text-bad">Déchets {dech} : {DECHETS.filter(([, k]) => e[k] > 0).map(([l, k]) => `${l} ${e[k]}`).join(" · ")}</span>
                      ) : (
                        "Aucun déchet"
                      )}
                    </p>
                  </div>
                  {data.canEdit && (
                    <span className="flex shrink-0 items-center gap-1 text-sm text-accent">
                      <Pencil size={16} strokeWidth={1.5} aria-hidden />
                      Modifier
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </List>
      )}
      {editing && (
        <EntrySheet run={current} dayDate={data.day.date} entry={editing === "new" ? null : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
