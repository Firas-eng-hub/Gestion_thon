import { useState } from "react";
import type { Doc } from "../../../../convex/_generated/dataModel";
import { Pencil } from "lucide-react";
import { Badge, Button, Sheet, cx } from "../../../components/ui";
import { WEEKDAYS } from "../../../../convex/lib/attendance";
import { OperatorForm } from "./OperatorForm";
import { PresenceCalendar } from "./PresenceCalendar";

/** Fiche de l'opérant : informations et calendrier de présence ; formulaire pour un nouvel opérant ou « Modifier ». */
export function OperatorSheet({ op, lines, onClose }: { op: Doc<"operators"> | null; lines: Doc<"lines">[]; onClose: () => void }) {
  const [editing, setEditing] = useState(op === null);
  if (!op || editing) {
    return (
      <Sheet open title={op ? "Modifier l'opérant" : "Nouvel opérant"} onClose={onClose}>
        <OperatorForm op={op} lines={lines} onDone={op ? () => setEditing(false) : onClose} />
      </Sheet>
    );
  }
  const line = lines.find((l) => l._id === op.lineId);
  const info: [string, string, boolean][] = [
    ["Matricule", op.matricule, true],
    ["Site", op.site || "—", false],
    ["Ligne", line ? `${line.site} / ${line.name}` : "Sans ligne", false],
    ["Jour de congé", op.dayOff !== undefined ? WEEKDAYS[op.dayOff] : "—", false],
  ];
  return (
    <Sheet open title={op.fullName} onClose={onClose}>
      <div className="space-y-5">
        <div className="flex items-start gap-3">
          <dl className="grid flex-1 grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {info.map(([k, val, mono]) => (
              <div key={k} className="min-w-0">
                <dt className="text-xs text-fg3">{k}</dt>
                <dd className={cx("truncate text-fg", mono && "font-mono")}>{val}</dd>
              </div>
            ))}
          </dl>
          <div className="flex shrink-0 flex-col items-end gap-2">
            {!op.active && <Badge tone="bad">Désactivé</Badge>}
            <Button size="sm" variant="secondary" onClick={() => setEditing(true)}>
              <Pencil size={16} strokeWidth={1.5} aria-hidden />
              Modifier
            </Button>
          </div>
        </div>
        <PresenceCalendar op={op} />
      </div>
    </Sheet>
  );
}
