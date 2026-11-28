import { useState } from "react";
import { useMutation } from "convex/react";
import { AlertTriangle, PenLine, Stamp as StampIcon, Undo2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Dot, Sheet, SectionTitle, Textarea, useConfirm, useRunner } from "../../components/ui";
import { Stamp } from "../../components/Stamp";
import { fmtDateTime } from "../../lib/format";
import { MetricsCard } from "./MetricsCard";
import type { DayData } from "./types";
import { ATTENDANCE_INFO } from "../../../convex/lib/attendance";

export function RecapTab({ data, isAdmin }: { data: DayData; isAdmin: boolean }) {
  const { day } = data;
  const submit = useMutation(api.days.submit);
  const validate = useMutation(api.days.validate);
  const sendBack = useMutation(api.days.sendBack);
  const setObservations = useMutation(api.days.setObservations);
  const { run, busy } = useRunner();
  const confirm = useConfirm();
  const [backOpen, setBackOpen] = useState(false);
  const [comment, setComment] = useState("");

  const opName = new Map(data.operators.map((o) => [o._id, o]));
  const absents = data.attendance.filter((a) => a.status === "absent");
  const notPresent = data.attendance.filter((a) => a.status !== "present");
  const missing = data.operators.length - data.attendance.length;
  const incompleteChecklists = data.runs.filter((r) => Object.values(r.checklist).some((v) => !v));

  const signatureSlot = (label: string, signed: boolean, name: string | null, at?: number) => (
    <div className="flex min-h-20 flex-col gap-2 px-4 py-3">
      <p className="text-xs text-fg3">{label}</p>
      {signed ? (
        <div><Stamp title="Visa" name={name} when={fmtDateTime(at)} /></div>
      ) : (
        <p className="text-sm text-fg3">En attente</p>
      )}
    </div>
  );

  return (
    <div className="space-y-4">
      {data.runs.length > 0 && (
        <MetricsCard m={data.dayMetrics} title="Total de la journée" subtitle={data.runs.map((r) => r.articleName).join(", ")} />
      )}
      {data.runs.length > 1 && data.runs.map((r) => <MetricsCard key={r._id} m={r.metrics} title={r.articleName} subtitle={`Lot ${r.lot}`} />)}

      <Card>
        <SectionTitle>Absences et congés</SectionTitle>
        {notPresent.length === 0 ? (
          <p className="text-sm text-fg3">Tout le monde est présent</p>
        ) : (
          <ul className="divide-y divide-line">
            {notPresent.map((a) => {
              const op = opName.get(a.operatorId);
              return (
                <li key={a._id} className="flex items-center gap-3 py-2.5 text-sm">
                  <Dot tone={ATTENDANCE_INFO[a.status].tone} />
                  <span className="min-w-0 flex-1 truncate text-fg">
                    {op?.fullName ?? "?"} <span className="font-mono text-xs text-fg3">{op?.matricule}</span>
                  </span>
                  <span className="shrink-0 text-fg2">{ATTENDANCE_INFO[a.status].label}{a.motif ? ` · ${a.motif}` : ""}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Card>
        <label className="block">
          <span className="mb-3 block text-base font-medium text-fg">Observations</span>
          <Textarea
            defaultValue={day.observations ?? ""}
            disabled={!data.canEdit}
            placeholder="Pauses, incidents. Ex. pause 12:00 → 12:35"
            onBlur={(e) => {
              if (e.target.value !== (day.observations ?? "")) void run(() => setObservations({ dayId: day._id, observations: e.target.value }), "Observations enregistrées");
            }}
          />
        </label>
      </Card>

      <section className="overflow-hidden rounded-[14px] border border-line bg-card">
        <h2 className="px-4 pt-4 text-base font-medium text-fg">Visas</h2>
        <div className="mt-2 grid grid-cols-2 divide-x divide-line border-t border-line">
          {signatureSlot("Chef de ligne", !!day.chefSignedAt, data.chefName, day.chefSignedAt)}
          {signatureSlot("Resp. emballage / Dir. prod", !!day.adminSignedAt, data.adminSignerName, day.adminSignedAt)}
        </div>
      </section>

      {!isAdmin && day.status === "draft" && (
        <Card className="space-y-4">
          {(missing > 0 || incompleteChecklists.length > 0) && (
            <div className="space-y-1.5">
              {missing > 0 && (
                <p className="flex items-center gap-2 text-sm text-warn">
                  <AlertTriangle size={16} strokeWidth={1.5} aria-hidden /> Appel incomplet, {missing} opérant(s) à pointer
                </p>
              )}
              {incompleteChecklists.length > 0 && (
                <p className="flex items-center gap-2 text-sm text-warn">
                  <AlertTriangle size={16} strokeWidth={1.5} aria-hidden /> Checklist incomplète : {incompleteChecklists.map((r) => r.articleName).join(", ")}
                </p>
              )}
            </div>
          )}
          <p className="text-sm text-fg2">
            En signant, vous confirmez l'appel ({absents.length} absent(s)) et les fiches de la journée. Elles ne seront plus modifiables.
          </p>
          <Button
            block
            disabled={busy || missing > 0}
            onClick={async () => {
              if (await confirm("Signer et transmettre la journée à l'administrateur ? Elle ne sera plus modifiable.", { okLabel: "Signer" }))
                void run(() => submit({ dayId: day._id }), "Journée signée et transmise");
            }}
          >
            <PenLine size={18} strokeWidth={1.5} aria-hidden />
            Signer et transmettre
          </Button>
        </Card>
      )}

      {isAdmin && day.status === "submitted" && (
        <div className="grid grid-cols-2 gap-3">
          <Button variant="secondary" disabled={busy} onClick={() => setBackOpen(true)}>
            <Undo2 size={18} strokeWidth={1.5} aria-hidden />
            Renvoyer
          </Button>
          <Button
            disabled={busy}
            onClick={async () => {
              if (await confirm("Valider définitivement cette journée ?", { okLabel: "Valider" })) void run(() => validate({ dayId: day._id }), "Journée validée");
            }}
          >
            <StampIcon size={18} strokeWidth={1.5} aria-hidden />
            Valider (visa)
          </Button>
        </div>
      )}

      <Sheet open={backOpen} title="Renvoyer au chef de ligne" onClose={() => setBackOpen(false)}>
        <div className="space-y-4">
          <Textarea value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Ce qu'il faut corriger" />
          <Button
            block
            disabled={busy || !comment.trim()}
            onClick={async () => {
              const ok = await run(() => sendBack({ dayId: day._id, comment }), "Journée renvoyée");
              if (ok !== undefined) setBackOpen(false);
            }}
          >
            Renvoyer
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
