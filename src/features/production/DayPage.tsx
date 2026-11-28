import { useState } from "react";
import { Link, useParams } from "react-router";
import { useQuery } from "convex/react";
import { AlertTriangle, ChevronLeft } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Spinner, cx } from "../../components/ui";
import { fmtDate } from "../../lib/format";
import { StatusBadge } from "./StatusBadge";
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

  const count = (id: TabId) => {
    if (id === "appel") return `${data.attendance.length}/${data.operators.length}`;
    if (id === "articles" && data.runs.length) return String(data.runs.length);
    return null;
  };

  return (
    <div>
      {admin && (
        <Link to="/admin/journees" className="-ml-1 mb-3 inline-flex h-8 items-center gap-1 text-sm text-fg2 hover:text-fg">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
          Journées
        </Link>
      )}
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-medium capitalize leading-tight text-fg">
            {fmtDate(day.date, { weekday: "long", day: "numeric", month: "long" })}
          </h1>
          <p className="mt-1 text-sm text-fg2">
            Ligne {line?.site} / {line?.name} · {data.chefName}
          </p>
        </div>
        <StatusBadge status={day.status} />
      </div>

      {day.status === "draft" && day.adminComment && (
        <div role="alert" className="mb-4 flex gap-3 rounded-[14px] border border-warn/20 bg-[#fdf6ec] p-4 text-sm text-fg">
          <AlertTriangle size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-warn" aria-hidden />
          <p><span className="font-medium">Renvoyée par l'administrateur</span> · {day.adminComment}</p>
        </div>
      )}

      <div className="sticky top-0 z-10 -mx-4 mb-5 bg-page/95 px-4 py-2 backdrop-blur-sm">
        <div role="tablist" className="flex gap-1 rounded-[10px] bg-raised p-1">
          {TABS.map((t) => {
            const on = tab === t.id;
            const c = count(t.id);
            return (
              <button
                key={t.id}
                role="tab"
                type="button"
                aria-selected={on}
                onClick={() => setTab(t.id)}
                className={cx(
                  "flex h-10 min-w-0 flex-1 items-center justify-center gap-1 rounded-md px-1 text-sm transition-colors duration-150",
                  on ? "bg-card font-medium text-fg shadow-[0_1px_2px_rgba(17,24,39,0.08)]" : "text-fg2 hover:text-fg",
                )}
              >
                {t.label}
                {c && <span className="font-mono text-xs font-normal text-fg3">{c}</span>}
              </button>
            );
          })}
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
