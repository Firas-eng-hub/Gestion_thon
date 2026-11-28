import { useSearchParams } from "react-router";

/** home : écran d'accueil de la journée (choix Appel / Production). */
export type Section = "home" | "appel" | "prod";
/** Production : articles (FOR-023/024), mise en carton (FOR-012), datage (FOR-013) et visa. */
export type ProdTab = "articles" | "carton" | "datage" | "recap";
export const PROD_ORDER: ProdTab[] = ["articles", "carton", "datage", "recap"];

/**
 * Écran courant gardé dans l'URL (?s=prod&t=carton) : un rechargement ou un lien partagé
 * rouvrent la même fiche. Quitter l'accueil ajoute une entrée d'historique, si bien que
 * le bouton retour du téléphone ramène au choix Appel / Production.
 */
export function useDayTabs() {
  const [params, setParams] = useSearchParams();
  const s = params.get("s");
  const section: Section = s === "prod" ? "prod" : s === "appel" ? "appel" : "home";
  const t = params.get("t") as ProdTab | null;
  const prodTab: ProdTab = t && PROD_ORDER.includes(t) ? t : "articles";

  const go = (next: Section, tab: ProdTab = prodTab) => {
    const p: Record<string, string> = next === "home" ? {} : next === "appel" ? { s: "appel" } : { s: "prod", t: tab };
    setParams(p, { replace: section !== "home" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return { section, prodTab, setSection: (n: Section) => go(n), setProdTab: (tab: ProdTab) => go("prod", tab), go };
}
