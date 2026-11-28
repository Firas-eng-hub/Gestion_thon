import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Id } from "../../../../convex/_generated/dataModel";
import { Button, Field, Input, Select, Sheet, useRunner } from "../../../components/ui";
import { nowTime } from "../../../lib/format";
import { EMPTY_CHECKLIST, type Checklist, type DayData, type RunData } from "../types";
import { ChecklistFields } from "./ChecklistFields";
import { TaskAssigner, type TaskMap } from "./TaskAssigner";
import { workingOperators } from "./workingOperators";

/** Affectations de départ : celles de l'article modifié, sinon celles du dernier article (même équipe). */
function initialTasks(data: DayData, existing: RunData | null): TaskMap {
  const source = existing ?? data.runs[data.runs.length - 1];
  const working = new Set(workingOperators(data).map((o) => o._id));
  return new Map((source?.assignments ?? []).filter((a) => working.has(a.operatorId)).map((a) => [a.operatorId, a.task]));
}

/** Création / modification d'un article : infos, checklist (FOR-023) et affectation des postes (FOR-024). */
export function RunSheet({ data, run: existing, onClose }: { data: DayData; run: RunData | null; onClose: () => void }) {
  const articles = useQuery(api.referentiel.listArticles);
  const saveRun = useMutation(api.runs.saveRun);
  const { run, busy } = useRunner();
  const [articleId, setArticleId] = useState<string>(existing?.articleId ?? "");
  const [lot, setLot] = useState(existing?.lot ?? "");
  const [startTime, setStartTime] = useState(existing?.startTime ?? nowTime());
  const [endTime, setEndTime] = useState(existing?.endTime ?? "");
  const [checklist, setChecklist] = useState<Checklist>(existing?.checklist ?? EMPTY_CHECKLIST);
  const [tasks, setTasks] = useState<TaskMap>(() => initialTasks(data, existing));
  const [added, setAdded] = useState(0);

  const openRun = existing ? null : data.runs.find((r) => !r.endTime);
  // Nouvel article : celui en cours sur la ligne sera terminé, son équipe est donc libre.
  const isFree = (b: DayData["busy"][number]) => (existing ? b.runId === existing._id || !!existing.endTime : b.dayId === data.day._id);
  const active = (articles ?? []).filter((a) => a.active || a._id === existing?.articleId);

  async function submit(another: boolean) {
    if (!articleId) return;
    const assignments = [...tasks].map(([operatorId, task]) => ({ operatorId, task }));
    const ok = await run(
      () => saveRun({ dayId: data.day._id, runId: existing?._id, articleId: articleId as Id<"articles">, lot, startTime, checklist, assignments, endTime: existing?.endTime ? endTime : undefined }),
      existing ? "Article modifié" : "Article ajouté",
    );
    if (!ok) return;
    if (!another) return onClose();
    // Article suivant : on garde l'équipe, on repart d'une checklist vide.
    setArticleId("");
    setLot("");
    setStartTime(nowTime());
    setEndTime("");
    setChecklist(EMPTY_CHECKLIST);
    setAdded((n) => n + 1);
  }

  function setTask(operatorId: Id<"operators">, task: "R" | "S" | "P" | null) {
    const next = new Map(tasks);
    if (task) next.set(operatorId, task);
    else next.delete(operatorId);
    setTasks(next);
  }

  const canSave = !busy && !!articleId && !!lot.trim();
  return (
    <Sheet open title={existing ? "Modifier l'article" : added ? `Nouvel article (${added + 1}e)` : "Nouvel article"} onClose={onClose}>
      <div className="space-y-5">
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
          {existing?.endTime && <Field label="Heure de fin"><Input type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} /></Field>}
        </div>
        {openRun && <p className="text-sm text-fg2">{openRun.articleName} (en cours) sera terminé à {startTime || "l'heure T"}</p>}
        <ChecklistFields value={checklist} onChange={setChecklist} />
        <fieldset>
          <legend className="mb-2 flex w-full items-baseline justify-between text-sm text-fg2">
            Affectation des postes <span className="font-mono text-xs text-fg3">FOR-PRD-024</span>
          </legend>
          <TaskAssigner data={data} value={tasks} isFree={isFree} onChange={setTask} />
        </fieldset>
        <div className="space-y-2">
          <Button block disabled={!canSave} onClick={() => void submit(false)}>Enregistrer</Button>
          {!existing && (
            <Button block variant="secondary" disabled={!canSave} onClick={() => void submit(true)}>
              Enregistrer et ajouter un autre article
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
