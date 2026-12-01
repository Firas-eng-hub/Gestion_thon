import { useState, type ReactNode } from "react";
import { Link } from "react-router";
import { useQuery } from "convex/react";
import { Archive, ChevronRight, Inbox } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";
import { Dot, PageTitle, Segmented, Select, Spinner } from "../../components/ui";
import { ATTENDANCE_INFO, ATTENDANCE_STATUSES } from "../../../convex/lib/attendance";
import { REPORT_COLORS } from "../../../convex/lib/reportStats";
import { addDaysLocal, fmtDate, fmtInt, fmtNum, todayLocal } from "../../lib/format";

const INK = "#1a2740";
const FG2 = "#4a4f5c";
const GRID = "rgba(26,31,43,0.08)";
const BAD = "#b3362f";
const tick = { fill: "#656873", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" };
const tooltipStyle = { borderRadius: 10, border: "1px solid rgba(17,24,39,0.14)", boxShadow: "0 8px 24px rgba(0,0,0,0.06)", fontSize: 13 };
const pct = (n: number) => `${fmtNum(n, 2)} %`;
const WARN = "#a65f17";
const MUTED = "#c9c5bc";

/** Libellés courts des 7 points FOR-PRD-023, pour le graphique. */
const CHECKLIST_SHORT: Record<string, string> = {
  eliminationAncienArticle: "Élimination ancien article",
  cartonSemiComplet: "Carton semi complet",
  nettoyageLigne: "Nettoyage de ligne",
  preparationNouvelArticle: "Préparation nouvel article",
  verificationDatage: "Vérification datage",
  controle5Premiers: "Contrôle 5 premiers",
  suiviEffectifs: "Suivi des effectifs",
};

/** Mêmes couleurs que les rapports e-mail et l'Excel (convex/lib/reportStats.ts). */
const ATT_COLORS = Object.fromEntries(Object.entries(REPORT_COLORS).map(([s, c]) => [s, c.bar])) as Record<keyof typeof REPORT_COLORS, string>;

/** Anneau avec légende : une part par catégorie, total au centre. */
function Donut({ data, total, unit }: { data: { name: string; value: number; color: string }[]; total: number; unit: string }) {
  return (
    <div>
      <div className="relative">
        <ResponsiveContainer width="100%" height={150}>
          <PieChart>
            <Pie data={total === 0 ? [{ name: "", value: 1, color: MUTED }] : data} dataKey="value" nameKey="name" innerRadius={46} outerRadius={64} stroke="none" isAnimationActive={false}>
              {(total === 0 ? [{ color: MUTED }] : data).map((d, i) => <Cell key={i} fill={d.color} />)}
            </Pie>
            {total > 0 && <Tooltip contentStyle={tooltipStyle} />}
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          <div>
            <p className="font-mono text-lg font-medium leading-6 text-fg">{fmtInt(total)}</p>
            <p className="text-xs text-fg3">{unit}</p>
          </div>
        </div>
      </div>
      <ul className="mt-2 space-y-1 text-xs">
        {data.map((d) => (
          <li key={d.name} className="flex items-center gap-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: d.color }} />
            <span className="flex-1 text-fg2">{d.name}</span>
            <span className="font-mono text-fg">{fmtInt(d.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-[14px] border border-line bg-card p-4">
      <p className="text-xs text-fg3">{label}</p>
      <p className="mt-1 text-[28px] font-medium leading-8 text-fg">{value}</p>
      <p className="mt-1 font-mono text-xs leading-4 text-fg3">{sub}</p>
    </div>
  );
}

function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-[14px] border border-line bg-card p-4">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-base font-medium text-fg">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Notice({ to, icon, children, tone = "neutral" }: { to: string; icon: ReactNode; children: ReactNode; tone?: "neutral" | "bad" }) {
  return (
    <Link
      to={to}
      role={tone === "bad" ? "alert" : undefined}
      className={`flex items-center gap-3 rounded-[14px] border p-4 text-sm transition-colors duration-150 ${tone === "bad" ? "border-bad/20 bg-bad/5 text-fg hover:bg-bad/10" : "border-line bg-card text-fg hover:bg-raised/60"}`}
    >
      <span className={tone === "bad" ? "text-bad" : "text-accent"}>{icon}</span>
      <span className="flex-1">{children}</span>
      <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
    </Link>
  );
}

export function Dashboard() {
  const today = todayLocal();
  const [period, setPeriod] = useState<"1" | "7" | "30" | "90" | "365">("7");
  const [lineId, setLineId] = useState("");
  const lines = useQuery(api.referentiel.listLines);
  const from = addDaysLocal(today, -(Number(period) - 1));
  const data = useQuery(api.dashboard.overview, { from, to: today, lineId: (lineId || undefined) as Id<"lines"> | undefined });
  const purge = useQuery(api.purge.upcoming);

  const short = (d: string) => fmtDate(d, { day: "2-digit", month: "2-digit" });
  const lineLabel = lineId ? `Ligne ${lines?.find((l) => l._id === lineId)?.name ?? ""}` : "Toutes les lignes";
  const periodLabel = period === "1" ? "Aujourd'hui" : period === "365" ? "12 derniers mois" : `${period} derniers jours`;
  const maxCartons = Math.max(1, ...(data?.byArticle ?? []).map((a) => a.totalCartons));

  return (
    <div className="space-y-4">
      <PageTitle meta={`${periodLabel} · ${lineLabel}`}>Tableau de bord</PageTitle>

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

      {purge && purge.count > 0 && (
        <Notice to="/admin/export" tone="bad" icon={<Archive size={18} strokeWidth={1.5} aria-hidden />}>
          {purge.count} journée(s) de plus de 25 jours en attente d'export
        </Notice>
      )}

      {data === undefined ? (
        <Spinner />
      ) : (
        <>
          {data.pending > 0 && (
            <Notice to="/admin/journees" icon={<Inbox size={18} strokeWidth={1.5} aria-hidden />}>
              {data.pending} journée(s) à valider
            </Notice>
          )}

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
      )}
    </div>
  );
}
