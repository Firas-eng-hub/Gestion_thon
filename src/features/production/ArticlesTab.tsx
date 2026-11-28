import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Empty, useConfirm, useRunner } from "../../components/ui";
import { nowTime } from "../../lib/format";
import { CHECKLIST_ITEMS, TASKS, type DayData, type RunData } from "./types";
import { Fab } from "../../components/Fab";
import { AssignSheet } from "./articles/AssignSheet";
import { RunSheet } from "./articles/RunSheet";
import { RunCartons } from "./articles/RunCartons";

export function ArticlesTab({ data }: { data: DayData }) {
  const [editing, setEditing] = useState<RunData | "new" | null>(null);
  const [assigning, setAssigning] = useState<RunData | null>(null);
  const removeRun = useMutation(api.runs.removeRun);
  const endRun = useMutation(api.runs.endRun);
  const recall = useMutation(api.days.recall);
  const confirm = useConfirm();
  const { run } = useRunner();
  const opName = new Map(data.operators.map((o) => [o._id, o.fullName]));

  return (
    <div className="space-y-4 pb-16">
      {data.canEdit && (
        <Button block onClick={() => setEditing("new")}>
          <Plus size={18} strokeWidth={1.5} aria-hidden />
          Nouvel article
        </Button>
      )}
      {!data.canEdit && (
        <div className="space-y-3 rounded-[10px] bg-raised px-3 py-3 text-sm text-fg2">
          <p>
            {data.day.status === "validated"
              ? "Journée validée : plus aucun article ne peut être ajouté."
              : "Journée transmise à l'administrateur : reprenez-la pour ajouter ou modifier des articles, puis signez-la à nouveau."}
          </p>
          {data.day.status === "submitted" && (
            <Button
              block
              onClick={async () => {
                if (await confirm("Reprendre la journée ? Elle repasse en brouillon : vous pourrez la modifier, puis il faudra la signer à nouveau.", { okLabel: "Reprendre" }))
                  void run(() => recall({ dayId: data.day._id }), "Journée reprise : vous pouvez la modifier");
              }}
            >
              Reprendre la journée pour la modifier
            </Button>
          )}
        </div>
      )}
      {data.runs.length === 0 && <Empty>Aucun article pour cette journée. À chaque changement d'article, remplissez la checklist puis affectez les opérants</Empty>}

      {data.runs.map((r) => {
        const done = CHECKLIST_ITEMS.filter(([k]) => r.checklist[k]).length;
        const byTask = TASKS.map((t) => ({ ...t, ops: r.assignments.filter((a) => a.task === t.value) }));
        return (
          <Card key={r._id} className="p-0">
            <div className="flex items-start justify-between gap-3 p-4 pb-3">
              <div className="min-w-0">
                <p className="truncate text-lg font-medium text-fg">{r.articleName}</p>
                <p className="font-mono text-sm text-fg3">Lot {r.lot} · {r.startTime} → {r.endTime ?? "en cours"}</p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1">
                {!r.endTime && <Badge tone="accent">En cours</Badge>}
                <Badge tone={done === 7 ? "ok" : "warn"}>Checklist {done}/7</Badge>
              </div>
            </div>
            <dl className="border-t border-line px-4 py-3 text-sm">
              {byTask.map((t) => (
                <div key={t.value} className="flex gap-3 py-1">
                  <dt className="w-28 shrink-0 text-fg3">{t.full}</dt>
                  <dd className="min-w-0 text-fg">
                    {t.ops.length ? t.ops.map((a) => opName.get(a.operatorId) ?? "?").join(", ") : <span className="text-fg3">Personne</span>}
                  </dd>
                </div>
              ))}
            </dl>
            <RunCartons data={data} run={r} />
            {data.canEdit && (
              <div className="flex flex-wrap gap-2 border-t border-line p-3">
                {!r.endTime && (
                  <Button
                    size="sm"
                    block
                    onClick={async () => {
                      const t = nowTime();
                      if (await confirm(`Terminer ${r.articleName} à ${t} ? Ses opérants pourront être affectés à un autre article.`, { okLabel: "Terminer" }))
                        void run(() => endRun({ runId: r._id, endTime: t }), "Article terminé");
                    }}
                  >
                    Terminer l'article
                  </Button>
                )}
                <Button size="sm" variant="secondary" className="flex-1" onClick={() => setAssigning(r)}>Affecter</Button>
                <Button size="sm" variant="secondary" className="flex-1" onClick={() => setEditing(r)}>Modifier</Button>
                <Button
                  size="sm"
                  variant="ghost"
                  aria-label={`Supprimer ${r.articleName}`}
                  className="w-10 px-0 text-bad hover:bg-bad/10"
                  onClick={async () => {
                    if (await confirm(`Supprimer l'article ${r.articleName} et toutes ses saisies (chariots, datage, affectations) ?`, { okLabel: "Supprimer", danger: true }))
                      void run(() => removeRun({ runId: r._id }), "Article supprimé");
                  }}
                >
                  <Trash2 size={16} strokeWidth={1.5} aria-hidden />
                </Button>
              </div>
            )}
          </Card>
        );
      })}

      {data.canEdit && data.runs.length > 0 && (
        <Button block variant="secondary" onClick={() => setEditing("new")}>
          <Plus size={18} strokeWidth={1.5} aria-hidden />
          Ajouter un autre article
        </Button>
      )}
      {data.canEdit && <Fab label="Nouvel article" onClick={() => setEditing("new")} />}

      {editing && <RunSheet data={data} run={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {assigning && <AssignSheet data={data} run={data.runs.find((r) => r._id === assigning._id) ?? assigning} onClose={() => setAssigning(null)} />}
    </div>
  );
}
