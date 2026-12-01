import { cx } from "./ui";

/**
 * Squelettes de chargement : la forme de l'écran apparaît tout de suite, en gris pâle,
 * à la place du texte « Chargement ». Fixes : rien ne pulse (design.md, Mouvement).
 */
export function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cx("block rounded-md bg-raised", className)} />;
}

function Frame({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="status" aria-label={label} className="space-y-4">
      {children}
      <span className="sr-only">{label}</span>
    </div>
  );
}

function Title() {
  return (
    <div className="space-y-2 pb-1">
      <Bone className="h-7 w-48" />
      <Bone className="h-4 w-32" />
    </div>
  );
}

/** Titre, barre de filtres, liste de lignes (opérants, journées, comptes…). */
export function ListSkeleton({ rows = 6, filters = true }: { rows?: number; filters?: boolean }) {
  return (
    <Frame label="Chargement de la liste">
      <Title />
      {filters && <Bone className="h-12 w-full rounded-[10px]" />}
      <div className="divide-y divide-line overflow-hidden rounded-[14px] border border-line bg-card">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex min-h-16 items-center gap-3 px-4 py-3">
            <Bone className="h-4 w-10" />
            <div className="flex-1 space-y-2">
              <Bone className="h-4 w-2/3" />
              <Bone className="h-3 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    </Frame>
  );
}

/** Journée : titre, frise d'avancement, deux grandes tuiles. */
export function DaySkeleton() {
  return (
    <Frame label="Chargement de la journée">
      <Title />
      <Bone className="h-14 w-full rounded-[14px]" />
      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
        <Bone className="h-36 rounded-[14px]" />
        <Bone className="h-36 rounded-[14px]" />
      </div>
    </Frame>
  );
}

/** Tableau de bord : chiffres clés et graphiques. */
export function DashboardSkeleton({ withTitle = false }: { withTitle?: boolean }) {
  return (
    <Frame label="Chargement du tableau de bord">
      {withTitle && <Title />}
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2 rounded-[14px] border border-line bg-card p-4">
            <Bone className="h-3 w-16" />
            <Bone className="h-7 w-20" />
            <Bone className="h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="rounded-[14px] border border-line bg-card p-4">
        <Bone className="mb-4 h-4 w-40" />
        <Bone className="h-44 w-full" />
      </div>
    </Frame>
  );
}
