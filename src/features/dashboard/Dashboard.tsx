import { useState } from "react";
import { useQuery } from "convex/react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { PageTitle, Segmented, Select } from "../../components/ui";
import { DashboardSkeleton } from "../../components/Skeleton";
import { TodoCard } from "./TodoCard";
import { FG2, GRID, INK, Panel, Stat, pct, tick, tooltipStyle } from "./parts";
import { DetailPanels } from "./DetailPanels";
import { addDaysLocal, fmtDate, fmtInt, fmtNum, todayLocal } from "../../lib/format";

export function Dashboard() {
  const today = todayLocal();
  const [period, setPeriod] = useState<"1" | "7" | "30" | "90" | "365">("7");
  const [lineId, setLineId] = useState("");
  const lines = useQuery(api.referentiel.listLines);
  const from = addDaysLocal(today, -(Number(period) - 1));
  const data = useQuery(api.dashboard.overview, { from, to: today, lineId: (lineId || undefined) as Id<"lines"> | undefined });

  const short = (d: string) => fmtDate(d, { day: "2-digit", month: "2-digit" });
  const lineLabel = lineId ? `Ligne ${lines?.find((l) => l._id === lineId)?.name ?? ""}` : "Toutes les lignes";
  const periodLabel = period === "1" ? "Aujourd'hui" : period === "365" ? "12 derniers mois" : `${period} derniers jours`;
  const maxCartons = Math.max(1, ...(data?.byArticle ?? []).map((a) => a.totalCartons));

  return (
    <div className="space-y-4">
      <PageTitle meta={`${periodLabel} · ${lineLabel}`}>Tableau de bord</PageTitle>

      <TodoCard />

      <div className="space-y-3">
        <Segmented
          label="Période"
          value={period}
          onChange={setPeriod}
          options={[
            { value: "1", label: "Jour" },
            { value: "7", label: "7 j" },
            { value: "30", label: "30 j" },
            { value: "90", label: "3 mois" },
            { value: "365", label: "1 an" },
          ]}
        />
        <Select aria-label="Ligne" value={lineId} onChange={(e) => setLineId(e.target.value)}>
          <option value="">Toutes les lignes</option>
          {(lines ?? []).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
        </Select>
      </div>

      {data === undefined ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Cartons" value={fmtInt(data.totals.totalCartons)} sub={`${fmtInt(data.totals.totalBoites)} boîtes`} />
            <Stat label="Cadence, cartons/min" value={fmtNum(data.totals.cadenceCartons)} sub={`${fmtNum(data.totals.cadenceBoites, 0)} boîtes/min`} />
            <Stat label="Déchet carton" value={pct(data.totals.pctCarton)} sub={`CF ${fmtNum(data.totals.pctCF)} · MC ${fmtNum(data.totals.pctMC)}`} />
            <Stat label="Déchet boîte" value={pct(data.totals.pctBoite)} sub={`DS ${fmtNum(data.totals.pctDS)} · BE ${fmtNum(data.totals.pctBE)} · BQ ${fmtNum(data.totals.pctBQ)}`} />
          </div>

          <Panel title="Production par jour" aside={<span className="font-mono text-xs text-fg3">cartons</span>}>
            {data.byDate.length === 0 ? (
              <p className="py-12 text-center text-sm text-fg3">Aucune production sur la période</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={data.byDate} margin={{ top: 8, right: 0, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="date" tickFormatter={short} tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} width={48} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtInt(Number(v))} labelFormatter={(d) => fmtDate(String(d))} cursor={{ fill: "rgba(26,31,43,0.04)" }} />
                  <Bar dataKey="totalCartons" name="Cartons" fill={INK} radius={[3, 3, 0, 0]} maxBarSize={32} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </Panel>

          {data.byHour.length > 0 && (
            <Panel title="Cartons par heure" aside={<span className="font-mono text-xs text-fg3">heure de début du chariot</span>}>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={data.byHour} margin={{ top: 8, right: 0, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="hour" tickFormatter={(h) => `${h}h`} tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} width={48} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtInt(Number(v))} labelFormatter={(h) => `${h}h – ${Number(h) + 1}h`} cursor={{ fill: "rgba(26,31,43,0.04)" }} />
                  <Bar dataKey="cartons" name="Cartons" fill={FG2} radius={[3, 3, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </Panel>
          )}

          <Panel
            title="Déchets par jour"
            aside={
              <span className="flex items-center gap-3 text-xs text-fg3">
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-accent" />Carton</span>
                <span className="flex items-center gap-1.5"><span className="h-0.5 w-4 rounded border-t border-dashed border-fg2" />Boîte</span>
              </span>
            }
          >
            {data.byDate.length < 2 ? (
              <p className="py-12 text-center text-sm text-fg3">La courbe s'affiche à partir de deux jours de production</p>
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data.byDate} margin={{ top: 8, right: 8, bottom: 0, left: -16 }}>
                  <CartesianGrid stroke={GRID} vertical={false} />
                  <XAxis dataKey="date" tickFormatter={short} tick={tick} axisLine={false} tickLine={false} />
                  <YAxis tick={tick} axisLine={false} tickLine={false} unit="%" width={48} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(v) => pct(Number(v))} labelFormatter={(d) => fmtDate(String(d))} />
                  <Line type="monotone" dataKey="pctCarton" name="Carton" stroke={INK} strokeWidth={2} dot={{ r: 3, fill: INK, strokeWidth: 0 }} activeDot={{ r: 5 }} />
                  <Line type="monotone" dataKey="pctBoite" name="Boîte" stroke={FG2} strokeWidth={1.5} strokeDasharray="4 4" dot={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </Panel>

          {data.byArticle.length > 0 && (
            <Panel title="Par article" aside={<span className="font-mono text-xs text-fg3">cartons · c/min · % boîte</span>}>
              <ul className="space-y-3">
                {data.byArticle.map((a) => (
                  <li key={a.name}>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="truncate text-fg">{a.name}</span>
                      <span className="shrink-0 font-mono text-xs text-fg2">
                        {fmtInt(a.totalCartons)} · {fmtNum(a.cadenceCartons)} · {fmtNum(a.pctBoite)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 rounded-full bg-raised">
                      <div className="h-1 rounded-full bg-fg2/60" style={{ width: `${(a.totalCartons / maxCartons) * 100}%` }} />
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {!lineId && data.byLine.length > 1 && (
            <Panel title="Par ligne">
              <ul className="divide-y divide-line text-sm">
                {data.byLine.map((l) => (
                  <li key={l.name} className="flex items-baseline justify-between gap-3 py-2.5">
                    <span className="text-fg">{l.name}</span>
                    <span className="font-mono text-xs text-fg2">
                      {fmtInt(l.totalCartons)} cartons · {fmtNum(l.cadenceCartons)} c/min · {pct(l.pctBoite)}
                    </span>
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          <DetailPanels data={data} />
        </>
      )}
    </div>
  );
}
