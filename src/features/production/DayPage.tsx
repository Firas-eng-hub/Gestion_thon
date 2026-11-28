import { Link, useParams } from "react-router";
import { useQuery } from "convex/react";
import { AlertTriangle, ChevronLeft, ClipboardCheck, Package } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Spinner } from "../../components/ui";
import { NextStep, SubTabs } from "./DayTabs";
import { BackHome, DayHome } from "./DayHome";
import { useDayTabs } from "./useDayTabs";
import { fmtDate } from "../../lib/format";
import { StatusBadge } from "./StatusBadge";
import { AppelTab } from "./AppelTab";
import { ArticlesTab } from "./ArticlesTab";
import { CartonTab } from "./CartonTab";
import { DatageTab } from "./DatageTab";
import { RecapTab } from "./RecapTab";


export function DayPage({ dayId: dayIdProp, isAdmin }: { dayId?: Id<"productionDays">; isAdmin?: boolean }) {
  const params = useParams();
  const dayId = (dayIdProp ?? params.dayId) as Id<"productionDays">;
  const data = useQuery(api.days.get, { dayId });
  const me = useQuery(api.users.me);
  const { section, prodTab, setSection, setProdTab, go } = useDayTabs();

  if (data === undefined || me === undefined) return <Spinner />;
  const admin = isAdmin ?? me?.role === "admin";
  const { day, line } = data;
  const missing = data.operators.length - data.attendance.length;
  const runs = data.runs.length;
  const runsWithout = (key: "entries" | "controls") => data.runs.filter((r) => r[key].length === 0).length;
  const total = (key: "entries" | "controls") => data.runs.reduce((n, r) => n + r[key].length, 0);
  const progress = (key: "entries" | "controls") => (runs === 0 ? null : runsWithout(key) ? "todo" : "done");
  const signed = day.status !== "draft";


  return (
    <div>
      {(admin || params.dayId) && (
        <Link to={admin ? "/admin/journees" : "/chef/historique"} className="-ml-1 mb-3 inline-flex h-8 items-center gap-1 text-sm text-fg2 hover:text-fg">
          <ChevronLeft size={16} strokeWidth={1.5} aria-hidden />
          {admin ? "Journées" : "Historique"}
        </Link>
      )}
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl font-medium first-letter:uppercase leading-tight text-fg">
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

      {section === "home" && (
        <DayHome
          onChoose={setSection}
          choices={[
            { id: "appel", label: "Appel", icon: ClipboardCheck, detail: `${data.attendance.length}/${data.operators.length} pointés`, done: data.operators.length > 0 && !missing, todo: missing > 0 },
            { id: "prod", label: "Production", icon: Package, detail: runs ? `${runs} article(s) · ${total("entries")} chariot(s)` : "Aucun article", done: signed },
          ]}
        />
      )}

      {section !== "home" && (
      <div className="sticky top-0 z-10 -mx-4 mb-5 space-y-1 bg-page/95 px-4 py-2 backdrop-blur-sm">
        <BackHome label={section === "appel" ? "Appel" : "Production"} onClick={() => setSection("home")} />
        {section === "prod" && (
          <SubTabs
            label="Fiches de production"
            value={prodTab}
            onChange={setProdTab}
            tabs={[
              { id: "articles", label: "Articles", count: runs ? String(runs) : null, state: runs ? null : "todo" },
              { id: "carton", label: "Carton", count: total("entries") ? String(total("entries")) : null, state: progress("entries") === "todo" ? "todo" : null },
              { id: "datage", label: "Datage", count: total("controls") ? String(total("controls")) : null, state: progress("controls") === "todo" ? "todo" : null },
              { id: "recap", label: "Visa", state: signed ? "done" : null },
            ]}
          />
        )}
      </div>
      )}

      {section === "appel" && (
        <>
          <AppelTab data={data} />
          <NextStep label="Passer à la production" hint={missing > 0 ? `Encore ${missing} opérant(s) à pointer avant la signature` : undefined} onClick={() => go("prod", "articles")} />
        </>
      )}
      {section === "prod" && prodTab === "articles" && (
        <>
          <ArticlesTab data={data} />
          {runs > 0 && <NextStep label="Mise en carton" onClick={() => setProdTab("carton")} />}
        </>
      )}
      {section === "prod" && prodTab === "carton" && (
        <>
          <CartonTab data={data} />
          <NextStep label="Datage" hint={runsWithout("entries") ? `${runsWithout("entries")} article(s) sans chariot` : undefined} onClick={() => setProdTab("datage")} />
        </>
      )}
      {section === "prod" && prodTab === "datage" && (
        <>
          <DatageTab data={data} />
          <NextStep label={signed ? "Voir le visa" : "Vérifier et signer"} hint={runsWithout("controls") ? `${runsWithout("controls")} article(s) sans contrôle de datage` : undefined} onClick={() => setProdTab("recap")} />
        </>
      )}
      {section === "prod" && prodTab === "recap" && <RecapTab data={data} isAdmin={admin} />}
    </div>
  );
}
