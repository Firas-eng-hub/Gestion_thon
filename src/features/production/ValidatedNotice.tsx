import { PencilLine } from "lucide-react";
import { fmtDateTime } from "../../lib/format";
import type { DayData } from "./types";

/** Journée validée : l'admin peut encore la corriger ; chaque correction est tracée (qui, quand). */
export function ValidatedNotice({ data, isAdmin }: { data: DayData; isAdmin: boolean }) {
  const { day } = data;
  if (day.status !== "validated") return null;
  const edited = day.editedAfterValidationAt;
  if (!isAdmin && !edited) return null;
  return (
    <div role="note" className="mb-4 flex gap-3 rounded-[14px] border border-line bg-raised p-4 text-sm text-fg2">
      <PencilLine size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-fg3" aria-hidden />
      <div className="space-y-1">
        {isAdmin && <p>Journée validée : vous pouvez encore la corriger (appel, articles, chariots, datage, observations). Chaque correction est enregistrée.</p>}
        {edited && (
          <p className="text-fg">
            Corrigée après validation{data.editorName ? ` par ${data.editorName}` : ""} le {fmtDateTime(edited)}
            {isAdmin ? " · à exporter de nouveau" : ""}
          </p>
        )}
      </div>
    </div>
  );
}
