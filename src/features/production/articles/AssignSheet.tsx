import { useMutation } from "convex/react";
import { Check } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { Button, Sheet, useRunner } from "../../../components/ui";
import type { DayData, RunData } from "../types";
import { TaskAssigner } from "./TaskAssigner";

/** Affectation rapide d'un article existant : chaque choix est enregistré aussitôt. */
export function AssignSheet({ data, run: r, onClose }: { data: DayData; run: RunData; onClose: () => void }) {
  const setAssignment = useMutation(api.runs.setAssignment);
  const { run } = useRunner();
  const current = new Map(r.assignments.map((a) => [a.operatorId, a.task]));

  return (
    <Sheet open title={`Affectation · ${r.articleName}`} onClose={onClose}>
      <TaskAssigner data={data} value={current} isFree={(b) => b.runId === r._id || !!r.endTime} onChange={(operatorId, task) => void run(() => setAssignment({ runId: r._id, operatorId, task }))} />
      <Button block className="mt-5" variant="secondary" onClick={onClose}>
        <Check size={18} strokeWidth={1.5} aria-hidden />
        Terminé
      </Button>
    </Sheet>
  );
}
