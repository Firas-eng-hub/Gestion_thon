import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc, Id } from "../../../../convex/_generated/dataModel";
import { Button, Field, Input, Segmented, Select, useRunner } from "../../../components/ui";
import { WEEKDAYS } from "../../../../convex/lib/attendance";

const DAY_OFF_NONE = "";
/** Lundi en premier, comme sur le planning de l'atelier. */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Une seule ligne active : proposée d'office pour un nouvel opérant. */
const onlyLine = (lines: Doc<"lines">[]) => {
  const active = lines.filter((l) => l.active);
  return active.length === 1 ? active[0]._id : "";
};

export function OperatorForm({ op, lines, onDone }: { op: Doc<"operators"> | null; lines: Doc<"lines">[]; onDone: () => void }) {
  const save = useMutation(api.operators.save);
  const { run, busy } = useRunner();
  const [matricule, setMatricule] = useState(op?.matricule ?? "");
  const [fullName, setFullName] = useState(op?.fullName ?? "");
  const [site, setSite] = useState<"1" | "2" | undefined>(op?.site === "1" || op?.site === "2" ? op.site : undefined);
  const [dayOff, setDayOff] = useState(op?.dayOff !== undefined ? String(op.dayOff) : DAY_OFF_NONE);
  const [lineId, setLineId] = useState<string>(op ? (op.lineId ?? "") : onlyLine(lines));
  const [active, setActive] = useState(op?.active ?? true);

  async function submit() {
    const ok = await run(
      () =>
        save({
          operatorId: op?._id,
          matricule,
          fullName,
          site,
          dayOff: dayOff === DAY_OFF_NONE ? undefined : Number(dayOff),
          lineId: (lineId || undefined) as Id<"lines"> | undefined,
          active,
        }),
      op ? "Opérant modifié" : "Opérant ajouté",
    );
    if (ok !== undefined) onDone();
  }

  return (
    <div className="space-y-4">
      <Field label="Nom et prénom"><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></Field>
      <Field label="Matricule" hint="Le code de l'opérant : un nombre.">
        <Input inputMode="numeric" pattern="[0-9]*" className="font-mono" value={matricule} onChange={(e) => setMatricule(e.target.value.replace(/\D/g, ""))} />
      </Field>
      {/* Pas de <Field> (label englobant) : il donnerait au premier bouton le nom « Site Site ». */}
      <div>
        <p className="mb-1.5 text-sm text-fg2">Site</p>
        <Segmented label="Site" value={site} onChange={setSite} options={[{ value: "1", label: "Site 1" }, { value: "2", label: "Site 2" }]} />
      </div>
      <Field label="Ligne" hint="L'opérant apparaît dans l'appel de sa ligne. Sans ligne, il apparaît dans l'appel de toutes les lignes jusqu'à ce qu'un chef le pointe.">
        <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
          <option value="">— Sans ligne —</option>
          {lines.filter((l) => l.active || l._id === lineId).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
        </Select>
      </Field>
      <Field label="Jour de congé" hint="Ce jour-là, « Reste présent » dans l'appel le pointe en congé (C).">
        <Select value={dayOff} onChange={(e) => setDayOff(e.target.value)}>
          <option value={DAY_OFF_NONE}>— Aucun —</option>
          {WEEK_ORDER.map((d) => <option key={d} value={String(d)}>{WEEKDAYS[d]}</option>)}
        </Select>
      </Field>
      {op && (
        <label className="flex min-h-12 items-center gap-3 rounded-[10px] border border-line px-3 py-2">
          <input type="checkbox" className="h-5 w-5 shrink-0 accent-[var(--color-accent)]" checked={active} onChange={(e) => setActive(e.target.checked)} />
          <span className="text-sm text-fg">Actif <span className="text-fg3">· décocher le retire de l'appel, l'historique est conservé</span></span>
        </label>
      )}
      <Button block disabled={busy || !matricule.trim() || !fullName.trim()} onClick={() => void submit()}>Enregistrer</Button>
    </div>
  );
}
