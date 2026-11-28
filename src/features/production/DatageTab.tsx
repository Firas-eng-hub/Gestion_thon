import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Empty, Field, Input, Segmented, Sheet, useConfirm, useRunner } from "../../components/ui";
import { fmtDate, nowTime } from "../../lib/format";
import { RunPicker } from "./RunPicker";
import type { ControlData, DayData, RunData } from "./types";

export function DatageTab({ data }: { data: DayData }) {
  const [runId, setRunId] = useState<Id<"articleRuns"> | undefined>(data.runs.at(-1)?._id);
  const [editing, setEditing] = useState<ControlData | "new" | null>(null);
  const current = data.runs.find((r) => r._id === runId) ?? data.runs.at(-1);

  if (data.runs.length === 0) return <Empty>Ajoutez d'abord un article dans l'onglet « Articles ».</Empty>;
  if (!current) return null;

  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Contrôle impression et datage (FOR-PRD-013) : marquage relevé sur la boîte et sur le carton.</p>
      <RunPicker runs={data.runs} value={current._id} onChange={setRunId} />
      {data.canEdit && (
        <Button block onClick={() => setEditing("new")}>
          + Nouveau contrôle
        </Button>
      )}
      {current.controls.length === 0 && <Empty>Aucun contrôle pour cet article.</Empty>}
      <ul className="space-y-2">
        {current.controls.map((c) => (
          <li key={c._id}>
            <button
              type="button"
              disabled={!data.canEdit}
              onClick={() => setEditing(c)}
              className="w-full rounded-2xl bg-white p-3 text-left ring-1 ring-slate-200 active:bg-slate-50"
            >
              <div className="flex items-center justify-between">
                <p className="font-bold">{c.support === "boite" ? "🥫 Boîte" : "📦 Carton"}</p>
                <p className="text-sm text-slate-500">T {c.time}</p>
              </div>
              <dl className="mt-1 grid grid-cols-2 gap-x-3 text-sm">
                <dt className="text-slate-500">Agrément</dt><dd>{c.agrement}</dd>
                <dt className="text-slate-500">Prod</dt><dd>{c.dateProd ? fmtDate(c.dateProd, { day: "2-digit", month: "2-digit", year: "numeric" }) : ""}</dd>
                <dt className="text-slate-500">EXP</dt><dd>{c.dateExp ? fmtDate(c.dateExp, { day: "2-digit", month: "2-digit", year: "numeric" }) : ""}</dd>
                <dt className="text-slate-500">Lot</dt><dd>{c.lot}</dd>
              </dl>
            </button>
          </li>
        ))}
      </ul>
      {editing && <ControlSheet run={current} data={data} control={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
    </div>
  );
}

function ControlSheet({ run: r, data, control, onClose }: { run: RunData; data: DayData; control: ControlData | null; onClose: () => void }) {
  const save = useMutation(api.days.saveControl);
  const remove = useMutation(api.days.removeControl);
  const confirm = useConfirm();
  const { run, busy } = useRunner();
  // Pré-remplit avec le dernier contrôle de la journée (l'agrément change rarement).
  const lastAny = data.runs.flatMap((x) => x.controls).sort((a, b) => a._creationTime - b._creationTime).at(-1);
  const lastHere = r.controls.at(-1);
  const [f, setF] = useState({
    support: control?.support ?? (lastHere?.support === "boite" ? "carton" : "boite"),
    time: control?.time ?? nowTime(),
    agrement: control?.agrement ?? lastAny?.agrement ?? "",
    dateProd: control?.dateProd ?? lastHere?.dateProd ?? data.day.date,
    dateExp: control?.dateExp ?? lastHere?.dateExp ?? "",
    lot: control?.lot ?? lastHere?.lot ?? r.lot,
  } as { support: "boite" | "carton"; time: string; agrement: string; dateProd: string; dateExp: string; lot: string });
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));

  async function submit() {
    const ok = await run(() => save({ runId: r._id, controlId: control?._id, ...f }), control ? "Contrôle modifié" : "Contrôle ajouté");
    if (ok) onClose();
  }

  return (
    <Sheet open title={`Contrôle datage · ${r.articleName}`} onClose={onClose}>
      <div className="space-y-4">
        <Segmented<"boite" | "carton">
          value={f.support}
          onChange={set("support")}
          options={[
            { value: "boite", label: "🥫 Boîte" },
            { value: "carton", label: "📦 Carton" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Heure (T)"><Input type="time" value={f.time} onChange={(e) => set("time")(e.target.value)} /></Field>
          <Field label="Lot"><Input value={f.lot} onChange={(e) => set("lot")(e.target.value)} /></Field>
        </div>
        <Field label="Agrément sanitaire"><Input value={f.agrement} onChange={(e) => set("agrement")(e.target.value)} placeholder="ex. P.05.05" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date prod"><Input type="date" value={f.dateProd} onChange={(e) => set("dateProd")(e.target.value)} /></Field>
          <Field label="Date EXP"><Input type="date" value={f.dateExp} onChange={(e) => set("dateExp")(e.target.value)} /></Field>
        </div>
        <Button block disabled={busy || !f.agrement.trim() || !f.lot.trim()} onClick={() => void submit()}>Enregistrer</Button>
        {control && (
          <Button
            block
            variant="ghost"
            className="text-red-600"
            onClick={async () => {
              if (!(await confirm("Supprimer ce contrôle ?", { okLabel: "Supprimer", danger: true }))) return;
              const ok = await run(() => remove({ controlId: control._id }), "Contrôle supprimé");
              if (ok !== undefined) onClose();
            }}
          >
            Supprimer
          </Button>
        )}
      </div>
    </Sheet>
  );
}
