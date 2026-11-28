import { CalendarCheck, ClipboardList, PackageCheck, Printer, ShieldCheck, Smartphone, UserCheck, Users } from "lucide-react";
import { useReveal } from "./useReveal";

function Reveal({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    <div ref={ref} className={`reveal ${className ?? ""}`}>
      {children}
    </div>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-10 max-w-[680px]">
      <p className="text-sm font-medium text-gold">{kicker}</p>
      <h2 className="mt-2 text-balance font-serif text-3xl font-medium leading-tight text-fg sm:text-4xl">{title}</h2>
      <span aria-hidden className="mt-4 block h-px w-8 bg-gold" />
    </div>
  );
}

const FORMS = [
  { code: "FOR-PRD-023", icon: ClipboardList, title: "Changement d'article", text: "La checklist en 7 points à chaque nouvel article, avec le lot et l'heure de démarrage." },
  { code: "FOR-PRD-024", icon: Users, title: "Affectation des postes", text: "Remplissage, scotcheuse, palettisation : chaque présent à son poste, un seul article à la fois." },
  { code: "FOR-PRD-012", icon: PackageCheck, title: "Mise en carton", text: "Un chariot par ligne : cartons, boîtes et déchets. Déchets % et cadence calculés tout seuls." },
  { code: "FOR-PRD-013", icon: Printer, title: "Contrôle du datage", text: "Date de production, date limite et lot vérifiés sur la boîte et sur le carton." },
];

export function FormsSection() {
  return (
    <section className="bg-card px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionTitle kicker="Ce que l'application remplace" title="Les quatre fiches papier de l'atelier, au même endroit" />
        </Reveal>
        <div className="grid gap-4 sm:grid-cols-2">
          {FORMS.map((f) => (
            <Reveal key={f.code} className="rounded-[14px] border border-line bg-page p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-[10px] bg-accent text-gold">
                  <f.icon size={20} strokeWidth={1.5} aria-hidden />
                </span>
                <span className="font-mono text-xs text-fg3">{f.code}</span>
              </div>
              <h3 className="mt-4 text-lg font-medium text-fg">{f.title}</h3>
              <p className="mt-1 text-pretty text-sm text-fg2">{f.text}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  { icon: UserCheck, title: "Faire l'appel", text: "Le chef pointe son équipe : présent, absent, congé, autorisation. Le planning de l'administration est déjà proposé." },
  { icon: PackageCheck, title: "Saisir la production", text: "Articles, chariots et contrôles de datage au fil de la journée. Chaque saisie se corrige tant que la journée n'est pas signée." },
  { icon: ShieldCheck, title: "Signer, puis valider", text: "Le chef signe sa journée, l'administration la valide ou la renvoie avec un commentaire. Une journée validée est verrouillée." },
];

export function StepsSection() {
  return (
    <section className="px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionTitle kicker="Comment ça marche" title="Trois étapes, dans l'ordre du papier" />
        </Reveal>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <Reveal key={s.title} className="rounded-[14px] border border-line bg-card p-6">
              <li className="list-none">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-gold">0{i + 1}</span>
                  <s.icon size={20} strokeWidth={1.5} className="text-accent" aria-hidden />
                </div>
                <h3 className="mt-4 text-lg font-medium text-fg">{s.title}</h3>
                <p className="mt-1 text-pretty text-sm text-fg2">{s.text}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

const ROLES = [
  { icon: Smartphone, title: "Chef de ligne", points: ["Se connecte avec son matricule", "Fait l'appel et remplit les fiches de sa ligne", "Signe sa journée"] },
  { icon: CalendarCheck, title: "Administration", points: ["Crée les lignes, les articles et les comptes", "Valide les journées et suit le tableau de bord", "Exporte en Excel et reçoit les rapports par e-mail"] },
];

export function RolesSection() {
  return (
    <section className="bg-card px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <Reveal>
          <SectionTitle kicker="Pour qui" title="Chacun voit ce qui le concerne" />
        </Reveal>
        <div className="grid gap-4 md:grid-cols-2">
          {ROLES.map((r) => (
            <Reveal key={r.title} className="rounded-[14px] border border-line bg-page p-6">
              <div className="flex items-center gap-3">
                <r.icon size={20} strokeWidth={1.5} className="text-accent" aria-hidden />
                <h3 className="text-lg font-medium text-fg">{r.title}</h3>
              </div>
              <ul className="mt-4 space-y-2">
                {r.points.map((p) => (
                  <li key={p} className="flex gap-3 text-sm text-fg2">
                    <span aria-hidden className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-gold" />
                    {p}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
