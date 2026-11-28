import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Badge, Empty, PageTitle, Segmented, Spinner } from "../../components/ui";
import { addDaysLocal, fmtDate, fmtDateTime, todayLocal } from "../../lib/format";
import { STATUS_LABEL, STATUS_TONE } from "../production/types";

type F = "all" | "submitted" | "draft" | "validated";

export function DaysList() {
  const today = todayLocal();
  const days = useQuery(api.days.list, { from: addDaysLocal(today, -31), to: today });
  const [filter, setFilter] = useState<F>("submitted");
  if (days === undefined) return <Spinner />;
  const shown = filter === "all" ? days : days.filter((d) => d.status === filter);
  const count = (s: F) => days.filter((d) => d.status === s).length;

  return (
    <div>
      <PageTitle>Journées (30 jours)</PageTitle>
      <div className="mb-3">
        <Segmented<F>
          value={filter}
          onChange={setFilter}
          options={[
            { value: "submitted", label: `À valider (${count("submitted")})` },
            { value: "draft", label: `En cours (${count("draft")})` },
            { value: "validated", label: `Validées` },
            { value: "all", label: "Toutes" },
          ]}
        />
      </div>
      {shown.length === 0 && <Empty>Aucune journée.</Empty>}
      <ul className="space-y-2">
        {shown.map((d) => (
          <li key={d._id}>
            <Link to={`/admin/journee/${d._id}`} className="block rounded-2xl bg-white p-3 ring-1 ring-slate-200 active:bg-slate-50">
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold capitalize">{fmtDate(d.date)}</p>
                <Badge tone={STATUS_TONE[d.status]}>{STATUS_LABEL[d.status]}</Badge>
              </div>
              <p className="text-sm text-slate-600">Ligne {d.lineName} · {d.chefName}</p>
              <p className="text-xs text-slate-500">
                {d.presents} présents · {d.retards} retards · <span className={d.absents ? "font-semibold text-red-600" : ""}>{d.absents} absents</span>
                {d.chefSignedAt ? ` · signée le ${fmtDateTime(d.chefSignedAt)}` : ""}
                {d.exportedAt ? " · exportée" : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
