import { Plus } from "lucide-react";

const QA = [
  ["Les opérants ont-ils besoin d'un compte ?", "Non. Les opérants sont de simples fiches créées par l'administration ; leur matricule sert de code. Seuls les chefs de ligne et l'administration se connectent."],
  ["Comment obtenir un compte ?", "Les comptes sont créés uniquement par l'administration. Le chef de ligne se connecte ensuite avec son matricule et son mot de passe."],
  ["J'ai oublié mon mot de passe.", "L'administrateur peut le réinitialiser par e-mail depuis l'écran de connexion. Un chef de ligne demande un nouveau mot de passe à l'administration."],
  ["Faut-il installer une application ?", "Non, elle s'ouvre dans le navigateur du téléphone. Vous pouvez aussi l'ajouter à l'écran d'accueil pour l'ouvrir comme une application."],
  ["Fonctionne-t-elle sans réseau ?", "Non. Les saisies sont enregistrées en ligne, immédiatement, pour que l'administration les voie en direct."],
  ["Peut-on corriger une saisie ?", "Oui, tant que la journée n'est pas signée par le chef. Ensuite, seule l'administration peut corriger, jusqu'à la validation."],
  ["Combien de temps les journées sont-elles gardées ?", "Une journée est supprimée 30 jours après sa date, et seulement si l'administration l'a déjà exportée en Excel."],
];

export function Faq() {
  return (
    <section className="px-4 py-20 sm:py-24">
      <div className="mx-auto max-w-3xl">
        <p className="text-sm font-medium text-gold">Questions fréquentes</p>
        <h2 className="mt-2 font-serif text-3xl font-medium leading-tight text-fg sm:text-4xl">Avant de commencer</h2>
        <span aria-hidden className="mt-4 mb-8 block h-px w-8 bg-gold" />
        <div className="divide-y divide-line rounded-[14px] border border-line bg-card">
          {QA.map(([q, a]) => (
            <details key={q} className="faq-item group">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-base font-medium text-fg hover:bg-raised/40 focus-visible:outline-2 focus-visible:outline-accent">
                {q}
                <Plus size={18} strokeWidth={1.5} className="faq-icon shrink-0 text-fg3" aria-hidden />
              </summary>
              <p className="px-5 pb-5 text-pretty text-sm text-fg2">{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
