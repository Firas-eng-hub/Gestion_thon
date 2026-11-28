import { useState } from "react";
import { useMutation } from "convex/react";
import { ChevronRight, Plus, Trash2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Empty, Field, Input, Segmented, Sheet, SectionTitle, useConfirm, useRunner } from "../../components/ui";
import { nowTime } from "../../lib/format";
import { RunPicker } from "./RunPicker";
import type { ControlData, DayData, RunData } from "./types";

/** 2030-11-21 → 21.11.2030, comme imprimé sur l'emballage. */
const printDate = (d: string) => (d ? d.split("-").reverse().join(".") : "");

/**
 * Le marquage tel qu'il sort de l'imprimante jet d'encre :
 * sur le couvercle métallique de la boîte, ou sur le carton brun.
 */
function PrintedCode({ c }: { c: Pick<ControlData, "support" | "agrement" | "dateProd" | "dateExp" | "lot"> }) {
  const lines = [c.agrement, `PROD ${printDate(c.dateProd)}`, `EXP ${printDate(c.dateExp)}`, `LOT ${c.lot}`];
  const text = (
    <div className="font-dot text-[11px] leading-[13px] tracking-[0.04em] text-[#1c1d21]" aria-hidden>
      {lines.map((l, i) => <div key={i} className="whitespace-nowrap">{l}</div>)}
    </div>
  );
  if (c.support === "boite") {
    return (
      <div
        className="grid h-32 w-32 shrink-0 place-items-center rounded-full text-center"
        style={{
          background: "radial-gradient(circle at 34% 28%, #fbfbfc 0%, #dfe1e5 45%, #b9bdc4 100%)",
          boxShadow: "inset 0 0 0 5px rgba(255,255,255,0.55), inset 0 0 0 6px rgba(17,24,39,0.10), inset 0 0 0 14px rgba(255,255,255,0.15), inset 0 0 0 15px rgba(17,24,39,0.08), 0 1px 2px rgba(17,24,39,0.12)",
        }}
      >
        {text}
      </div>
    );
  }
  return (
    <div
      className="relative flex h-32 w-32 shrink-0 items-center justify-center overflow-hidden rounded-md border border-kraft-dark bg-kraft"
      style={{ boxShadow: "0 1px 2px rgba(17,24,39,0.12)" }}
    >
      {/* bande de scotch */}
      <span aria-hidden className="absolute inset-x-0 top-0 h-5 bg-[#e3cba6]/70" />
      <div className="mt-4">{text}</div>
    </div>
  );
}

export function DatageTab({ data }: { data: DayData }) {
  const [runId, setRunId] = useState<Id<"articleRuns"> | undefined>(data.runs.at(-1)?._id);
  const [editing, setEditing] = useState<ControlData | "new" | null>(null);
  const current = data.runs.find((r) => r._id === runId) ?? data.runs.at(-1);

  if (data.runs.length === 0) return <Empty>Ajoutez d'abord un article dans l'onglet Articles</Empty>;
  if (!current) return null;

  return (
    <div className="space-y-4">
      <SectionTitle code="FOR-PRD-013">Contrôle impression et datage</SectionTitle>
      <RunPicker runs={data.runs} value={current._id} onChange={setRunId} />
      {data.canEdit && (
        <Button block onClick={() => setEditing("new")}>
          <Plus size={18} strokeWidth={1.5} aria-hidden />
          Nouveau contrôle
        </Button>
      )}
      {current.controls.length === 0 && <Empty>Aucun contrôle pour {current.articleName}</Empty>}
      <ul className="space-y-3">
        {current.controls.map((c) => (
          <li key={c._id}>
            <button
              type="button"
              disabled={!data.canEdit}
              onClick={() => setEditing(c)}
              aria-label={`${c.support === "boite" ? "Boîte" : "Carton"} à ${c.time} : agrément ${c.agrement}, prod ${printDate(c.dateProd)}, EXP ${printDate(c.dateExp)}, lot ${c.lot}`}
              className="flex w-full items-center gap-4 rounded-[14px] border border-line bg-card p-4 text-left transition-colors duration-150 hover:bg-raised/40 disabled:hover:bg-card"
            >
              <PrintedCode c={c} />
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium text-fg">{c.support === "boite" ? "Boîte" : "Carton"}</p>
                <p className="font-mono text-sm text-fg3">T {c.time}</p>
                <p className="mt-2 text-sm text-fg2">{current.articleName}</p>
              </div>
              {data.canEdit && <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />}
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
          label="Support"
          value={f.support}
          onChange={set("support")}
          options={[
            { value: "boite", label: "Boîte" },
            { value: "carton", label: "Carton" },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label="Heure (T)"><Input type="time" value={f.time} onChange={(e) => set("time")(e.target.value)} /></Field>
          <Field label="Lot"><Input value={f.lot} onChange={(e) => set("lot")(e.target.value)} /></Field>
        </div>
        <Field label="Agrément sanitaire"><Input value={f.agrement} onChange={(e) => set("agrement")(e.target.value)} placeholder="P.05.05" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date prod"><Input type="date" value={f.dateProd} onChange={(e) => set("dateProd")(e.target.value)} /></Field>
          <Field label="Date EXP"><Input type="date" value={f.dateExp} onChange={(e) => set("dateExp")(e.target.value)} /></Field>
        </div>
        <div className="flex justify-center rounded-[14px] bg-raised py-4">
          <PrintedCode c={f} />
        </div>
        <Button block disabled={busy || !f.agrement.trim() || !f.lot.trim()} onClick={() => void submit()}>Enregistrer</Button>
        {control && (
          <Button
            block
            variant="ghost"
            className="text-bad hover:bg-bad/10"
            onClick={async () => {
              if (!(await confirm("Supprimer ce contrôle ?", { okLabel: "Supprimer", danger: true }))) return;
              const ok = await run(() => remove({ controlId: control._id }), "Contrôle supprimé");
              if (ok !== undefined) onClose();
            }}
          >
            <Trash2 size={16} strokeWidth={1.5} aria-hidden />
            Supprimer
          </Button>
        )}
      </div>
    </Sheet>
  );
}
