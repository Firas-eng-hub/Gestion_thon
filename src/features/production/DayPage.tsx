import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Badge, Spinner } from "../../components/ui";
import { fmtDate } from "../../lib/format";
import { STATUS_LABEL, STATUS_TONE } from "./types";
import { AppelTab } from "./AppelTab";
import { ArticlesTab } from "./ArticlesTab";
import { CartonTab } from "./CartonTab";
import { DatageTab } from "./DatageTab";
import { RecapTab } from "./RecapTab";

const TABS = [
  { id: "appel", label: "Appel" },
  { id: "articles", label: "Articles" },
  { id: "carton", label: "Carton" },
  { id: "datage", label: "Datage" },
  { id: "recap", label: "Visa" },
] as const;
type TabId = (typeof TABS)[number]["id"];

export function DayPage({ dayId: dayIdProp, isAdmin }: { dayId?: Id<"productionDays">; isAdmin?: boolean }) {
  const params = useParams();
  const dayId = (dayIdProp ?? params.dayId) as Id<"productionDays">;
  const data = useQuery(api.days.get, { dayId });
  const me = useQuery(api.users.me);
  const [tab, setTab] = useState<TabId>("appel");

  if (data === undefined || me === undefined) return <Spinner />;
  const admin = isAdmin ?? me?.role === "admin";
  const { day, line } = data;
  const pointes = data.attendance.length;

  return (
    <div>
      {admin && (
        <Link to="/admin/journees" className="mb-2 inline-block text-sm font-semibold text-brand-600">
          ← Journées
        </Link>
      )}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-bold capitalize text-brand-900">{fmtDate(day.date, { weekday: "long", day: "numeric", month: "long" })}</h1>
          <p className="text-sm text-slate-500">
            Ligne {line?.site} / {line?.name} · Chef : {data.chefName}
          </p>
        </div>
        <Badge tone={STATUS_TONE[day.status]}>{STATUS_LABEL[day.status]}</Badge>
      </div>

      {day.status === "draft" && day.adminComment && (
        <div role="alert" className="mb-3 rounded-xl bg-amber-50 p-3 text-sm text-amber-900 ring-1 ring-amber-200">
          <strong>Renvoyée par l'administrateur :</strong> {day.adminComment}
        </div>
      )}

      <div className="sticky top-0 z-10 -mx-3 mb-4 overflow-x-auto bg-slate-100/95 px-3 py-2 backdrop-blur sm:-mx-4 sm:px-4" role="tablist">
        <div className="flex gap-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              role="tab"
              type="button"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`min-h-11 flex-1 whitespace-nowrap rounded-xl px-3 text-sm font-semibold ${tab === t.id ? "bg-brand-700 text-white" : "bg-white text-slate-700 ring-1 ring-slate-200"}`}
            >
              {t.label}
              {t.id === "appel" && <span className="ml-1 text-xs opacity-75">{pointes}/{data.operators.length}</span>}
              {t.id === "articles" && data.runs.length > 0 && <span className="ml-1 text-xs opacity-75">{data.runs.length}</span>}
            </button>
          ))}
        </div>
      </div>

      {tab === "appel" && <AppelTab data={data} />}
      {tab === "articles" && <ArticlesTab data={data} />}
      {tab === "carton" && <CartonTab data={data} />}
      {tab === "datage" && <DatageTab data={data} />}
      {tab === "recap" && <RecapTab data={data} isAdmin={admin} />}
    </div>
  );
}
