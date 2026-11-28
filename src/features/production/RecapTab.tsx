import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Sheet, Textarea, useConfirm, useRunner } from "../../components/ui";
import { fmtDateTime } from "../../lib/format";
import { MetricsCard } from "./MetricsCard";
import type { DayData } from "./types";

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
  const retards = data.attendance.filter((a) => a.status === "retard");
  const missing = data.operators.length - data.attendance.length;
  const incompleteChecklists = data.runs.filter((r) => Object.values(r.checklist).some((v) => !v));

  return (
    <div className="space-y-3">
      {data.runs.length > 0 && <MetricsCard m={data.dayMetrics} title="Total de la journée" />}
      {data.runs.length > 1 &&
        data.runs.map((r) => <MetricsCard key={r._id} m={r.metrics} title={`${r.articleName} · lot ${r.lot}`} />)}

      <Card>
        <p className="mb-2 font-bold">Absences et retards</p>
        {absents.length === 0 && retards.length === 0 ? (
          <p className="text-sm text-slate-500">Aucune absence ni retard.</p>
        ) : (
          <ul className="space-y-1 text-sm">
            {[...absents, ...retards].map((a) => (
              <li key={a._id} className="flex justify-between gap-2">
                <span>
                  <span className={a.status === "absent" ? "font-semibold text-red-700" : "font-semibold text-amber-700"}>
                    {a.status === "absent" ? "Absent" : "Retard"}
                  </span>{" "}
                  {opName.get(a.operatorId)?.fullName ?? "?"} ({opName.get(a.operatorId)?.matricule})
                </span>
                <span className="text-slate-500">{a.motif}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card>
        <label className="block">
          <span className="mb-1 block font-bold">Observations (pauses, incidents…)</span>
          <Textarea
            defaultValue={day.observations ?? ""}
            disabled={!data.canEdit}
            placeholder="ex. Pause 12:00 → 12:35"
            onBlur={(e) => {
              if (e.target.value !== (day.observations ?? "")) void run(() => setObservations({ dayId: day._id, observations: e.target.value }), "Observations enregistrées");
            }}
          />
        </label>
      </Card>

      <Card>
        <p className="mb-2 font-bold">Visas</p>
        <ul className="space-y-1 text-sm">
          <li>
            Chef de ligne : {day.chefSignedAt ? <strong className="text-emerald-700">✔ {data.chefName}, le {fmtDateTime(day.chefSignedAt)}</strong> : <span className="text-slate-500">non signé</span>}
          </li>
          <li>
            Resp. emballage / Dir. prod :{" "}
            {day.adminSignedAt ? <strong className="text-emerald-700">✔ {data.adminSignerName}, le {fmtDateTime(day.adminSignedAt)}</strong> : <span className="text-slate-500">non signé</span>}
          </li>
        </ul>
      </Card>

      {!isAdmin && day.status === "draft" && (
        <Card className="space-y-3">
          {missing > 0 && <p className="text-sm font-semibold text-amber-700">⚠ Appel incomplet : {missing} opérant(s) non pointé(s).</p>}
          {incompleteChecklists.length > 0 && (
            <p className="text-sm text-amber-700">⚠ Checklist incomplète : {incompleteChecklists.map((r) => r.articleName).join(", ")}</p>
          )}
          <p className="text-sm text-slate-600">
            En signant, vous confirmez l'appel ({absents.length} absent(s), {retards.length} retard(s)) et les fiches de la journée. Elles ne seront plus modifiables.
          </p>
          <Button
            block
            variant="success"
            disabled={busy || missing > 0}
            onClick={async () => {
              if (await confirm("Signer et transmettre la journée à l'administrateur ? Elle ne sera plus modifiable.", { okLabel: "Signer" })) void run(() => submit({ dayId: day._id }), "Journée signée et transmise");
            }}
          >
            ✍ Signer et transmettre
          </Button>
        </Card>
      )}

      {isAdmin && day.status === "submitted" && (
        <Card className="space-y-2">
          <Button
            block
            variant="success"
            disabled={busy}
            onClick={async () => {
              if (await confirm("Valider définitivement cette journée ?", { okLabel: "Valider" })) void run(() => validate({ dayId: day._id }), "Journée validée");
            }}
          >
            ✔ Valider (visa)
          </Button>
          <Button block variant="secondary" disabled={busy} onClick={() => setBackOpen(true)}>
            Renvoyer au chef
          </Button>
        </Card>
      )}

      <Sheet open={backOpen} title="Renvoyer au chef de ligne" onClose={() => setBackOpen(false)}>
        <div className="space-y-3">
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
