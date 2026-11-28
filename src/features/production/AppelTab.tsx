import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Button, Card, Empty, Input, Segmented, useRunner } from "../../components/ui";
import type { DayData } from "./types";

type Status = "present" | "absent" | "retard";
const OPTIONS: { value: Status; label: string; tone: string }[] = [
  { value: "present", label: "Présent", tone: "bg-emerald-600 text-white ring-emerald-600" },
  { value: "retard", label: "Retard", tone: "bg-amber-500 text-white ring-amber-500" },
  { value: "absent", label: "Absent", tone: "bg-red-600 text-white ring-red-600" },
];

export function AppelTab({ data }: { data: DayData }) {
  const setAttendance = useMutation(api.days.setAttendance);
  const markAll = useMutation(api.days.markAllPresent);
  const { run, busy } = useRunner();
  const [filter, setFilter] = useState("");
  const byOp = new Map(data.attendance.map((a) => [a.operatorId, a]));
  const { canEdit } = data;
  const dayId = data.day._id;

  const counts = { present: 0, retard: 0, absent: 0 };
  for (const a of data.attendance) counts[a.status]++;
  const missing = data.operators.length - data.attendance.length;

  const ops = data.operators.filter((o) => {
    const f = filter.trim().toLowerCase();
    return !f || o.fullName.toLowerCase().includes(f) || o.matricule.includes(f);
  });

  const set = (operatorId: Id<"operators">, status: Status, motif?: string) =>
    run(() => setAttendance({ dayId, operatorId, status, motif }));

  if (data.operators.length === 0) return <Empty>Aucun opérant sur cette ligne. L'administrateur doit les ajouter.</Empty>;

  return (
    <div className="space-y-3">
      <Card className="grid grid-cols-4 gap-2 text-center">
        <div><p className="text-2xl font-bold text-emerald-700">{counts.present}</p><p className="text-xs text-slate-500">Présents</p></div>
        <div><p className="text-2xl font-bold text-amber-600">{counts.retard}</p><p className="text-xs text-slate-500">Retards</p></div>
        <div><p className="text-2xl font-bold text-red-600">{counts.absent}</p><p className="text-xs text-slate-500">Absents</p></div>
        <div><p className="text-2xl font-bold text-slate-500">{missing}</p><p className="text-xs text-slate-500">Non pointés</p></div>
      </Card>

      <div className="flex gap-2">
        <Input placeholder="Rechercher (nom, matricule)" value={filter} onChange={(e) => setFilter(e.target.value)} />
        {canEdit && missing > 0 && (
          <Button variant="secondary" disabled={busy} onClick={() => run(() => markAll({ dayId }), "Opérants restants marqués présents")} className="shrink-0">
            Reste présent
          </Button>
        )}
      </div>

      <ul className="space-y-2">
        {ops.map((o) => {
          const a = byOp.get(o._id);
          return (
            <li key={o._id} className={`rounded-2xl bg-white p-3 ring-1 ${a ? "ring-slate-200" : "ring-2 ring-amber-300"}`}>
              <div className="mb-2 flex items-baseline justify-between gap-2">
                <p className="font-semibold">{o.fullName}</p>
                <p className="text-xs text-slate-500">MAT {o.matricule}</p>
              </div>
              <Segmented value={a?.status} options={OPTIONS} disabled={!canEdit} onChange={(s) => void set(o._id, s, a?.motif)} />
              {a && a.status !== "present" && (
                <Input
                  className="mt-2"
                  placeholder={a.status === "absent" ? "Motif de l'absence (facultatif)" : "Heure d'arrivée / motif"}
                  defaultValue={a.motif ?? ""}
                  disabled={!canEdit}
                  onBlur={(e) => {
                    if (e.target.value !== (a.motif ?? "")) void set(o._id, a.status, e.target.value);
                  }}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
