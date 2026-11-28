import { useState } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Card, Empty, PageTitle, Segmented, Select, Spinner } from "../../components/ui";
import { addDaysLocal, fmtDate, fmtInt, fmtNum, fmtPct, todayLocal } from "../../lib/format";

const C = { carton: "#1f6f9f", boite: "#d97706", absent: "#dc2626", retard: "#f59e0b", cadence: "#0f3d5e" };

function Kpi({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-3">
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="text-2xl font-bold text-brand-900">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </Card>
  );
}

export function Dashboard() {
  const today = todayLocal();
  const [period, setPeriod] = useState<"1" | "7" | "30">("7");
  const [lineId, setLineId] = useState("");
  const lines = useQuery(api.referentiel.listLines);
  const from = addDaysLocal(today, -(Number(period) - 1));
  const data = useQuery(api.dashboard.overview, { from, to: today, lineId: (lineId || undefined) as Id<"lines"> | undefined });
  const purge = useQuery(api.purge.upcoming);

  const short = (d: string) => fmtDate(d, { day: "2-digit", month: "2-digit" });

  return (
    <div className="space-y-4">
      <PageTitle>Tableau de bord</PageTitle>

      {purge && purge.count > 0 && (
        <Link to="/admin/export" role="alert" className="block rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          ⚠ {purge.count} journée(s) de plus de 25 jours en attente d'export. Elles sont conservées jusqu'à l'export puis supprimées après 30 jours. <strong>Exporter maintenant →</strong>
        </Link>
      )}

      <div className="space-y-2">
        <Segmented
          value={period}
          onChange={setPeriod}
          options={[
            { value: "1", label: "Aujourd'hui" },
            { value: "7", label: "7 jours" },
            { value: "30", label: "30 jours" },
          ]}
        />
        <Select value={lineId} onChange={(e) => setLineId(e.target.value)}>
          <option value="">Toutes les lignes</option>
          {(lines ?? []).map((l) => <option key={l._id} value={l._id}>Ligne {l.site} / {l.name}</option>)}
        </Select>
      </div>

      {data === undefined ? (
        <Spinner />
      ) : (
        <>
          {data.pending > 0 && (
            <Link to="/admin/journees" className="block rounded-xl bg-brand-50 p-3 text-sm font-semibold text-brand-700 ring-1 ring-brand-100">
              {data.pending} journée(s) à valider →
            </Link>
          )}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Kpi label="Cartons" value={fmtInt(data.totals.totalCartons)} sub={`${fmtInt(data.totals.totalBoites)} boîtes`} />
            <Kpi label="Cadence" value={`${fmtNum(data.totals.cadenceCartons)}`} sub={`cartons/min · ${fmtNum(data.totals.cadenceBoites)} boîtes/min`} />
            <Kpi label="% déchet carton" value={fmtPct(data.totals.pctCarton)} sub={`CF ${fmtPct(data.totals.pctCF)} · MC ${fmtPct(data.totals.pctMC)}`} />
            <Kpi label="% déchet boîte" value={fmtPct(data.totals.pctBoite)} sub={`DS ${fmtPct(data.totals.pctDS)} · BE ${fmtPct(data.totals.pctBE)} · BQ ${fmtPct(data.totals.pctBQ)}`} />
            <Kpi label="Taux d'absence" value={fmtPct(data.tauxAbsence)} sub={`${data.daysCount} journée(s)`} />
            <Kpi label="Temps de production" value={`${fmtInt(data.totals.minutes)} min`} sub={`${fmtNum(data.totals.minutes / 60, 1)} h`} />
          </div>

          {data.byDate.length === 0 ? (
            <Empty>Aucune donnée sur la période.</Empty>
          ) : (
            <>
              {data.byDate.length > 1 && (
                <Card>
                  <p className="mb-2 font-bold">% déchet par jour</p>
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={data.byDate} margin={{ left: -20, right: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tickFormatter={short} fontSize={11} />
                      <YAxis fontSize={11} unit="%" />
                      <Tooltip formatter={(v) => fmtPct(Number(v))} labelFormatter={(d) => fmtDate(String(d))} />
                      <Legend />
                      <Line type="monotone" dataKey="pctCarton" name="Carton" stroke={C.carton} strokeWidth={2} dot />
                      <Line type="monotone" dataKey="pctBoite" name="Boîte" stroke={C.boite} strokeWidth={2} dot />
                    </LineChart>
                  </ResponsiveContainer>
                </Card>
              )}
              {data.byDate.length > 1 && (
                <Card>
                  <p className="mb-2 font-bold">Cadence (cartons/min)</p>
                  <ResponsiveContainer width="100%" height={200}>
                    <BarChart data={data.byDate} margin={{ left: -20, right: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" tickFormatter={short} fontSize={11} />
                      <YAxis fontSize={11} />
                      <Tooltip formatter={(v) => `${fmtNum(Number(v))} cartons/min`} labelFormatter={(d) => fmtDate(String(d))} />
                      <Bar dataKey="cadenceCartons" name="Cadence" fill={C.cadence} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </Card>
              )}
              <Card>
                <p className="mb-2 font-bold">Présences</p>
                <ResponsiveContainer width="100%" height={200}>
                  <BarChart data={data.byDate} margin={{ left: -20, right: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis dataKey="date" tickFormatter={short} fontSize={11} />
                    <YAxis fontSize={11} allowDecimals={false} />
                    <Tooltip labelFormatter={(d) => fmtDate(String(d))} />
                    <Legend />
                    <Bar dataKey="absents" name="Absents" stackId="a" fill={C.absent} />
                    <Bar dataKey="retards" name="Retards" stackId="a" fill={C.retard} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </>
          )}

          {data.byArticle.length > 0 && (
            <Card className="overflow-x-auto">
              <p className="mb-2 font-bold">Par article</p>
              <table className="w-full min-w-[480px] text-sm">
                <thead className="text-left text-xs uppercase text-slate-500">
                  <tr><th className="py-1">Article</th><th className="text-right">Cartons</th><th className="text-right">c/min</th><th className="text-right">% carton</th><th className="text-right">% boîte</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.byArticle.map((a) => (
                    <tr key={a.name}>
                      <td className="py-2 font-semibold">{a.name}</td>
                      <td className="text-right">{fmtInt(a.totalCartons)}</td>
                      <td className="text-right">{fmtNum(a.cadenceCartons)}</td>
                      <td className="text-right">{fmtPct(a.pctCarton)}</td>
                      <td className="text-right">{fmtPct(a.pctBoite)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {!lineId && data.byLine.length > 1 && (
            <Card className="overflow-x-auto">
              <p className="mb-2 font-bold">Par ligne</p>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-slate-100">
                  {data.byLine.map((l) => (
                    <tr key={l.name}>
                      <td className="py-2 font-semibold">{l.name}</td>
                      <td className="text-right">{fmtInt(l.totalCartons)} cartons</td>
                      <td className="text-right">{fmtNum(l.cadenceCartons)} c/min</td>
                      <td className="text-right">{fmtPct(l.pctBoite)} boîte</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}

          {data.absentees.length > 0 && (
            <Card>
              <p className="mb-2 font-bold">Absences et retards par opérant</p>
              <ul className="divide-y divide-slate-100 text-sm">
                {data.absentees.map((a) => (
                  <li key={a.matricule} className="flex justify-between py-2">
                    <span>{a.fullName} <span className="text-slate-500">({a.matricule})</span></span>
                    <span><strong className="text-red-600">{a.absences}</strong> abs. · <strong className="text-amber-600">{a.retards}</strong> ret.</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
