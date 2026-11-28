import type { Metrics } from "../../../convex/lib/metrics";
import { fmtInt, fmtNum } from "../../lib/format";

const pct = (n: number) => fmtNum(n, 2);

/**
 * Synthèse d'un article, comme la ligne de total de la fiche FOR-PRD-012 :
 * trois chiffres clés, puis la grille réglée des déchets.
 */
export function MetricsCard({ m, title, subtitle }: { m: Metrics; title: string; subtitle?: string }) {
  const figure = (label: string, value: string, sub: string) => (
    <div className="px-4 py-4">
      <p className="text-xs text-fg3">{label}</p>
      <p className="mt-1 text-[28px] font-medium leading-8 text-fg">{value}</p>
      <p className="mt-1 font-mono text-xs text-fg3">{sub}</p>
    </div>
  );
  const cols = [
    { k: "CF", q: m.qteCF, p: m.pctCF },
    { k: "MC", q: m.qteMC, p: m.pctMC },
    { k: "DS", q: m.qteDS, p: m.pctDS },
    { k: "BE", q: m.qteBE, p: m.pctBE },
    { k: "BQ", q: m.qteBQ, p: m.pctBQ },
  ];
  const th = "h-9 border-l border-line px-2 text-right font-mono text-xs font-normal text-fg3";
  const td = "h-10 border-l border-line px-2 text-right font-mono text-[13px] text-fg";

  return (
    <section className="overflow-hidden rounded-[14px] border border-line bg-card">
      <header className="flex items-baseline justify-between gap-3 px-4 pt-4">
        <div className="min-w-0">
          <h3 className="truncate text-base font-medium text-fg">{title}</h3>
          {subtitle && <p className="font-mono text-xs text-fg3">{subtitle}</p>}
        </div>
        <span className="shrink-0 font-mono text-xs text-fg3">FOR-PRD-012</span>
      </header>

      <div className="mt-3 grid grid-cols-3 divide-x divide-line border-y border-line">
        {figure("Cartons", fmtInt(m.totalCartons), `DC ${fmtInt(m.totalDC)}`)}
        {figure("Boîtes", fmtInt(m.totalBoites), `DB ${fmtInt(m.totalDB)}`)}
        {figure("Cadence", fmtNum(m.cadenceCartons), "cartons/min")}
      </div>

      {/* Grille réglée des déchets, comme sur la fiche papier */}
      <table className="w-full border-collapse">
        <caption className="sr-only">Déchets par type</caption>
        <thead>
          <tr className="border-b border-line bg-raised/60">
            <th className="h-9 w-16 px-4 text-left text-xs font-normal text-fg3">Déchets</th>
            {cols.map((c) => <th key={c.k} className={th}>{c.k}</th>)}
          </tr>
        </thead>
        <tbody>
          <tr className="border-b border-line">
            <th className="h-10 px-4 text-left text-xs font-normal text-fg3">Qté</th>
            {cols.map((c) => <td key={c.k} className={td}>{fmtInt(c.q)}</td>)}
          </tr>
          <tr>
            <th className="h-10 px-4 text-left text-xs font-normal text-fg3">%</th>
            {cols.map((c) => <td key={c.k} className={td}>{pct(c.p)}</td>)}
          </tr>
        </tbody>
      </table>

      <footer className="grid grid-cols-3 divide-x divide-line border-t border-line">
        <div className="px-4 py-3">
          <p className="text-xs text-fg3">Temps</p>
          <p className="text-lg font-medium text-fg">{fmtInt(m.minutes)} min</p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-fg3">Déchet carton</p>
          <p className="text-lg font-medium text-fg">{pct(m.pctCarton)} %</p>
        </div>
        <div className="px-4 py-3">
          <p className="text-xs text-fg3">Déchet boîte</p>
          <p className="text-lg font-medium text-fg">{pct(m.pctBoite)} %</p>
        </div>
      </footer>
    </section>
  );
}
