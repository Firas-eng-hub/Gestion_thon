import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, Search } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc, Id } from "../../../convex/_generated/dataModel";
import { Button, Empty, Input, useConfirm, useRunner } from "../../components/ui";
import type { DayData } from "./types";
import { countByStatus, isWorking, type AttendanceStatus } from "../../../convex/lib/attendance";
import { AttendanceSummary } from "./AttendancePicker";
import { AppelEntry } from "./appel/AppelEntry";
import { AppelList } from "./appel/AppelList";
import { AttendanceSheet } from "./appel/AttendanceSheet";

/**
 * Appel. Chef : saisie directe dans la liste, puis « Terminer l'appel ».
 * Ensuite (et toujours pour l'admin) : liste compacte, on touche un nom (ou on le cherche)
 * pour ouvrir une fenêtre, changer le code et confirmer.
 */
export function AppelTab({ data }: { data: DayData }) {
  const setAttendance = useMutation(api.days.setAttendance);
  const markAll = useMutation(api.days.markAllPresent);
  const finish = useMutation(api.days.finishAppel);
  const me = useQuery(api.users.me);
  const confirm = useConfirm();
  const { run, busy } = useRunner();
  const [filter, setFilter] = useState("");
  const [picked, setPicked] = useState<Doc<"operators"> | null>(null);
  const { canEdit } = data;
  const dayId = data.day._id;
  const isAdmin = me?.role === "admin";
  const compact = isAdmin || !!data.day.appelDoneAt || !canEdit;

  const counts = countByStatus(data.attendance);
  const working = data.attendance.filter((a) => isWorking(a.status)).length;
  const missing = data.toPoint;
  // La ligne (opérants à pointer + ceux déjà pointés ici), puis tous les autres opérants actifs.
  const required = new Set(data.requiredIds);
  const pointed = new Set(data.attendance.map((a) => a.operatorId));
  const isMine = (o: Doc<"operators">) => required.has(o._id) || pointed.has(o._id);

  const f = filter.trim().toLowerCase();
  const ops = data.operators.filter((o) => !f || o.fullName.toLowerCase().includes(f) || o.matricule.includes(f));
  const mine = ops.filter(isMine);
  const others = ops.filter((o) => !isMine(o));
  const othersTitle = others.length > 0 && (
    <h3 className="pt-2 text-sm font-medium text-fg2">
      Autres opérants <span className="font-normal text-fg3">· à pointer seulement s'ils travaillent sur cette ligne</span>
    </h3>
  );
  const set = (operatorId: Id<"operators">, status: AttendanceStatus, motif?: string) => void run(() => setAttendance({ dayId, operatorId, status, motif }));

  if (data.operators.length === 0) return <Empty>Aucun opérant pour cette ligne. L'administrateur doit les ajouter</Empty>;

  return (
    <div className="space-y-4">
      <p className="rounded-[14px] border border-line bg-card px-4 py-3 font-mono text-sm text-fg2">
        {working} au travail · <AttendanceSummary counts={counts} />
        {missing > 0 && <span className="text-warn"> · {missing} à pointer</span>}
      </p>

      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search size={16} strokeWidth={1.5} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-fg3" />
          <Input aria-label="Rechercher" placeholder="Nom ou matricule" value={filter} onChange={(e) => setFilter(e.target.value)} className="pl-9" />
        </div>
        {canEdit && missing > 0 && (
          <Button variant="secondary" disabled={busy} onClick={() => run(() => markAll({ dayId }), "Les autres sont pointés (présents, congés prévus)")} className="shrink-0">
            Reste présent
          </Button>
        )}
      </div>

      {compact ? (
        <>
          {canEdit && <p className="text-xs text-fg3">Touchez un nom pour modifier sa présence.</p>}
          <AppelList ops={mine} data={data} onPick={setPicked} />
          {othersTitle}
          {others.length > 0 && <AppelList ops={others} data={data} onPick={setPicked} optional />}
        </>
      ) : (
        <>
          <AppelEntry ops={mine} data={data} set={set} />
          {othersTitle}
          {others.length > 0 && <AppelEntry ops={others} data={data} set={set} optional />}
          <Button
            block
            disabled={busy || missing > 0}
            onClick={async () => {
              if (await confirm("Terminer l'appel ? Ensuite, une présence se modifie en touchant le nom de l'opérant.", { okLabel: "Terminer" }))
                void run(() => finish({ dayId }), "Appel terminé");
            }}
          >
            <CheckCircle2 size={18} strokeWidth={1.5} aria-hidden />
            {missing > 0 ? `Terminer l'appel (${missing} à pointer)` : "Terminer l'appel"}
          </Button>
        </>
      )}

      {picked && <AttendanceSheet dayId={dayId} op={picked} current={data.attendance.find((a) => a.operatorId === picked._id)} onClose={() => setPicked(null)} />}
    </div>
  );
}
