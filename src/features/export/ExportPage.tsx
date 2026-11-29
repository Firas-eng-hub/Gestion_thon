import { useState } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import { Check, Download } from "lucide-react";
import { Button, Card, Field, Input, PageTitle, useRunner } from "../../components/ui";
import { addDaysLocal, fmtDate, todayLocal } from "../../lib/format";
import { ReportsCard } from "./ReportsCard";

export function ExportPage() {
  const convex = useConvex();
  const markExported = useMutation(api.exports.markExported);
  const purge = useQuery(api.purge.upcoming);
  const { run, busy } = useRunner();
  const today = todayLocal();
  const [from, setFrom] = useState(addDaysLocal(today, -30));
  const [to, setTo] = useState(today);
  const [last, setLast] = useState<string | null>(null);

  async function doExport() {
    await run(async () => {
      const res = await convex.query(api.exports.data, { from, to });
      if (res.dayIds.length === 0) throw new ConvexError("Aucune journée sur cette période.");
      const { default: writeXlsxFile } = await import("write-excel-file/browser");
      const sheets = res.sheets.map(({ name, headers: h, rows }) => {
        const headers = h.length ? h : ["(aucune donnée)"];
        return {
          sheet: name.slice(0, 31),
          stickyRowsCount: 1,
          columns: headers.map((x) => ({ width: Math.min(40, Math.max(10, x.length + 2)) })),
          data: [
            headers.map((x) => ({ value: x, fontWeight: "bold" as const })),
            ...rows.map((r) => r.map((v) => ({ value: v === "" ? undefined : v }))),
          ],
        };
      });
      const fileName = `gestion-de-stock_${from}_au_${to}.xlsx`;
      await writeXlsxFile(sheets).toFile(fileName);
      await markExported({ dayIds: res.dayIds });
      setLast(`${res.dayIds.length} journée(s) exportée(s) dans ${fileName}`);
    }, "Export terminé");
  }

  return (
    <div className="space-y-4">
      <PageTitle meta="Une feuille par fiche, plus une feuille d'indicateurs">Export Excel</PageTitle>
      {purge && purge.count > 0 && (
        <p role="alert" className="rounded-[14px] border border-bad/20 bg-bad/5 p-4 text-sm text-fg">
          {purge.count} journée(s) en attente d'export (la plus ancienne du {purge.oldestDate && fmtDate(purge.oldestDate)}).
        </p>
      )}
      <Card className="space-y-4">
        <p className="text-sm text-fg2">
          Appel, FOR-PRD-012, 013, 023 et 024, et indicateurs. Une fois exportées, les journées sont supprimées automatiquement 30 jours après leur date.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Du"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Au"><Input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <Button block disabled={busy} onClick={() => void doExport()}>
          <Download size={18} strokeWidth={1.5} aria-hidden />
          {busy ? "Préparation…" : "Télécharger le fichier Excel"}
        </Button>
        {last && (
          <p className="flex items-center gap-2 text-sm text-ok">
            <Check size={16} strokeWidth={1.5} aria-hidden />
            {last}
          </p>
        )}
      </Card>
      <ReportsCard />
    </div>
  );
}
