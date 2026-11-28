import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { durationMinutes, isValidTime } from "../../../../convex/lib/metrics";
import { Trash2 } from "lucide-react";
import { Button, Field, Input, NumberInput, Sheet, useConfirm, useRunner } from "../../../components/ui";
import { nowTime } from "../../../lib/format";
import type { EntryData, RunData } from "../types";

/** Saisie ou correction d'un chariot (FOR-PRD-012). */
type Form = {
  nChariot: string;
  qteVisuel?: number;
  hDebut: string;
  hFin: string;
  dateProduction: string;
  nLot: string;
  numPalette: string;
  qCartons?: number;
  nbBoites?: number;
  dechetCF?: number;
  dechetMC?: number;
  dechetDS?: number;
  dechetBE?: number;
  dechetBQ?: number;
  dechetConserve?: number;
};

export function EntrySheet({ run: r, dayDate, entry, onClose }: { run: RunData; dayDate: string; entry: EntryData | null; onClose: () => void }) {
  const saveEntry = useMutation(api.days.saveEntry);
  const removeEntry = useMutation(api.days.removeEntry);
  const confirm = useConfirm();
  const { run, busy } = useRunner();
  const last = r.entries.at(-1);
  const [f, setF] = useState<Form>(
    entry
      ? { ...entry, dateProduction: entry.dateProduction ?? "", nLot: entry.nLot ?? "", numPalette: entry.numPalette ?? "" }
      : {
          nChariot: "",
          hDebut: last?.hFin ?? r.startTime,
          hFin: nowTime(),
          dateProduction: last?.dateProduction ?? dayDate,
          nLot: last?.nLot ?? r.lot,
          numPalette: last?.numPalette ?? "",
          dechetCF: 0,
          dechetMC: 0,
          dechetDS: 0,
          dechetBE: 0,
          dechetBQ: 0,
        },
  );
  const set = <K extends keyof Form>(k: K) => (v: Form[K]) => setF((p) => ({ ...p, [k]: v }));
  const timesOk = isValidTime(f.hDebut) && isValidTime(f.hFin);
  const valid = f.nChariot.trim() !== "" && timesOk && f.qCartons !== undefined && f.nbBoites !== undefined;

  async function submit() {
    const ok = await run(
      () =>
        saveEntry({
          runId: r._id,
          entryId: entry?._id,
          nChariot: f.nChariot.trim(),
          qteVisuel: f.qteVisuel,
          hDebut: f.hDebut,
          hFin: f.hFin,
          dateProduction: f.dateProduction || undefined,
          nLot: f.nLot.trim() || undefined,
          numPalette: f.numPalette.trim() || undefined,
          qCartons: f.qCartons ?? 0,
          nbBoites: f.nbBoites ?? 0,
          dechetCF: f.dechetCF ?? 0,
          dechetMC: f.dechetMC ?? 0,
          dechetDS: f.dechetDS ?? 0,
          dechetBE: f.dechetBE ?? 0,
          dechetBQ: f.dechetBQ ?? 0,
          dechetConserve: f.dechetConserve,
        }),
      entry ? "Chariot modifié" : "Chariot ajouté",
    );
    if (ok) onClose();
  }

  const num = (label: string, k: keyof Form) => (
    <Field label={label}>
      <NumberInput value={f[k] as number | undefined} onChange={set(k) as (n: number | undefined) => void} />
    </Field>
  );

  return (
    <Sheet open title={entry ? `Chariot ${entry.nChariot}` : `Nouveau chariot · ${r.articleName}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="N° chariot"><Input inputMode="numeric" value={f.nChariot} onChange={(e) => set("nChariot")(e.target.value)} /></Field>
          {num("Qté visuel", "qteVisuel")}
          <Field label="H. début"><Input type="time" value={f.hDebut} onChange={(e) => set("hDebut")(e.target.value)} /></Field>
          <Field label="H. fin"><Input type="time" value={f.hFin} onChange={(e) => set("hFin")(e.target.value)} /></Field>
        </div>
        {timesOk && <p className="-mt-2 font-mono text-xs text-fg3">Durée {durationMinutes(f.hDebut, f.hFin)} min</p>}
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date production"><Input type="date" value={f.dateProduction} onChange={(e) => set("dateProduction")(e.target.value)} /></Field>
          <Field label="N° lot"><Input value={f.nLot} onChange={(e) => set("nLot")(e.target.value)} /></Field>
          <Field label="N° palette"><Input inputMode="numeric" value={f.numPalette} onChange={(e) => set("numPalette")(e.target.value)} /></Field>
          {num("Q. cartons", "qCartons")}
          {num("Nbre boîtes", "nbBoites")}
        </div>
        <fieldset>
          <legend className="mb-2 text-sm text-fg2">Déchets</legend>
          <div className="grid grid-cols-3 gap-3">
            {num("CF", "dechetCF")}
            {num("MC", "dechetMC")}
            {num("DS", "dechetDS")}
            {num("BE", "dechetBE")}
            {num("BQ", "dechetBQ")}
            {num("Conservé", "dechetConserve")}
          </div>
          <p className="mt-2 text-xs text-fg3">CF cartons fournisseurs · MC mise en carton · DS défaut serti · BE boîte emballage · BQ boîte pour qualité</p>
        </fieldset>
        <Button block disabled={busy || !valid} onClick={() => void submit()}>Enregistrer</Button>
        {entry && (
          <Button
            block
            variant="ghost"
            className="text-bad hover:bg-bad/10"
            onClick={async () => {
              if (!(await confirm("Supprimer ce chariot ?", { okLabel: "Supprimer", danger: true }))) return;
              const ok = await run(() => removeEntry({ entryId: entry._id }), "Chariot supprimé");
              if (ok !== undefined) onClose();
            }}
          >
            <Trash2 size={16} strokeWidth={1.5} aria-hidden />
            Supprimer ce chariot
          </Button>
        )}
      </div>
    </Sheet>
  );
}
