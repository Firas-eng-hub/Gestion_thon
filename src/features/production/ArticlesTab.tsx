import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Card, Empty, Field, Input, Segmented, Select, Sheet, useConfirm, useRunner } from "../../components/ui";
import { nowTime } from "../../lib/format";
import { CHECKLIST_ITEMS, EMPTY_CHECKLIST, TASKS, type Checklist, type DayData, type RunData } from "./types";

export function ArticlesTab({ data }: { data: DayData }) {
  const [editing, setEditing] = useState<RunData | "new" | null>(null);
  const [assigning, setAssigning] = useState<RunData | null>(null);
  const removeRun = useMutation(api.days.removeRun);
  const confirm = useConfirm();
  const { run } = useRunner();
  const opName = new Map(data.operators.map((o) => [o._id, o.fullName]));

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">
        Chaque changement d'article : checklist FOR-PRD-023 puis affectation des opérants (FOR-PRD-024).
      </p>
      {data.canEdit && (
        <Button block onClick={() => setEditing("new")}>
          + Nouvel article
        </Button>
      )}
      {data.runs.length === 0 && <Empty>Aucun article pour cette journée.</Empty>}

      {data.runs.map((r) => {
        const done = CHECKLIST_ITEMS.filter(([k]) => r.checklist[k]).length;
        const byTask = TASKS.map((t) => ({ ...t, ops: r.assignments.filter((a) => a.task === t.value) }));
        return (
          <Card key={r._id}>
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-lg font-bold">{r.articleName}</p>
                <p className="text-sm text-slate-500">
                  Lot {r.lot} · T {r.startTime}
                </p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${done === 7 ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"}`}>
                Checklist {done}/7
              </span>
            </div>
            <div className="mt-3 space-y-1 text-sm">
              {byTask.map((t) => (
                <p key={t.value}>
                  <span className="font-semibold">{t.full} :</span>{" "}
                  {t.ops.length ? t.ops.map((a) => opName.get(a.operatorId) ?? "?").join(", ") : <span className="text-slate-400">personne</span>}
                </p>
              ))}
            </div>
            {data.canEdit && (
              <div className="mt-3 grid grid-cols-3 gap-2">
                <Button variant="secondary" onClick={() => setAssigning(r)}>Affecter</Button>
                <Button variant="secondary" onClick={() => setEditing(r)}>Modifier</Button>
                <Button
                  variant="ghost"
                  className="text-red-600"
                  onClick={async () => {
                    if (await confirm(`Supprimer l'article ${r.articleName} et toutes ses saisies (chariots, datage, affectations) ?`, { okLabel: "Supprimer", danger: true }))
                      void run(() => removeRun({ runId: r._id }), "Article supprimé");
                  }}
                >
                  Supprimer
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
        {articles && articles.length === 0 && <p className="text-sm text-amber-700">Aucun article : l'administrateur doit en créer.</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Lot"><Input value={lot} onChange={(e) => setLot(e.target.value)} placeholder="ex. 326.26" /></Field>
          <Field label="Heure (T)"><Input type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} /></Field>
        </div>
        <fieldset>
          <legend className="mb-2 text-sm font-semibold text-slate-700">Checklist nouvel article (FOR-PRD-023)</legend>
          <div className="space-y-2">
            {CHECKLIST_ITEMS.map(([k, label], i) => (
              <label key={k} className="flex min-h-12 items-center gap-3 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200">
                <input
                  type="checkbox"
                  className="h-6 w-6 shrink-0 accent-emerald-600"
                  checked={checklist[k]}
                  onChange={(e) => setChecklist({ ...checklist, [k]: e.target.checked })}
                />
                <span className="text-sm">{i + 1}) {label}</span>
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs text-slate-500">Strictement interdit de mettre 2 articles en même temps sur la même ligne. Ce cycle termine en 5 minutes.</p>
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
  const presentIds = new Set(data.attendance.filter((a) => a.status !== "absent").map((a) => a.operatorId));
  const ops = data.operators.filter((o) => presentIds.has(o._id));
  const current = new Map(r.assignments.map((a) => [a.operatorId, a.task]));
  type T = "R" | "S" | "P" | "none";
  const options: { value: T; label: string }[] = [...TASKS.map((t) => ({ value: t.value as T, label: t.label })), { value: "none", label: "—" }];

  return (
    <Sheet open title={`Affectation · ${r.articleName}`} onClose={onClose}>
      <p className="mb-3 text-sm text-slate-600">R : remplissage · S : scotcheuse · P : palettisation. Seuls les présents sont listés.</p>
      {ops.length === 0 && <Empty>Faites d'abord l'appel.</Empty>}
      <ul className="space-y-2">
        {ops.map((o) => (
          <li key={o._id} className="rounded-xl bg-slate-50 p-2 ring-1 ring-slate-200">
            <p className="mb-1.5 text-sm font-semibold">{o.fullName} <span className="font-normal text-slate-500">· {o.matricule}</span></p>
            <Segmented<T>
              value={current.get(o._id) ?? "none"}
              options={options}
              onChange={(v) => void run(() => setAssignment({ runId: r._id, operatorId: o._id, task: v === "none" ? null : v }))}
            />
          </li>
        ))}
      </ul>
      <Button block className="mt-4" variant="secondary" onClick={onClose}>Terminé</Button>
    </Sheet>
  );
}
