import { useRef, useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { durationMinutes, isValidTime } from "../../../../convex/lib/metrics";
import { Check, ChevronRight, Trash2 } from "lucide-react";
import { Button, Field, Input, NumberInput, Sheet, useConfirm, useRunner } from "../../../components/ui";
import { Stepper } from "../../../components/Stepper";
import type { EntryData, RunData } from "../types";
import { formFromEntry, newForm, type EntryForm } from "./entryForm";

const WASTE: { k: keyof EntryForm; label: string }[] = [
  { k: "dechetCF", label: "CF" },
  { k: "dechetMC", label: "MC" },
  { k: "dechetDS", label: "DS" },
  { k: "dechetBE", label: "BE" },
  { k: "dechetBQ", label: "BQ" },
  { k: "dechetConserve", label: "Conservé" },
];

/**
 * Saisie ou correction d'un chariot (FOR-PRD-012).
 * Nouveau chariot : prérempli d'après le précédent, clavier numérique ouvert sur « Q. cartons »,
 * « Enregistrer et chariot suivant » garde la fiche ouverte pour enchaîner.
 */
export function EntrySheet({ run: r, dayDate, entry, onClose }: { run: RunData; dayDate: string; entry: EntryData | null; onClose: () => void }) {
  const saveEntry = useMutation(api.days.saveEntry);
  const removeEntry = useMutation(api.days.removeEntry);
  const confirm = useConfirm();
  const { run, busy } = useRunner();
  const [f, setF] = useState<EntryForm>(() => (entry ? formFromEntry(entry) : newForm(r.entries.at(-1), r, dayDate)));
  const cartonsRef = useRef<HTMLInputElement>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const set = <K extends keyof EntryForm>(k: K) => (v: EntryForm[K]) => setF((p) => ({ ...p, [k]: v }));
  const timesOk = isValidTime(f.hDebut) && isValidTime(f.hFin);
  const valid = f.nChariot.trim() !== "" && timesOk && f.qCartons !== undefined && f.nbBoites !== undefined;

  async function submit(andNext: boolean) {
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
      entry ? "Chariot modifié" : `Chariot ${f.nChariot.trim()} ajouté`,
    );
    if (ok === undefined) return;
    if (!andNext) return onClose();
    const next = newForm(f, r, dayDate);
    setSaved(`Chariot ${f.nChariot.trim()} enregistré${next.nChariot ? ` · saisie du chariot ${next.nChariot}` : ""}`);
    setF(next);
    topRef.current?.closest("[role=dialog]")?.scrollTo({ top: 0, behavior: "smooth" });
    cartonsRef.current?.focus({ preventScroll: true });
  }

  return (
    <Sheet open title={entry ? `Chariot ${entry.nChariot}` : `Nouveau chariot · ${r.articleName}`} onClose={onClose}>
      <div ref={topRef} className="space-y-4">
        {saved && (
          <p role="status" className="flex animate-fade items-center gap-2 rounded-[10px] bg-ok/10 px-3 py-2.5 text-sm text-ok">
            <Check size={16} strokeWidth={2} aria-hidden className="shrink-0" />
            {saved}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3">
          <Field label="N° chariot"><Input inputMode="numeric" value={f.nChariot} onChange={(e) => set("nChariot")(e.target.value)} className="font-mono" /></Field>
          <Field label="Qté visuel"><NumberInput value={f.qteVisuel} onChange={set("qteVisuel")} /></Field>
          <Field label="Q. cartons"><NumberInput ref={cartonsRef} autoFocus={!entry} value={f.qCartons} onChange={set("qCartons")} /></Field>
          <Field label="Nbre boîtes"><NumberInput value={f.nbBoites} onChange={set("nbBoites")} /></Field>
          <Field label="H. début"><Input type="time" value={f.hDebut} onChange={(e) => set("hDebut")(e.target.value)} /></Field>
          <Field label="H. fin"><Input type="time" value={f.hFin} onChange={(e) => set("hFin")(e.target.value)} /></Field>
        </div>
        {timesOk && <p className="-mt-2 font-mono text-xs text-fg3">Durée {durationMinutes(f.hDebut, f.hFin)} min</p>}
        <fieldset>
          <legend className="mb-2 text-sm text-fg2">Déchets</legend>
          <div className="grid grid-cols-2 gap-x-3 gap-y-3">
            {WASTE.map(({ k, label }) => (
              <div key={k}>
                <p className="mb-1.5 text-xs text-fg3">{label}</p>
                <Stepper label={`Déchet ${label}`} value={f[k] as number | undefined} onChange={set(k) as (n: number | undefined) => void} />
              </div>
            ))}
          </div>
          <p className="mt-2 text-xs text-fg3">CF cartons fournisseurs · MC mise en carton · DS défaut serti · BE boîte emballage · BQ boîte pour qualité</p>
        </fieldset>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date production"><Input type="date" value={f.dateProduction} onChange={(e) => set("dateProduction")(e.target.value)} /></Field>
          <Field label="N° lot"><Input value={f.nLot} onChange={(e) => set("nLot")(e.target.value)} /></Field>
          <Field label="N° palette"><Input inputMode="numeric" value={f.numPalette} onChange={(e) => set("numPalette")(e.target.value)} /></Field>
        </div>
        <div className="space-y-2 pt-1">
          <Button block disabled={busy || !valid} onClick={() => void submit(false)}>Enregistrer</Button>
          {!entry && (
            <Button block variant="secondary" disabled={busy || !valid} onClick={() => void submit(true)}>
              Enregistrer et chariot suivant
              <ChevronRight size={16} strokeWidth={1.5} aria-hidden />
            </Button>
          )}
        </div>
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
