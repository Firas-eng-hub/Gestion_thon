import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Badge, Empty, PageTitle, Spinner } from "../../components/ui";
import { addDaysLocal, fmtDate, todayLocal } from "../../lib/format";
import { STATUS_LABEL, STATUS_TONE } from "./types";

export function ChefHistory() {
  const today = todayLocal();
  const days = useQuery(api.days.list, { from: addDaysLocal(today, -31), to: today });
  if (days === undefined) return <Spinner />;
  return (
    <div>
      <PageTitle>Mes 30 derniers jours</PageTitle>
      {days.length === 0 && <Empty>Aucune journée.</Empty>}
      <ul className="space-y-2">
        {days.map((d) => (
          <li key={d._id}>
            <Link to={`/chef/journee/${d._id}`} className="flex items-center justify-between rounded-2xl bg-white p-3 ring-1 ring-slate-200 active:bg-slate-50">
              <div>
                <p className="font-semibold capitalize">{fmtDate(d.date)}</p>
                <p className="text-xs text-slate-500">
                  {d.presents} présents · {d.retards} retards · {d.absents} absents
                </p>
              </div>
              <Badge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Badge>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
