import { useState } from "react";
import { Pencil, Plus } from "lucide-react";
import { durationMinutes } from "../../../../convex/lib/metrics";
import { Button } from "../../../components/ui";
import { fmtInt, fmtNum } from "../../../lib/format";
import { EntrySheet } from "../carton/EntrySheet";
import type { DayData, EntryData, RunData } from "../types";

const DECHETS = [
  ["CF", "dechetCF"],
  ["MC", "dechetMC"],
  ["DS", "dechetDS"],
  ["BE", "dechetBE"],
  ["BQ", "dechetBQ"],
] as const;

/** Mise en carton (FOR-PRD-012) d'un article, dans sa carte : synthèse, chariots, ajout. */
export function RunCartons({ data, run: r }: { data: DayData; run: RunData }) {
  const [editing, setEditing] = useState<EntryData | "new" | null>(null);
  const m = r.metrics;

  return (
    <section className="border-t border-line px-4 py-3">
      <div className="flex items-baseline justify-between gap-2">
        <h4 className="text-sm font-medium text-fg">Mise en carton</h4>
        <span className="font-mono text-xs text-fg3">FOR-PRD-012</span>
      </div>
      {r.entries.length > 0 ? (
        <p className="mt-1 font-mono text-xs text-fg2">
          {fmtInt(m.totalCartons)} cartons · {fmtInt(m.totalBoites)} boîtes · {fmtNum(m.cadenceCartons)} c/min · déchets carton {fmtNum(m.pctCarton, 2)} % · boîte {fmtNum(m.pctBoite, 2)} %
        </p>
      ) : (
        <p className="mt-1 text-sm text-fg3">Aucun chariot saisi</p>
      )}

      {r.entries.length > 0 && (
        <ul className="mt-2 divide-y divide-line rounded-[10px] border border-line">
          {r.entries.map((e) => {
            const dech = e.dechetCF + e.dechetMC + e.dechetDS + e.dechetBE + e.dechetBQ;
            return (
              <li key={e._id}>
                <button
                  type="button"
                  disabled={!data.canEdit}
                  onClick={() => setEditing(e)}
                  className="flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left transition-colors duration-150 hover:bg-raised/60 disabled:hover:bg-transparent"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-baseline justify-between gap-2 text-sm font-medium text-fg">
                      Chariot {e.nChariot}
                      <span className="font-mono text-xs font-normal text-fg3">
                        {e.hDebut}–{e.hFin} · {durationMinutes(e.hDebut, e.hFin)} min
                      </span>
                    </p>
                    <p className="text-xs text-fg2">
                      {fmtInt(e.qCartons)} cartons · {fmtInt(e.nbBoites)} boîtes
                      {dech > 0 && (
                        <span className="text-bad"> · déchets {DECHETS.filter(([, k]) => e[k] > 0).map(([l, k]) => `${l} ${e[k]}`).join(" · ")}</span>
                      )}
                    </p>
                  </div>
                  {data.canEdit && <Pencil size={16} strokeWidth={1.5} className="shrink-0 text-accent" aria-label="Modifier" />}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {data.canEdit && (
        <Button size="sm" variant="secondary" block className="mt-2" onClick={() => setEditing("new")}>
          <Plus size={16} strokeWidth={1.5} aria-hidden />
          Ajouter un chariot
        </Button>
      )}
      {editing && <EntrySheet run={r} dayDate={data.day.date} entry={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </section>
  );
}
