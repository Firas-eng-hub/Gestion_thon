import type { FunctionReturnType } from "convex/server";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { api } from "../../../convex/_generated/api";
import { Dot } from "../../components/ui";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../../../convex/lib/attendance";
import { REPORT_COLORS } from "../../../convex/lib/reportStats";
import { fmtDate, fmtInt, fmtNum } from "../../lib/format";
import { ATT_COLORS, BAD, CHECKLIST_SHORT, Donut, FG2, GRID, INK, MUTED, Panel, WARN, pct, tick, tooltipStyle } from "./parts";

export type Overview = NonNullable<FunctionReturnType<typeof api.dashboard.overview>>;

const short = (d: string) => fmtDate(d, { day: "2-digit", month: "2-digit" });

/** Bas du tableau de bord : déchets, journées, appel, affectations, checklist et présences. */
export function DetailPanels({ data }: { data: Overview }) {
  return (
    <>
        {data.totals.totalDC + data.totals.totalDB > 0 && (
          <Panel title="Déchets par type" aside={<span className="font-mono text-xs text-fg3">quantités</span>}>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart
                layout="vertical"
                data={[
                  { code: "CF", label: "Cartons fournisseurs", value: data.totals.qteCF },
                  { code: "MC", label: "Mise en carton", value: data.totals.qteMC },
                  { code: "DS", label: "Défaut de sertissage", value: data.totals.qteDS },
                  { code: "BE", label: "Boîte emballage", value: data.totals.qteBE },
                  { code: "BQ", label: "Boîte pour qualité", value: data.totals.qteBQ },
                ]}
                margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
              >
                <CartesianGrid stroke={GRID} horizontal={false} />
                <XAxis type="number" tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="code" tick={tick} axisLine={false} tickLine={false} width={32} />
                <Tooltip contentStyle={tooltipStyle} formatter={(v) => fmtInt(Number(v))} labelFormatter={(_, p) => (p?.[0]?.payload ? `${p[0].payload.code} · ${p[0].payload.label}` : "")} cursor={{ fill: "rgba(26,31,43,0.04)" }} />
                <Bar dataKey="value" name="Quantité" radius={[0, 3, 3, 0]} maxBarSize={22}>
                  {["CF", "MC", "DS", "BE", "BQ"].map((c, i) => <Cell key={c} fill={i < 2 ? INK : FG2} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="mt-2 text-xs text-fg3">Bleu : déchets carton · gris : déchets boîte</p>
          </Panel>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Panel title="Journées">
            <Donut
              total={data.daysCount}
              unit="journées"
              data={[
                { name: "Validées", value: data.statuses.validated, color: INK },
                { name: "À valider", value: data.statuses.submitted, color: WARN },
                { name: "Brouillons", value: data.statuses.draft, color: MUTED },
              ]}
            />
          </Panel>
          <Panel title="Appel">
            <Donut
              total={ATTENDANCE_STATUSES.reduce((n, s) => n + data.attendanceTotals[s], 0)}
              unit="pointages"
              data={ATTENDANCE_STATUSES.filter((s) => s === "present" || s === "absent" || data.attendanceTotals[s] > 0).map((s) => ({
                name: ATTENDANCE_INFO[s].label,
                value: data.attendanceTotals[s],
                color: ATT_COLORS[s],
              }))}
            />
          </Panel>
        </div>

        {data.tasks.R + data.tasks.S + data.tasks.P > 0 && (
          <Panel title="Affectations par tâche" aside={<span className="font-mono text-xs text-fg3">FOR-PRD-024</span>}>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart
                layout="vertical"
                data={[
                  { name: "Remplissage", value: data.tasks.R },
                  { name: "Scotcheuse", value: data.tasks.S },
                  { name: "Palettisation", value: data.tasks.P },
                ]}
                margin={{ top: 0, right: 16, bottom: 0, left: 0 }}
              >
                <CartesianGrid stroke={GRID} horizontal={false} />
                <XAxis type="number" tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                <YAxis type="category" dataKey="name" tick={{ ...tick, fontFamily: "IBM Plex Sans, sans-serif" }} axisLine={false} tickLine={false} width={96} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: "rgba(26,31,43,0.04)" }} />
                <Bar dataKey="value" name="Affectations" fill={INK} radius={[0, 3, 3, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </Panel>
        )}

        {data.runsCount > 0 && (
          <Panel title="Checklist nouvel article" aside={<span className="font-mono text-xs text-fg3">{data.runsCount} article(s) · FOR-PRD-023</span>}>
            <ul className="space-y-3">
              {data.checklist.map((c) => (
                <li key={c.key}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <span className="truncate text-fg">{CHECKLIST_SHORT[c.key] ?? c.key}</span>
                    <span className="shrink-0 font-mono text-xs text-fg2">{fmtNum(c.pct, 0)} %</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-raised">
                    <div className={`h-1.5 rounded-full ${c.pct >= 100 ? "bg-ok" : c.pct >= 80 ? "bg-accent" : "bg-warn"}`} style={{ width: `${c.pct}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        <Panel title="Présences" aside={<span className="font-mono text-xs text-fg3">absence {pct(data.tauxAbsence)}</span>}>
          {data.byDate.length > 1 && (
            <ResponsiveContainer width="100%" height={120}>
              <BarChart data={data.byDate} margin={{ top: 0, right: 0, bottom: 0, left: -24 }}>
                <CartesianGrid stroke={GRID} vertical={false} />
                <XAxis dataKey="date" tickFormatter={short} tick={tick} axisLine={false} tickLine={false} />
                <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} width={40} />
                <Tooltip contentStyle={tooltipStyle} labelFormatter={(d) => fmtDate(String(d))} cursor={{ fill: "rgba(17,24,39,0.04)" }} />
                <Bar dataKey="absents" name="Absents" stackId="a" fill={BAD} />
                <Bar dataKey="conges" name="Congés, repos" stackId="a" fill={REPORT_COLORS.conge.bar} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
          {data.absentees.length === 0 ? (
            <p className="text-sm text-fg3">Aucune absence ni autorisation sur la période</p>
          ) : (
            <ul className={`divide-y divide-line text-sm ${data.byDate.length > 1 ? "mt-4 border-t border-line" : ""}`}>
              {data.absentees.map((a) => (
                <li key={a.matricule} className="flex items-center gap-3 py-2.5">
                  <span className="w-12 shrink-0 font-mono text-xs text-fg3">{a.matricule}</span>
                  <span className="min-w-0 flex-1 truncate text-fg">{a.fullName}</span>
                  <span className="flex shrink-0 items-center gap-3 font-mono text-xs text-fg2">
                    <span className="flex items-center gap-1.5"><Dot tone="bad" />{a.absences}</span>
                    <span className="flex items-center gap-1.5" title="Autorisations"><Dot tone="warn" />{a.autorisations}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
    </>
  );
}
