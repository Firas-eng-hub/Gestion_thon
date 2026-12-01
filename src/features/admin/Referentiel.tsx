import { useState } from "react";
import { Link } from "react-router";
import { useMutation, useQuery } from "convex/react";
import { ChevronRight, Download, Plus } from "lucide-react";
import { api } from "../../../convex/_generated/api";
import type { Doc } from "../../../convex/_generated/dataModel";
import { AdminEmail } from "./AdminEmail";
import { Badge, Button, Field, Input, List, PageTitle, Sheet, useRunner } from "../../components/ui";
import { ListSkeleton } from "../../components/Skeleton";

function Section({ title, onAdd, addLabel, children }: { title: string; onAdd: () => void; addLabel: string; children: React.ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-medium text-fg">{title}</h2>
        <Button size="sm" variant="secondary" onClick={onAdd}>
          <Plus size={16} strokeWidth={1.5} aria-hidden />
          {addLabel}
        </Button>
      </div>
      {children}
    </section>
  );
}

const rowCls = "flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left transition-colors duration-150 hover:bg-raised/60";

export function Referentiel() {
  const lines = useQuery(api.referentiel.listLines);
  const articles = useQuery(api.referentiel.listArticles);
  const [line, setLine] = useState<Doc<"lines"> | "new" | null>(null);
  const [article, setArticle] = useState<Doc<"articles"> | "new" | null>(null);
  if (lines === undefined || articles === undefined) return <ListSkeleton rows={4} filters={false} />;

  return (
    <div className="space-y-8">
      <PageTitle>Réglages</PageTitle>

      <Link to="/admin/export" className="flex items-center gap-4 rounded-[14px] border border-line bg-card p-4 transition-colors duration-150 hover:bg-raised/60">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-accent-soft text-accent">
          <Download size={18} strokeWidth={1.5} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium text-fg">Exporter les données</span>
          <span className="block text-sm text-fg2">Fichier Excel. Les journées exportées sont supprimées après 30 jours</span>
        </span>
        <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
      </Link>

      <AdminEmail />

      <Section title="Lignes" addLabel="Ligne" onAdd={() => setLine("new")}>
        {lines.length === 0 ? (
          <p className="rounded-[14px] border border-dashed border-line-strong px-4 py-6 text-center text-sm text-fg3">Aucune ligne. Créez-en une avant d'ajouter des chefs</p>
        ) : (
          <List>
            {lines.map((l) => (
              <li key={l._id}>
                <button type="button" onClick={() => setLine(l)} className={rowCls}>
                  <span className="w-14 shrink-0 font-mono text-xs text-fg3">Site {l.site}</span>
                  <span className="flex-1 text-[15px] text-fg">{l.name}</span>
                  {!l.active && <Badge tone="bad">Inactive</Badge>}
                  <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
                </button>
              </li>
            ))}
          </List>
        )}
      </Section>

      <Section title="Articles" addLabel="Article" onAdd={() => setArticle("new")}>
        {articles.length === 0 ? (
          <p className="rounded-[14px] border border-dashed border-line-strong px-4 py-6 text-center text-sm text-fg3">Aucun article</p>
        ) : (
          <List>
            {articles.map((a) => (
              <li key={a._id}>
                <button type="button" onClick={() => setArticle(a)} className={rowCls}>
                  <span className="flex-1 text-[15px] text-fg">{a.name}</span>
                  {!a.active && <Badge tone="bad">Inactif</Badge>}
                  <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-fg3" aria-hidden />
                </button>
              </li>
            ))}
          </List>
        )}
      </Section>

      {line && <LineSheet line={line === "new" ? null : line} onClose={() => setLine(null)} />}
      {article && <ArticleSheet article={article === "new" ? null : article} onClose={() => setArticle(null)} />}
    </div>
  );
}

function ActiveToggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-12 items-center gap-3 rounded-[10px] border border-line px-3">
      <input type="checkbox" className="h-5 w-5 accent-[var(--color-accent)]" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="text-sm text-fg">{label}</span>
    </label>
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
          <Field label="Site"><Input value={site} onChange={(e) => setSite(e.target.value)} placeholder="2" /></Field>
          <Field label="Ligne"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Emb" /></Field>
        </div>
        <ActiveToggle checked={active} onChange={setActive} label="Active" />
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
        <Field label="Nom de l'article"><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Sidi Ach HV" /></Field>
        <ActiveToggle checked={active} onChange={setActive} label="Actif" />
        <Button block disabled={busy || !name.trim()} onClick={async () => { const ok = await run(() => save({ articleId: article?._id, name, active }), "Article enregistré"); if (ok !== undefined) onClose(); }}>
          Enregistrer
        </Button>
      </div>
    </Sheet>
  );
}
