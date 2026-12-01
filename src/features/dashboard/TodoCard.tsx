import type { ReactNode } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { Archive, CheckCircle2, ChevronRight, CircleDashed, Download, Inbox, Undo2 } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { cx } from "../../components/ui";
import { Bone } from "../../components/Skeleton";
import { addDaysLocal, fmtDate, todayLocal } from "../../lib/format";

type Tone = "accent" | "bad" | "muted";
const TONE: Record<Tone, string> = { accent: "text-accent", bad: "text-bad", muted: "text-fg3" };
const icon = (I: typeof Inbox) => <I size={18} strokeWidth={1.5} aria-hidden />;

function Row({ to, ic, tone, children }: { to?: string; ic: ReactNode; tone: Tone; children: ReactNode }) {
  const body = (
    <>
      <span className={cx("shrink-0", TONE[tone])}>{ic}</span>
      <span className="min-w-0 flex-1">{children}</span>
      {to && <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />}
    </>
  );
  const cls = cx("flex min-h-14 items-center gap-3 px-4 py-3 text-sm text-fg", tone === "bad" && "bg-bad/5");
  return <li>{to ? <Link to={to} className={cx(cls, "transition-colors duration-150 hover:bg-raised/60")}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}

/**
 * « À faire » en tête du tableau de bord : ce qui attend l'admin, sur les 30 derniers jours,
 * indépendamment de la période choisie plus bas. Un toucher mène à l'écran concerné.
 */
export function TodoCard() {
  const today = todayLocal();
  const days = useQuery(api.days.list, { from: addDaysLocal(today, -31), to: today });
  const lines = useQuery(api.referentiel.listLines);
  const purge = useQuery(api.purge.upcoming);

  if (days === undefined || lines === undefined || purge === undefined) {
    return <Bone className="h-28 w-full rounded-[14px]" />;
  }
  const toValidate = days.filter((d) => d.status === "submitted").length;
  const sentBack = days.filter((d) => d.status === "draft" && d.adminComment).length;
  const toExport = days.filter((d) => d.status === "validated" && !d.exportedAt).length;
  const openedToday = new Set(days.filter((d) => d.date === today).map((d) => d.lineId));
  const notOpened = lines.filter((l) => l.active && !openedToday.has(l._id));
  const nothing = !toValidate && !sentBack && !toExport && !purge.count && !notOpened.length;

  return (
    <section aria-labelledby="todo-title" className="overflow-hidden rounded-[14px] border border-line bg-card">
      <h2 id="todo-title" className="px-4 pt-4 text-base font-medium text-fg">À faire</h2>
      {nothing ? (
        <p className="flex items-center gap-2 px-4 pb-4 pt-2 text-sm text-fg2">
          <CheckCircle2 size={18} strokeWidth={1.5} className="text-ok" aria-hidden /> Rien en attente pour le moment
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line border-t border-line">
          {purge.count > 0 && (
            <Row to="/admin/export" tone="bad" ic={icon(Archive)}>
              <span className="font-medium">{purge.count} journée(s) à exporter avant suppression</span>
              {purge.purgeDateOfOldest && <span className="block text-xs text-fg3">Première suppression le {fmtDate(purge.purgeDateOfOldest)}</span>}
            </Row>
          )}
          {toValidate > 0 && (
            <Row to="/admin/journees" tone="accent" ic={icon(Inbox)}>
              <span className="font-medium">{toValidate} journée(s) à valider</span>
            </Row>
          )}
          {toExport > 0 && (
            <Row to="/admin/export" tone="accent" ic={icon(Download)}>
              {toExport} journée(s) validée(s) pas encore exportée(s)
            </Row>
          )}
          {sentBack > 0 && (
            <Row to="/admin/journees" tone="muted" ic={icon(Undo2)}>
              {sentBack} journée(s) renvoyée(s), en attente de correction du chef
            </Row>
          )}
          {notOpened.length > 0 && (
            <Row tone="muted" ic={icon(CircleDashed)}>
              Pas encore ouverte aujourd'hui
              <span className="block truncate text-xs text-fg3">{notOpened.map((l) => `Ligne ${l.site} / ${l.name}`).join(" · ")}</span>
            </Row>
          )}
        </ul>
      )}
    </section>
  );
}
