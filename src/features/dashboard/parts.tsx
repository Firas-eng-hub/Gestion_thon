import type { ReactNode } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { REPORT_COLORS } from "../../../convex/lib/reportStats";
import { fmtInt, fmtNum } from "../../lib/format";

/** Couleurs, styles des graphiques et blocs communs du tableau de bord. */
export const INK = "#1a2740";
export const FG2 = "#4a4f5c";
export const GRID = "rgba(26,31,43,0.08)";
export const BAD = "#b3362f";
export const tick = { fill: "#656873", fontSize: 11, fontFamily: "IBM Plex Mono, monospace" };
export const tooltipStyle = { borderRadius: 10, border: "1px solid rgba(17,24,39,0.14)", boxShadow: "0 8px 24px rgba(0,0,0,0.06)", fontSize: 13 };
export const pct = (n: number) => `${fmtNum(n, 2)} %`;
export const WARN = "#a65f17";
export const MUTED = "#c9c5bc";

/** Libellés courts des 7 points FOR-PRD-023, pour le graphique. */
export const CHECKLIST_SHORT: Record<string, string> = {
  eliminationAncienArticle: "Élimination ancien article",
  cartonSemiComplet: "Carton semi complet",
  nettoyageLigne: "Nettoyage de ligne",
  preparationNouvelArticle: "Préparation nouvel article",
  verificationDatage: "Vérification datage",
  controle5Premiers: "Contrôle 5 premiers",
  suiviEffectifs: "Suivi des effectifs",
};

/** Mêmes couleurs que les rapports e-mail et l'Excel (convex/lib/reportStats.ts). */
export const ATT_COLORS = Object.fromEntries(Object.entries(REPORT_COLORS).map(([s, c]) => [s, c.bar])) as Record<keyof typeof REPORT_COLORS, string>;

/** Anneau avec légende : une part par catégorie, total au centre. */
export function Donut({ data, total, unit }: { data: { name: string; value: number; color: string }[]; total: number; unit: string }) {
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

export function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-[14px] border border-line bg-card p-4">
      <p className="text-xs text-fg3">{label}</p>
      <p className="mt-1 text-[28px] font-medium leading-8 text-fg">{value}</p>
      <p className="mt-1 font-mono text-xs leading-4 text-fg3">{sub}</p>
    </div>
  );
}

export function Panel({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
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
