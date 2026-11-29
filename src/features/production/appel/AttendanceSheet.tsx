import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Button, Input, Sheet, useConfirm, useRunner } from "../../../components/ui";
import { ATTENDANCE_INFO, type AttendanceStatus } from "../../../../convex/lib/attendance";
import { AttendancePicker, motifPlaceholder } from "../AttendancePicker";
import type { DayData } from "../types";

type Att = DayData["attendance"][number];

/** Fenêtre de correction d'une présence : choisir le code, puis confirmer le changement. */
export function AttendanceSheet({ dayId, op, current, onClose }: { dayId: DayData["day"]["_id"]; op: Doc<"operators">; current?: Att; onClose: () => void }) {
  const setAttendance = useMutation(api.days.setAttendance);
  const confirm = useConfirm();
  const { run, busy } = useRunner();
  const [status, setStatus] = useState<AttendanceStatus | undefined>(current?.status);
  const [motif, setMotif] = useState(current?.motif ?? "");
  const changed = status !== undefined && (status !== current?.status || (status !== "present" && motif.trim() !== (current?.motif ?? "")));

  async function save() {
    if (!status) return;
    const from = current ? ATTENDANCE_INFO[current.status].label : "non pointé";
    const to = ATTENDANCE_INFO[status].label + (status !== "present" && motif.trim() ? ` (${motif.trim()})` : "");
    if (!(await confirm(`Changer la présence de ${op.fullName} : ${from} → ${to} ?`, { okLabel: "Confirmer" }))) return;
    const ok = await run(() => setAttendance({ dayId, operatorId: op._id, status, motif: motif.trim() || undefined }), "Présence modifiée");
    if (ok !== undefined) onClose();
  }

  return (
    <Sheet open title={op.fullName} onClose={onClose}>
      <div className="space-y-4">
        <p className="text-sm text-fg2">
          Matricule <span className="font-mono text-fg">{op.matricule}</span> · actuellement{" "}
          <span className="font-medium text-fg">{current ? ATTENDANCE_INFO[current.status].label : "non pointé"}</span>
        </p>
        <AttendancePicker label={`Présence de ${op.fullName}`} value={status} onChange={setStatus} />
        {status && status !== "present" && <Input placeholder={motifPlaceholder(status)} value={motif} onChange={(e) => setMotif(e.target.value)} />}
        <Button block disabled={busy || !changed} onClick={() => void save()}>Enregistrer</Button>
      </div>
    </Sheet>
  );
}
