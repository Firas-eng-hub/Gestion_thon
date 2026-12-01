import { useMutation } from "convex/react";
import { AlertTriangle, CheckCircle2, ChevronRight, PenLine, XCircle } from "lucide-react";
import { api } from "../../../../convex/_generated/api";
import { isWorking } from "../../../../convex/lib/attendance";
import { Button, Sheet, cx, useRunner } from "../../../components/ui";
import { fmtInt, fmtNum } from "../../../lib/format";
import { haptic } from "../../../lib/haptics";
import type { DayData } from "../types";
import { useDayTabs } from "../useDayTabs";

type Check = { tone: "ok" | "warn" | "bad"; text: string };

/** Contrôles avant signature : « bad » bloque la signature, « warn » la laisse passer. */
function dayChecks(data: DayData): Check[] {
  const checks: Check[] = [];
  const present = data.attendance.filter((a) => isWorking(a.status)).length;
  const absent = data.attendance.filter((a) => a.status === "absent").length;
  checks.push(
    data.toPoint > 0
      ? { tone: "bad", text: `Appel incomplet : ${data.toPoint} opérant(s) à pointer` }
      : { tone: "ok", text: `Appel complet · ${present} présent(s), ${absent} absent(s)` },
  );
  if (data.runs.length === 0) checks.push({ tone: "warn", text: "Aucun article saisi" });
  else checks.push({ tone: "ok", text: `${data.runs.length} article(s) · ${data.runs.reduce((n, r) => n + r.entries.length, 0)} chariot(s)` });
  const names = (rs: DayData["runs"]) => rs.map((r) => r.articleName).join(", ");
  const open = data.runs.filter((r) => !r.endTime);
  if (open.length) checks.push({ tone: "warn", text: `Sans heure de fin : ${names(open)}` });
  const noEntries = data.runs.filter((r) => r.entries.length === 0);
  if (noEntries.length) checks.push({ tone: "warn", text: `Sans chariot : ${names(noEntries)}` });
  const noControls = data.runs.filter((r) => r.controls.length === 0);
  if (noControls.length) checks.push({ tone: "warn", text: `Sans contrôle de datage : ${names(noControls)}` });
  const checklist = data.runs.filter((r) => Object.values(r.checklist).some((v) => !v));
  if (checklist.length) checks.push({ tone: "warn", text: `Checklist incomplète : ${names(checklist)}` });
  return checks;
}

const ICONS = { ok: CheckCircle2, warn: AlertTriangle, bad: XCircle };
const TONES = { ok: "text-ok", warn: "text-warn", bad: "text-bad" };

/** Récapitulatif avant le visa du chef : chiffres clés, contrôles, puis « Signer et transmettre ». */
export function SignSheet({ data, open, onClose }: { data: DayData; open: boolean; onClose: () => void }) {
  const submit = useMutation(api.days.submit);
  const { run, busy } = useRunner();
  const { setSection } = useDayTabs();
  const m = data.dayMetrics;
  const checks = dayChecks(data);
  const blocked = checks.some((c) => c.tone === "bad");
  const warnings = checks.filter((c) => c.tone === "warn").length;

  async function sign() {
    let done = false;
    await run(async () => {
      await submit({ dayId: data.day._id });
      done = true;
    }, "Journée signée et transmise");
    if (!done) return;
    haptic("success");
    onClose();
  }

  const figure = (label: string, value: string) => (
    <div className="px-3 py-3">
      <p className="text-xs text-fg3">{label}</p>
      <p className="mt-0.5 font-mono text-lg text-fg">{value}</p>
    </div>
  );

  return (
    <Sheet open={open} title="Vérifier avant de signer" onClose={onClose}>
      <div className="space-y-4">
        {data.runs.length > 0 && (
          <div className="grid grid-cols-2 divide-x divide-y divide-line overflow-hidden rounded-[14px] border border-line [&>*:nth-child(2n+1)]:border-l-0">
            {figure("Cartons", fmtInt(m.totalCartons))}
            {figure("Boîtes", fmtInt(m.totalBoites))}
            {figure("Cadence", `${fmtNum(m.cadenceCartons)} c/min`)}
            {figure("Déchets carton · boîte", `${fmtNum(m.pctCarton)} · ${fmtNum(m.pctBoite)} %`)}
          </div>
        )}
        <ul className="space-y-2.5">
          {checks.map((c, i) => {
            const Icon = ICONS[c.tone];
            return (
              <li key={i} className="flex items-start gap-2.5 text-sm text-fg">
                <Icon size={18} strokeWidth={1.5} aria-hidden className={cx("mt-px shrink-0", TONES[c.tone])} />
                <span>{c.text}</span>
              </li>
            );
          })}
        </ul>
        <p className="text-sm text-fg2">
          {blocked
            ? "Terminez l'appel pour pouvoir signer."
            : warnings
              ? "Vous pouvez signer malgré les points en orange. La journée ne sera plus modifiable."
              : "Tout est en ordre. Une fois signée, la journée ne sera plus modifiable."}
        </p>
        <div className="space-y-2">
          {blocked ? (
            <Button
              block
              onClick={() => {
                onClose();
                setSection("appel");
              }}
            >
              Aller à l'appel
              <ChevronRight size={18} strokeWidth={1.5} aria-hidden />
            </Button>
          ) : (
            <Button block disabled={busy} onClick={() => void sign()}>
              <PenLine size={18} strokeWidth={1.5} aria-hidden />
              Signer et transmettre
            </Button>
          )}
          <Button block variant="ghost" onClick={onClose}>
            Revenir aux fiches
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
