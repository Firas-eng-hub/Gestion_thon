import { Link } from "react-router";
import { ArrowRight } from "lucide-react";
import { PhoneMock } from "./PhoneMock";

/** Bandeau marine aux couleurs du logo : promesse, action principale, illustration. */
export function Hero() {
  return (
    <section className="bg-accent px-4 pb-16 pt-32 text-white sm:pb-24 sm:pt-40">
      <div className="mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[1fr_auto]">
        <div className="animate-rise">
          <p className="text-sm font-medium text-gold">Atelier emballage · BK Food</p>
          <h1 className="mt-3 max-w-[680px] text-balance font-serif text-4xl font-medium leading-tight sm:text-5xl sm:leading-[1.1]">
            Les fiches de l'atelier emballage,
            <br className="hidden sm:block" /> remplies sur le téléphone
          </h1>
          <p className="mt-5 max-w-[680px] text-pretty text-base text-white/75 sm:text-lg">
            Appel du jour, changements d'article, mise en carton, datage et visa : les chefs de ligne saisissent en direct,
            l'administration valide, suit les indicateurs et reçoit les rapports.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/connexion"
              className="inline-flex h-12 items-center gap-2 rounded-[10px] bg-gold px-5 text-base font-semibold text-accent transition-colors duration-200 hover:bg-[#ddb96b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:translate-y-px"
            >
              Se connecter
              <ArrowRight size={18} strokeWidth={1.5} aria-hidden />
            </Link>
            <p className="text-sm text-white/60">Comptes créés par l'administration</p>
          </div>
        </div>
        <PhoneMock />
      </div>
    </section>
  );
}
