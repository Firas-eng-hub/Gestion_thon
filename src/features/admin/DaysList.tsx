import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { ChevronRight } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Empty, List, PageTitle, Segmented } from "../../components/ui";
import { ListSkeleton } from "../../components/Skeleton";
import { addDaysLocal, fmtDate, fmtDateTime, todayLocal } from "../../lib/format";
import { StatusBadge } from "../production/StatusBadge";
import { AttendanceSummary } from "../production/AttendancePicker";

type F = "all" | "submitted" | "draft" | "validated";

export function DaysList() {
  const today = todayLocal();
  const days = useQuery(api.days.list, { from: addDaysLocal(today, -31), to: today });
  const [filter, setFilter] = useState<F>("submitted");
  if (days === undefined) return <ListSkeleton />;
  const shown = filter === "all" ? days : days.filter((d) => d.status === filter);
  const count = (s: F) => days.filter((d) => d.status === s).length;
  const n = (s: F) => <span className="ml-1 font-mono text-xs font-normal text-fg3">{count(s)}</span>;

  return (
    <div>
      <PageTitle meta="30 derniers jours, toutes lignes">Journées</PageTitle>
      <div className="mb-4">
        <Segmented<F>
          label="Filtrer"
          value={filter}
          onChange={setFilter}
          options={[
            { value: "submitted", label: <>À valider{n("submitted")}</> },
            { value: "draft", label: <>En cours{n("draft")}</> },
            { value: "validated", label: "Validées" },
            { value: "all", label: "Toutes" },
          ]}
        />
      </div>
      {shown.length === 0 ? (
        <Empty>Aucune journée</Empty>
      ) : (
        <List>
          {shown.map((d) => (
            <li key={d._id}>
              <Link to={`/admin/journee/${d._id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-raised/60">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium first-letter:uppercase text-fg">{fmtDate(d.date)}</p>
                  <p className="truncate text-sm text-fg2">Ligne {d.lineName} · {d.chefName}</p>
                  <p className="font-mono text-xs text-fg3">
                    <AttendanceSummary counts={d.counts} />
                    {d.chefSignedAt ? ` · signée ${fmtDateTime(d.chefSignedAt)}` : ""}
                    {d.exportedAt ? " · exportée" : ""}
                  </p>
                </div>
                <StatusBadge status={d.status} />
                <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
              </Link>
            </li>
          ))}
        </List>
      )}
    </div>
  );
}
