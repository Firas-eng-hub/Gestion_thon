import { ATTENDANCE_INFO, ATTENDANCE_STATUSES, type AttendanceStatus } from "../../../convex/lib/attendance";
import { cx } from "../../components/ui";

const SELECTED: Record<string, string> = {
  ok: "bg-card font-medium text-ok shadow-[inset_0_0_0_1px_rgb(46_125_79/0.35)]",
  warn: "bg-card font-medium text-warn shadow-[inset_0_0_0_1px_rgb(166_95_23/0.35)]",
  bad: "bg-card font-medium text-bad shadow-[inset_0_0_0_1px_rgb(179_54_47/0.35)]",
  neutral: "bg-card font-medium text-fg shadow-[0_1px_2px_rgba(17,24,39,0.08)]",
};

/** Couleur de texte d'un ton (listes). Le calendrier utilise REPORT_COLORS, une couleur par code. */
export const STATUS_TEXT: Record<string, string> = { ok: "text-ok", warn: "text-warn", bad: "text-bad", neutral: "text-fg2" };

const ROWS: AttendanceStatus[][] = [
  ["present", "absent", "autorisation"],
  ["conge", "repos", "recuperation"],
];

/** Choix du code de présence : présent / absent / autorisation, puis congé, repos, récupération. */
export function AttendancePicker({
  value,
  onChange,
  disabled,
  label,
}: {
  value: AttendanceStatus | undefined;
  onChange: (s: AttendanceStatus) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="space-y-1 rounded-[10px] bg-raised p-1">
      {ROWS.map((row, i) => (
        <div key={i} className="grid grid-cols-3 gap-1">
          {row.map((s) => {
            const info = ATTENDANCE_INFO[s];
            const on = value === s;
            return (
              <button
                key={s}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={info.label}
                title={info.label}
                disabled={disabled}
                onClick={() => onChange(s)}
                className={cx(
                  "h-10 min-w-0 truncate rounded-md px-1.5 text-sm transition-colors duration-150 disabled:opacity-60",
                  on ? SELECTED[info.tone] : "text-fg2 hover:text-fg",
                )}
              >
                {info.short}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}

/** Placeholder du motif selon le statut. */
export function motifPlaceholder(s: AttendanceStatus): string {
  switch (s) {
    case "autorisation":
      return "Heures de sortie ou motif";
    case "absent":
      return "Motif de l'absence";
    default:
      return "Motif (facultatif)";
  }
}

/** « 12 P · 1 A · 2 C » : les codes non nuls, dans l'ordre des fiches. */
export function AttendanceSummary({ counts }: { counts: Record<AttendanceStatus, number> }) {
  const parts = ATTENDANCE_STATUSES.filter((s) => counts[s] > 0 || s === "present");
  return (
    <>
      {parts.map((s, i) => (
        <span key={s} className={s === "absent" ? "text-bad" : undefined}>
          {i > 0 ? " · " : ""}
          {counts[s]} {ATTENDANCE_INFO[s].code}
        </span>
      ))}
    </>
  );
}
