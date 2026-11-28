import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Check, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Empty, Field, Input, Segmented, Select, Sheet, cx, useConfirm, useRunner } from "../../components/ui";
import { nowTime } from "../../lib/format";
import { CHECKLIST_ITEMS, EMPTY_CHECKLIST, TASKS, type Checklist, type DayData, type RunData } from "./types";
import { isWorking } from "../../../convex/lib/attendance";

export function ArticlesTab({ data }: { data: DayData }) {
  const [editing, setEditing] = useState<RunData | "new" | null>(null);
  const [assigning, setAssigning] = useState<RunData | null>(null);
  const removeRun = useMutation(api.days.removeRun);
  const confirm = useConfirm();
  const { run } = useRunner();
  const opName = new Map(data.operators.map((o) => [o._id, o.fullName]));

  return (
    <div className="space-y-4">
      {data.canEdit && (
        <Button block onClick={() => setEditing("new")}>
          <Plus size={18} strokeWidth={1.5} aria-hidden />
          Nouvel article
        </Button>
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
                <p className="font-mono text-sm text-fg3">Lot {r.lot} · T {r.startTime}</p>
              </div>
              <Badge tone={done === 7 ? "ok" : "warn"}>Checklist {done}/7</Badge>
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
            {data.canEdit && (
              <div className="flex gap-2 border-t border-line p-3">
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

      {editing && <RunSheet dayId={data.day._id} run={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {assigning && <AssignSheet data={data} run={data.runs.find((r) => r._id === assigning._id) ?? assigning} onClose={() => setAssigning(null)} />}
    </div>
  );
}

function RunSheet({ dayId, run: existing, onClose }: { dayId: Id<"productionDays">; run: RunData | null; onClose: () => void }) {
  const articles = useQuery(api.referentiel.listArticles);
  const saveRun = useMutation(api.days.saveRun);
  const { run, busy } = useRunner();
  const [articleId, setArticleId] = useState<string>(existing?.articleId ?? "");
  const [lot, setLot] = useState(existing?.lot ?? "");
  const [startTime, setStartTime] = useState(existing?.startTime ?? nowTime());
  const [checklist, setChecklist] = useState<Checklist>(existing?.checklist ?? EMPTY_CHECKLIST);

  const active = (articles ?? []).filter((a) => a.active || a._id === existing?.articleId);

  async function submit() {
    if (!articleId) return;
    const ok = await run(
      () => saveRun({ dayId, runId: existing?._id, articleId: articleId as Id<"articles">, lot, startTime, checklist }),
      existing ? "Article modifié" : "Article ajouté",
    );
    if (ok) onClose();
  }

  return (
    <Sheet open title={existing ? "Modifier l'article" : "Nouvel article"} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Article">
          <Select value={articleId} onChange={(e) => setArticleId(e.target.value)}>
            <option value="">— Choisir —</option>
            {active.map((a) => (
              <option key={a._id} value={a._id}>{a.name}</option>
            ))}
          </Select>
        </Field>
        {articles && articles.length === 0 && <p className="text-sm text-warn">Aucun article. L'administrateur doit en créer</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Lot"><Input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="ex. 326.26" /></Field>
          <Field label="Heure (T)"><Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></Field>
        </div>
        <fieldset>
          <legend className="mb-2 flex w-full items-baseline justify-between text-sm text-fg2">Checklist nouvel article <span className="font-mono text-xs text-fg3">FOR-PRD-023</span></legend>
          <div className="space-y-2">
            {CHECKLIST_ITEMS.map(([k, label], i) => (
              <label key={k} className={cx("flex min-h-12 cursor-pointer items-center gap-3 rounded-[10px] border px-3 py-2 transition-colors duration-150", checklist[k] ? "border-accent/30 bg-accent-soft" : "border-line bg-card")}>
                <input
                  type="checkbox"
                  className="h-5 w-5 shrink-0 accent-[var(--color-accent)]"
                  checked={checklist[k]}
                  onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })}
                />
                <span className="text-sm text-fg"><span className="mr-1 font-mono text-fg3">{i + 1}</span> {label}</span>
              </label>
            ))}
          </div>
          <p className="mt-3 text-xs text-fg3">Strictement interdit de mettre 2 articles en même temps sur la même ligne. Ce cycle termine en 5 minutes.</p>
        </fieldset>
        <Button block disabled={busy || !articleId || !lot.trim()} onClick={() => void submit()}>
          Enregistrer
        </Button>
      </div>
    </Sheet>
  );
}

function AssignSheet({ data, run: r, onClose }: { data: DayData; run: RunData; onClose: () => void }) {
  const setAssignment = useMutation(api.days.setAssignment);
  const { run } = useRunner();
  const presentIds = new Set(data.attendance.filter((a) => isWorking(a.status)).map((a) => a.operatorId));
  const ops = data.operators.filter((o) => presentIds.has(o._id));
  const current = new Map(r.assignments.map((a) => [a.operatorId, a.task]));
  type T = "R" | "S" | "P" | "none";
  const options: { value: T; label: string }[] = [...TASKS.map((t) => ({ value: t.value as T, label: t.label })), { value: "none", label: "—" }];

  return (
    <Sheet open title={`Affectation · ${r.articleName}`} onClose={onClose}>
      <p className="mb-4 text-sm text-fg2">R remplissage · S scotcheuse · P palettisation. Seuls les présents sont listés</p>
      {ops.length === 0 && <Empty>Faites d'abord l'appel</Empty>}
      <ul className="space-y-2">
        {ops.map((o) => (
          <li key={o._id} className="rounded-[14px] border border-line p-3">
            <p className="mb-2 flex items-baseline justify-between px-1 text-sm font-medium text-fg">{o.fullName} <span className="font-mono text-xs font-normal text-fg3">{o.matricule}</span></p>
            <Segmented<T>
              value={current.get(o._id) ?? "none"}
              options={options}
              onChange={(v) => void run(() => setAssignment({ runId: r._id, operatorId: o._id, task: v === "none" ? null : v }))}
            />
          </li>
        ))}
      </ul>
      <Button block className="mt-5" variant="secondary" onClick={onClose}>
        <Check size={18} strokeWidth={1.5} aria-hidden />
        Terminé
      </Button>
    </Sheet>
  );
}
