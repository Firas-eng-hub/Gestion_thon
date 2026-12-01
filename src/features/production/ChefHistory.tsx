import { Link } from "react-router";
import { useQuery } from "convex/react";
import { ChevronRight } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import { Empty, List, PageTitle } from "../../components/ui";
import { ListSkeleton } from "../../components/Skeleton";
import { addDaysLocal, fmtDate, todayLocal } from "../../lib/format";
import { StatusBadge } from "./StatusBadge";
import { AttendanceSummary } from "./AttendancePicker";

export function ChefHistory() {
  const today = todayLocal();
  const days = useQuery(api.days.list, { from: addDaysLocal(today, -31), to: today });
  if (days === undefined) return <ListSkeleton filters={false} />;
  return (
    <div>
      <PageTitle meta="Les 30 derniers jours de votre ligne">Historique</PageTitle>
      {days.length === 0 ? (
        <Empty>Aucune journée</Empty>
      ) : (
        <List>
          {days.map((d) => (
            <li key={d._id}>
              <Link to={`/chef/historique/${d._id}`} className="flex min-h-16 items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-raised/60">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-medium first-letter:uppercase text-fg">{fmtDate(d.date)}</p>
                  <p className="font-mono text-xs text-fg3">
                    <AttendanceSummary counts={d.counts} />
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
