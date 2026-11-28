import type { Metrics } from "../../../convex/lib/metrics";
import { fmtInt, fmtNum, fmtPct } from "../../lib/format";

/** Synthèse des déchets / cartons (bas de la fiche FOR-PRD-012). */
export function MetricsCard({ m, title }: { m: Metrics; title?: string }) {
  const cell = (label: string, value: string, strong = false) => (
    <div className="rounded-lg bg-slate-50 p-2">
      <p className="text-[11px] uppercase tracking-wide text-slate-500">{label}</p>
      <p className={strong ? "text-lg font-bold text-brand-900" : "font-semibold"}>{value}</p>
    </div>
  );
  return (
    <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200">
      {title && <p className="mb-2 font-bold">{title}</p>}
      <div className="grid grid-cols-3 gap-2 text-center">
        {cell("Cartons", fmtInt(m.totalCartons), true)}
        {cell("Boîtes", fmtInt(m.totalBoites), true)}
        {cell("Temps", `${fmtInt(m.minutes)} min`, true)}
        {cell("Cadence", `${fmtNum(m.cadenceCartons)} c/min`)}
        {cell("Cadence", `${fmtNum(m.cadenceBoites)} b/min`)}
        {cell("DC / DB", `${fmtInt(m.totalDC)} / ${fmtInt(m.totalDB)}`)}
        {cell("% CF", fmtPct(m.pctCF))}
        {cell("% MC", fmtPct(m.pctMC))}
        {cell("% déch. carton", fmtPct(m.pctCarton), true)}
        {cell("% DS", fmtPct(m.pctDS))}
        {cell("% BE", fmtPct(m.pctBE))}
        {cell("% BQ", fmtPct(m.pctBQ))}
      </div>
      <div className="mt-2 rounded-lg bg-brand-50 p-2 text-center">
        <span className="text-xs uppercase tracking-wide text-slate-500">% déchet boîte </span>
        <span className="text-lg font-bold text-brand-900">{fmtPct(m.pctBoite)}</span>
      </div>
    </div>
  );
}
