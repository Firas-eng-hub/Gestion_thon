import { useSearchParams } from "react-router";

export type Section = "appel" | "prod";
/** Production : articles (FOR-023/024), mise en carton (FOR-012), datage (FOR-013) et visa. */
export type ProdTab = "articles" | "carton" | "datage" | "recap";
export const PROD_ORDER: ProdTab[] = ["articles", "carton", "datage", "recap"];

/**
 * Onglet courant gardé dans l'URL (?s=prod&t=carton) : un rechargement, le retour arrière
 * ou un lien partagé rouvrent la même fiche. Chaque changement remonte en haut de page.
 */
export function useDayTabs() {
  const [params, setParams] = useSearchParams();
  const section: Section = params.get("s") === "prod" ? "prod" : "appel";
  const t = params.get("t") as ProdTab | null;
  const prodTab: ProdTab = t && PROD_ORDER.includes(t) ? t : "articles";

  const go = (s: Section, tab: ProdTab = prodTab) => {
    setParams(s === "appel" ? {} : { s, t: tab }, { replace: true });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return { section, prodTab, setSection: (s: Section) => go(s), setProdTab: (tab: ProdTab) => go("prod", tab), go };
}
