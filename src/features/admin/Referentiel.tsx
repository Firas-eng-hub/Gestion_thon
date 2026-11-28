import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { Badge, Button, Card, Field, Input, PageTitle, Sheet, Spinner, useRunner } from "../../components/ui";

export function Referentiel() {
  const lines = useQuery(api.referentiel.listLines);
  const articles = useQuery(api.referentiel.listArticles);
  const [line, setLine] = useState<Doc<"lines"> | "new" | null>(null);
  const [article, setArticle] = useState<Doc<"articles"> | "new" | null>(null);
  if (lines === undefined || articles === undefined) return <Spinner />;

  return (
    <div className="space-y-6">
      <Link to="/admin/export" className="block rounded-2xl bg-brand-700 p-4 text-white active:bg-brand-900">
        <p className="font-bold">⬇ Exporter les données (Excel)</p>
        <p className="text-sm text-brand-100">Les journées exportées sont supprimées 30 jours après leur date.</p>
      </Link>

      <section>
        <PageTitle action={<Button variant="secondary" onClick={() => setLine("new")}>+ Ligne</Button>}>Lignes</PageTitle>
        <Card className="divide-y divide-slate-100 p-0">
          {lines.map((l) => (
            <button key={l._id} type="button" onClick={() => setLine(l)} className="flex min-h-12 w-full items-center justify-between px-4 text-left active:bg-slate-50">
              <span>Site {l.site} · <strong>{l.name}</strong></span>
              {!l.active && <Badge tone="red">Inactive</Badge>}
            </button>
          ))}
          {lines.length === 0 && <p className="p-4 text-sm text-slate-500">Aucune ligne. Créez-en une avant d'ajouter des chefs.</p>}
        </Card>
      </section>

      <section>
        <PageTitle action={<Button variant="secondary" onClick={() => setArticle("new")}>+ Article</Button>}>Articles</PageTitle>
        <Card className="divide-y divide-slate-100 p-0">
          {articles.map((a) => (
            <button key={a._id} type="button" onClick={() => setArticle(a)} className="flex min-h-12 w-full items-center justify-between px-4 text-left active:bg-slate-50">
              <span className="font-semibold">{a.name}</span>
              {!a.active && <Badge tone="red">Inactif</Badge>}
            </button>
          ))}
          {articles.length === 0 && <p className="p-4 text-sm text-slate-500">Aucun article.</p>}
        </Card>
      </section>

      {line && <LineSheet line={line === "new" ? null : line} onClose={() => setLine(null)} />}
      {article && <ArticleSheet article={article === "new" ? null : article} onClose={() => setArticle(null)} />}
    </div>
  );
}

function LineSheet({ line, onClose }: { line: Doc<"lines"> | null; onClose: () => void }) {
  const save = useMutation(api.referentiel.saveLine);
  const { run, busy } = useRunner();
  const [site, setSite] = useState(line?.site ?? "");
  const [name, setName] = useState(line?.name ?? "");
  const [active, setActive] = useState(line?.active ?? true);
  return (
    <Sheet open title={line ? "Modifier la ligne" : "Nouvelle ligne"} onClose={onClose}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Site"><Input value={site} onChange={(e) => setSite(e.target.value)} placeholder="ex. 2" /></Field>
          <Field label="Ligne"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Emb" /></Field>
        </div>
        <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={active} onChange={(e) => setActive(e.target.checked)} /> Active</label>
        <Button block disabled={busy || !name.trim()} onClick={async () => { const ok = await run(() => save({ lineId: line?._id, site, name, active }), "Ligne enregistrée"); if (ok !== undefined) onClose(); }}>
          Enregistrer
        </Button>
      </div>
    </Sheet>
  );
}

function ArticleSheet({ article, onClose }: { article: Doc<"articles"> | null; onClose: () => void }) {
  const save = useMutation(api.referentiel.saveArticle);
  const { run, busy } = useRunner();
  const [name, setName] = useState(article?.name ?? "");
  const [active, setActive] = useState(article?.active ?? true);
  return (
    <Sheet open title={article ? "Modifier l'article" : "Nouvel article"} onClose={onClose}>
      <div className="space-y-4">
        <Field label="Nom de l'article"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="ex. Sidi Ach HV" /></Field>
        <label className="flex min-h-12 items-center gap-3"><input type="checkbox" className="h-6 w-6" checked={active} onChange={(e) => setActive(e.target.checked)} /> Actif</label>
        <Button block disabled={busy || !name.trim()} onClick={async () => { const ok = await run(() => save({ articleId: article?._id, name, active }), "Article enregistré"); if (ok !== undefined) onClose(); }}>
          Enregistrer
        </Button>
      </div>
    </Sheet>
  );
}
