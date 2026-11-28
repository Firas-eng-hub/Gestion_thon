import { useState } from "react";
import { useConvex, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { api } from "../../../convex/_generated/api";
import { Button, Card, Field, Input, PageTitle, useRunner } from "../../components/ui";
import { addDaysLocal, fmtDate, todayLocal } from "../../lib/format";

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
      const fileName = `gestion-thon_${from}_au_${to}.xlsx`;
      await writeXlsxFile(sheets).toFile(fileName);
      await markExported({ dayIds: res.dayIds });
      setLast(`${res.dayIds.length} journée(s) exportée(s) dans ${fileName}`);
    }, "Export terminé");
  }

  return (
    <div className="space-y-4">
      <PageTitle>Export Excel</PageTitle>
      {purge && purge.count > 0 && (
        <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800 ring-1 ring-red-200">
          {purge.count} journée(s) en attente d'export (la plus ancienne du {purge.oldestDate && fmtDate(purge.oldestDate)}).
        </p>
      )}
      <Card className="space-y-4">
        <p className="text-sm text-slate-600">
          Un fichier Excel avec une feuille par formulaire (appel, FOR-012, FOR-013, FOR-023, FOR-024) et une feuille d'indicateurs. Une fois exportées, les journées sont
          supprimées automatiquement 30 jours après leur date.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Du"><Input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></Field>
          <Field label="Au"><Input type="date" value={to} min={from} max={today} onChange={(e) => setTo(e.target.value)} /></Field>
        </div>
        <Button block disabled={busy} onClick={() => void doExport()}>
          {busy ? "Préparation…" : "⬇ Télécharger le fichier Excel"}
        </Button>
        {last && <p className="text-sm font-semibold text-emerald-700">{last}</p>}
      </Card>
    </div>
  );
}
