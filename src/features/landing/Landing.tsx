import { useEffect } from "react";
import { LandingHeader } from "./LandingHeader";
import { Hero } from "./Hero";
import { TaglineReveal } from "./TaglineReveal";
import { FormsSection, RolesSection, StepsSection } from "./Sections";
import { Faq } from "./Faq";
import { LandingFooter } from "./LandingFooter";
import "./landing.css";

/** Page d'accueil publique (visiteur non connecté). Une seule action : se connecter. */
export function Landing() {
  useEffect(() => {
    document.title = "Gestion Thon · BK Food";
  }, []);
  return (
    <div className="min-h-dvh bg-page">
      <a href="#contenu" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-3 focus:py-2">
        Aller au contenu
      </a>
      <LandingHeader />
      <main id="contenu">
        <Hero />
        <TaglineReveal />
        <FormsSection />
        <StepsSection />
        <RolesSection />
        <Faq />
      </main>
      <LandingFooter />
    </div>
  );
}
