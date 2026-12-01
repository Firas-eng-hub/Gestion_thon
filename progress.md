# Avancement

Dernière mise à jour : 2026-12-01

## Étapes
- [x] Scaffold Vite + React 19 + TypeScript + PWA, git initialisé
- [x] 0. Documents du projet (CLAUDE.md, progress.md, glossary.md)
- [x] 1. Convex : schéma, auth (matricule + mot de passe, sans inscription libre), helpers de rôle, seed du premier admin
- [x] 2. Connexion, mise en page mobile, routage par rôle, bandeau hors ligne
- [x] 3. Admin : opérants (CRUD, mutation de ligne, désactivation, import par copier-coller), comptes (chefs/admins, mot de passe, désactivation), lignes, articles
- [x] 4. Chef : appel → articles (checklist FOR-023 + affectation R/S/P FOR-024) → mise en carton (FOR-012) → datage (FOR-013) → signature
- [x] 5. Admin : relecture, validation ou renvoi des journées, tableau de bord, export Excel, bandeau et cron de purge (30 jours, journées exportées uniquement)
- [x] 6. Refonte de l'interface (unslop) : fonds neutres, accent bleu encre, IBM Plex, icônes lucide, tampon pour les visas, datage en police jet d'encre, logo couvercle
- [x] 7. Déploiement : dépôt GitHub Firas-eng-hub/Gestion_thon, `vercel.json` (build = `convex deploy` + build Vite, réécriture SPA, cache du service worker)
- [x] 8. Connexion admin par e-mail + « Mot de passe oublié » via Resend ; chefs par matricule (e-mail refusé aux chefs côté serveur). Variables Convex `RESEND_API_KEY` et `SITE_URL` posées sur dev et prod
- [x] 9. En ligne : https://gestionthon.vercel.app, relié à Convex production `good-ferret-317`
- [x] 10. Direction de design « Atelier » (`design.md`) : fond pierre, accent marine, titres IBM Plex Serif, filet kraft ; icônes PWA régénérées. Bouton œil (`PasswordInput`) sur la connexion, le nouveau mot de passe et l'e-mail admin
- [x] 12. Codes de présence P, A, C (congé), R (repos), AUTO (autorisation), RC (récupération), définis dans `convex/lib/attendance.ts`. Fiche opérant : site (1 ou 2), jour de congé hebdomadaire ; le matricule (nombre) sert de code. « Reste présent » pointe C le jour de congé et reprend le planning de l'admin. Calendrier de présence dans la fiche opérant (admin) : l'admin fixe le code d'un jour (planning, table `plannedAttendance`) et corrige l'appel déjà fait, sauf journée validée. Test `convex/presence.test.ts`. Correction : `convex/tsconfig.json` charge `vite/client` (sinon `import.meta.glob` des tests bloquait `convex deploy`)
- [x] 13. « Retard » supprimé ; matricule des opérants numérique (champ « Code » retiré). Rapports de présence par e-mail (`convex/reports/`) : chaque lundi la semaine précédente, le 1er du mois le mois précédent, aux admins à e-mail confirmé ; graphiques HTML dans l'e-mail + Excel joint (Synthèse, Calendrier coloré, Par jour), rien de stocké. Bouton « Recevoir » dans Export. `Operators.tsx` découpé dans `admin/operators/`. Règle des 200 lignes ajoutée à CLAUDE.md. Clé Resend copiée dans `.env` (ignoré par git)
- [x] 14. Journée en deux sections : **Appel** et **Production** (sous-onglets Articles, Carton, Datage, Visa). Avancement sur les onglets (coche, point orange s'il manque quelque chose), bouton « étape suivante » en bas de chaque fiche, onglet gardé dans l'URL (`?s=prod&t=carton`)
- [x] 15. E-mail du rapport plus clair : une couleur par code (P vert, A rouge, C bleu, R violet, AUTO ambre, RC turquoise, mêmes couleurs dans l'Excel, le tableau de bord et le calendrier), nombres sur les barres, phrase de résumé, « À surveiller » (10 au plus). Présence = (P + AUTO) ÷ (P + AUTO + A) : congés, repos et récupérations ne la font plus baisser. Tableau des opérants compact : 34 Ko (semaine) et 45 Ko (mois) avec 100 opérants, sous la limite de 102 Ko de Gmail (test automatique)
- [x] 11. Tableau de bord admin : nouveaux graphiques (production par jour, cartons par heure, déchets par type, statut des journées, appel, affectations R/S/P, checklist FOR-PRD-023). Test `convex/dashboard.test.ts`

## Données de test en production
Ligne « 2 / Emb », articles « Sidi Ach HV » et « La Goulette HV », 4 opérants « Test » (T001 à T004), comptes `admin` et `chef1`. Les mots de passe ne sont pas dans le dépôt (public). **À désactiver ou remplacer avant l'usage réel.**

## Vérifié
- `npm test` : 20 tests (formules, tableau de bord, codes de présence, calendrier, rapports : périodes, données, HTML, Excel) ; typage, lint et build OK
- Écran du calendrier, nouvel appel et e-mail réel des rapports : pas encore vérifiés (pas de compte admin de test)
- Parcours complet sur téléphone simulé (playwright-cli) : admin → chef → admin → export Excel. Les indicateurs exportés correspondent au calcul à la main.
- Droits : un chef ne peut pas créer d'opérant ni de compte, ne voit pas le tableau de bord et ne modifie pas une journée validée ; l'inscription libre et l'accès anonyme sont refusés.
- E-mail : envoi du lien de confirmation par Resend vérifié (statut « delivered ») sur le dev.
- Production : connexion `admin` et `chef1` testée sur le site Vercel.

## Articles : affectation à la création, article en cours (28/11/2026)
- La fiche « Nouvel article » contient l'affectation R/S/P de chaque présent ; l'équipe du dernier article est proposée d'office. Bouton « Enregistrer et ajouter un autre article ».
- Article **en cours** tant qu'il n'a pas d'heure de fin. Bouton « Terminer l'article » (heure de fin = maintenant, corrigeable dans « Modifier ») ; créer un nouvel article termine automatiquement celui en cours sur la ligne.
- Un opérant affecté à un article en cours (toutes lignes, même date) ne peut pas être affecté ailleurs avant la fin de cet article (`convex/lib/assignments.ts`, `lib/busy.ts`, test `runs.test.ts`).
- Chariots : la liste montre le détail des déchets et un bouton « Modifier » bien visible (la correction existait déjà en touchant la ligne).
- Code : articles et affectations déplacés de `days.ts` vers `convex/runs.ts` ; droits communs dans `convex/lib/dayAccess.ts`.

## Accueil de la journée (28/11/2026)
- À l'ouverture de la journée, deux grandes tuiles **Appel** et **Production** (avec l'avancement) ; « Accueil » en haut de chaque écran (ou le bouton retour du téléphone) ramène au choix. « Ouvrir la journée et faire l'appel » mène directement à l'appel.

## Page d'accueil et logo BK Food (28/11/2026)
- Logo officiel récupéré sur bkfood.com.tn (SVG) dans `src/assets/bkfood/` ; couleurs de l'app alignées : marine `#00233a`, or `#c99240` pour le filet.
- Page d'accueil publique sur `/` (visiteur non connecté) : bandeau marine, phrase révélée mot à mot, les 4 fiches, 3 étapes, rôles, questions fréquentes, pied de page. Connexion déplacée sur `/connexion`. `noindex` (usage interne).
- Logo SVG interactif (`AnimatedLogo`) sur l'écran de connexion et en pied de page ; disque du logo dans l'en-tête de l'app ; icônes PWA régénérées.

## Plusieurs articles en cours, retour à l'historique (28/11/2026)
- Le chef peut avoir autant d'articles en cours qu'il veut : créer un article ne termine plus le précédent (chacun se termine par son bouton « Terminer l'article »). Un opérant reste sur un seul article en cours ; la nouvelle fiche ne propose que les opérants libres.
- Historique : une journée s'ouvre sur `/chef/historique/:id` avec un lien « ‹ Historique » en haut, et l'onglet Historique reste actif en bas.

## Connexion directe, logo animé seulement à la connexion (28/11/2026)
- Page d'accueil publique retirée : un visiteur non connecté arrive directement sur l'écran de connexion (toutes les adresses).
- Logo SVG interactif uniquement sur la connexion : le poisson nage sur place (queue, ouïes, clignement) et donne un coup de queue au survol ou au toucher. Partout ailleurs, logo fixe.

## Bouton « + » pour ajouter des articles (28/11/2026)
- Onglet Articles : bouton rond « + » fixe en bas à droite, et « Ajouter un autre article » sous la liste, en plus de « Nouvel article » en haut.
- Si la journée est transmise ou validée, un message explique pourquoi on ne peut plus ajouter d'article (avant, le bouton disparaissait sans explication).

## Correction : bouton « + » invisible (28/11/2026)
- Cause : `animate-rise` (sur le `<main>` de l'app) gardait un `transform` après l'animation (`both`) ; un parent avec transform devient le repère des éléments `fixed`, donc le bouton « + » se plaçait en bas de la page (hors écran) au lieu de l'écran. Correction : `backwards` dans `index.css`, et bouton rendu dans `<body>` (`components/Fab.tsx`).

## Mise en carton dans chaque article, reprise de la journée (28/11/2026)
- Onglet « Carton » supprimé : la mise en carton (FOR-PRD-012) est dans la carte de chaque article (synthèse, chariots, « Ajouter un chariot »). Production = Articles, Datage, Visa.
- Journée transmise : le chef peut la reprendre (`days.recall`, retour en brouillon) tant que l'administrateur ne l'a pas validée, pour ajouter des articles ou des chariots, puis la signer à nouveau. Test dans `runs.test.ts`.

## Un seul bouton pour ajouter un article (28/11/2026)
- Onglet Articles : seul « Nouvel article » (en haut) reste ; bouton flottant « + » et « Ajouter un autre article » retirés. La mise en carton reste dans chaque article (pas d'onglet Carton).

## Gestion de stock, architecture, correction après validation (29/11/2026)
- Nom de l'application : « Gestion de stock » (écran de connexion, titre, PWA, e-mails, nom du fichier Excel). Adresse du site et dépôt inchangés.
- `architecture.md` : référence complète du projet (rôles, cycle de la journée, tables, modules, écrans, flux, où modifier).
- L'admin peut corriger une journée validée (appel, articles, chariots, datage, observations, calendrier de l'opérant). Chaque correction note qui et quand ; la journée reste validée et redevient « à exporter » (la purge attend le nouvel export). Encadré sur la journée, colonne « Corrigée après visa » dans l'export. Tests `adminEdit.test.ts`, `presence.test.ts`.

## Correction : tous les opérants dans l'appel (29/11/2026)
- Cause : l'appel ne montrait que les opérants rattachés à la ligne de la journée ; les profils créés « Sans ligne » (choix par défaut) n'apparaissaient nulle part.
- Désormais l'appel montre les opérants de la ligne **et** ceux sans ligne ; un opérant sans ligne pointé sur une ligne n'est plus proposé aux autres lignes le même jour (`convex/lib/dayOperators.ts`, test `appel.test.ts`).
- S'il n'y a qu'une ligne active, elle est choisie d'office dans la fiche opérant et dans l'import.

## Appel : terminer, puis corriger par opérant (29/11/2026)
- Bouton « Terminer l'appel » (tout le monde pointé, `days.finishAppel`, champ `appelDoneAt`).
- Une fois l'appel terminé (et toujours pour l'admin) : plus de choix P / A / C / R / AUTO / RC dans la liste ni de grille de chiffres ; une ligne de résumé, une recherche et la liste des noms avec leur code. Toucher un nom ouvre une fenêtre : choisir le code (et le motif), « Enregistrer », puis confirmer le changement.
- Le chef corrige jusqu'à la signature ; l'admin à tout moment (même après validation).

## Import des opérants depuis Excel (29/11/2026)
- Avant, seules les lignes « matricule;nom » (matricule en première colonne) étaient comprises ; les autres étaient ignorées (58 opérants importés seulement).
- Désormais : copier-coller direct d'Excel avec ou sans ligne d'en-tête, matricule dans n'importe quelle colonne (colonne N° d'ordre ignorée), nom et prénom dans deux colonnes, matricules « 6 083 » ou « 6083.0 », séparateurs tabulation / ; / , / espaces, ou fichier CSV. Les lignes refusées sont listées avec la raison, les doublons sont signalés (`operators/parseOperators.ts`, test).

## Tous les opérants visibles sur chaque ligne (30/11/2026)
- Appel : chaque ligne affiche tous les opérants actifs. En haut, ceux de la ligne (et ceux sans ligne pas encore pointés ailleurs), qui restent seuls obligatoires pour « Reste présent » et « Terminer l'appel ». Dessous, « Autres opérants », à pointer seulement s'ils viennent sur cette ligne. La ligne où chacun est déjà pointé est indiquée (« Pointé sur la ligne B : Présent »).
- Affectation à un article : tous les opérants sont proposés (recherche par nom ou matricule). Ceux qui ne sont pas pointés sur la journée le sont automatiquement en présent quand on les affecte. Ceux pointés absents sur la journée ne sont pas affectables. La règle « un seul article en cours » reste valable sur toutes les lignes.
- `days.get` renvoie aussi `requiredIds`, `toPoint` et `elsewhere` (`lib/dayOperators.ts`, test `appel.test.ts`).


## Historique conservé et export de secours (01/12/2026)
- Offre gratuite de Convex : la base ne grossit pas avec le temps. Seules les journées de moins de 30 jours (ou pas encore exportées) gardent leur détail.
- **Résumé de journée** (table `dailyStats`, ≈ 1 Ko par ligne et par jour, gardé sans limite) : la purge l'enregistre juste avant de supprimer une journée (`convex/lib/daySummary.ts`). Le tableau de bord additionne les journées encore présentes (calculées depuis le détail) et les résumés des journées purgées (`convex/lib/overview.ts`) : mêmes chiffres avant et après la purge. Nouvelles périodes « 3 mois » et « 1 an ». Sommes additionnables `Totals` / `metricsFromTotals` dans `lib/metrics.ts`.
- **Export de secours** (`convex/backup.ts`, cron 01:30 heure de Tunis, avant la purge) : une journée de plus de 30 jours jamais exportée part en Excel (mêmes feuilles que l'export manuel) par e-mail aux admins à e-mail confirmé, est marquée exportée, puis la purge la supprime. Sans destinataire ou si Resend refuse l'envoi, rien n'est marqué et la journée reste en base. 31 journées au plus par e-mail, la suite part dans la foulée.
- Feuilles de l'export déplacées dans `convex/lib/exportSheets.ts`, mise en forme Excel partagée navigateur / serveur dans `convex/lib/excelSheets.ts`.
- Test `convex/backup.test.ts` (31 tests au total) ; typage, lint et build OK. Envoi réel de l'e-mail de secours pas encore vérifié.

## Excel avec graphiques (01/12/2026)
- Tous les Excel (export manuel, export de secours, rapports hebdo / mensuel) ouvrent sur une feuille **tableau de bord** : bandeau marine, filet or, tuiles d'indicateurs, puis des **graphiques Excel natifs** (barres, courbes, anneaux, secteurs) liés à une feuille « Données … » (tableaux avec barres de données et échelles de couleurs).
- Export : cartons, cadence, déchets % par jour, présents/absents, cartons par article, déchets par type, appel, cartons par heure, postes R/S/P, checklist, lignes. Fiches détaillées : en-têtes marine, lignes alternées, codes de présence et statuts colorés, barres de données sur cartons et cadence.
- Rapport hebdo / mensuel : feuille **Présence** (pointages par jour, taux de présence par jour, répartition, opérants les plus absents, présence par ligne) et, nouveau, feuille **Production** de la période (mêmes chiffres que le tableau de bord, journées purgées comprises). L'e-mail HTML ne change pas.
- write-excel-file ne fait pas de graphiques : `convex/lib/xlsx/inject.ts` ajoute au fichier les parties DrawingML (graphiques avec valeurs en cache) et les règles de mise en forme conditionnelle. Dépendance directe `fflate`.
- Vérifié : XML de chaque partie bien formé, test dans `backup.test.ts`, rendu contrôlé dans LibreOffice (conversion PDF d'un export et d'un rapport d'exemple) ; axes des valeurs forcés à partir de 0. Pas encore ouvert dans Microsoft Excel ni Google Sheets.


## Installer l'application (01/12/2026)
- La PWA était déjà installable (manifeste et service worker en ligne), mais Chrome n'affiche plus de lui-même la proposition sur téléphone. Carte « Installer l'application » sous la connexion : sur Chrome / Edge / Samsung Internet, elle ouvre la fenêtre d'installation du navigateur (`beforeinstallprompt`, gardé dès le chargement par `src/lib/pwaInstall.ts`) ; sur iPhone (Safari, pas d'installation automatique) et ailleurs, un mode d'emploi en 3 étapes. Cachée une fois l'app ouverte depuis l'écran d'accueil.
- Animation : l'icône BK Food descend se poser sur l'écran d'accueil d'un petit téléphone (SVG, `InstallPhone` + `install.css`), rejouée au survol et au toucher, coche or après installation ; coupée si les animations sont réduites.
- Manifeste complété : `id`, `scope`, `orientation: portrait`, `display_override`, `categories`.
- Vérifié sur téléphone simulé (playwright-cli, 390 × 844) : carte, animation, mode d'emploi. La fenêtre d'installation réelle de Chrome reste à essayer sur un vrai téléphone après déploiement.

## À faire ensuite
- Production : avant de pousser, vérifier qu'aucun pointage « retard » n'existe (sinon le déploiement du schéma échoue) et que les opérants ont un matricule numérique (les « Test » T001 à T004 ne pourront plus être modifiés).
- Rapports : l'admin doit confirmer son e-mail (Plus → E-mail de connexion) pour les recevoir ; sans domaine vérifié chez Resend, l'envoi ne marche que vers l'adresse du compte Resend.
- Admin : ajouter son e-mail (Réglages → E-mail de connexion, adresse du compte Resend) et tester « Mot de passe oublié » de bout en bout.
- Avant l'usage réel : changer le mot de passe admin, désactiver `chef1` et les opérants « Test », créer les vrais chefs et importer la vraie liste des opérants.
- Resend : vérifier un domaine (ex. celui de BK Food) pour envoyer à n'importe quelle adresse, puis `npx convex env set --prod AUTH_EMAIL_FROM "Gestion de stock <no-reply@domaine>"`.
- Si la clé Resend est régénérée : `npx convex env set [--prod] RESEND_API_KEY …` (dev et prod).
- Hébergement : l'offre gratuite Hobby de Vercel est réservée à l'usage non commercial ; prévoir Vercel Pro ou Cloudflare Pages / Netlify.
- Remplacer le logo (`public/favicon.svg`) par celui de BK Food si souhaité, puis `npm run generate-pwa-assets`.
- Tests automatiques des droits avec `convex-test` (pour l'instant vérifiés à la main par script).

## Décisions prises
- Backend : Convex (offre gratuite, largement suffisante pour ~15 comptes et 100 opérants)
- Opérants sans compte
- Connexion : chefs par matricule, admin par e-mail (ou matricule)
- Cadence en cartons/min et boîtes/min
- Visa = bouton « Valider » (qui + quand)
- En ligne uniquement
- Temps de l'article = somme des durées des chariots (les pauses entre chariots ne comptent pas)

## Points à confirmer
- Le jour de congé hebdomadaire est pointé « C » (congé), comme demandé, et non « R » (repos) : à confirmer.
- Le temps de l'article (somme des durées des chariots) correspond-il à ce que vous calculez sur papier ?
- Les e-mails de Resend sont en anglais (« Validate your email address ») : la bibliothèque ne permet pas encore de les traduire.

## Barre d'onglets flottante (01/12/2026)
- Barre du bas redessinée (`src/features/layout/BottomNav.tsx`) : l'onglet actif monte dans un rond marine et la barre se creuse dessous ; le rond glisse d'un onglet à l'autre. Mêmes icônes lucide, couleurs « Atelier ». Vérifié sur un téléphone simulé (390 px, 5 onglets admin).

## Écran de connexion revu (01/12/2026)
- Choix « Chef de ligne / Administrateur » : clavier numérique pour le matricule du chef (bouton « abc » si lettres), « Mot de passe oublié » seulement pour l'admin.
- Profil et matricule du dernier chef retenus sur le téléphone (`lastLogin.ts`, jamais le mot de passe), « Ce n'est pas vous ? ».
- En-tête compact (tient sur 360 × 640), fond à motif de couvercles (`auth.css`), ligne d'installation compacte et cachée sur ordinateur.
- Message hors connexion (`lib/useConnection.ts`, partagé avec le bandeau du `Shell`), roue dans le bouton, avertissement « Majuscules activées ».
- Vérifié sur téléphone simulé (dev) : profil chef, matricule retenu, mode admin, erreur d'identifiants, hors connexion. Non vu à l'écran : la roue (trop brève), l'avertissement majuscules, la ligne d'installation (navigateur de test vu comme un ordinateur).

## Interface : journée, chariots, visa, admin (01/12/2026)
- Frise d'avancement Appel → Articles → Datage → Visa en haut de la journée (`DayProgress`), collée en haut dans les fiches ; remplace les sous-onglets.
- Fiche chariot : numéro suivant, début = fin du précédent, curseur sur « Q. cartons », déchets en − / + (`Stepper`), « Enregistrer et chariot suivant » avec confirmation dans la fiche. Test `entryForm.test.ts`.
- « Vérifier et signer » : chiffres clés et contrôles avant le visa (`recap/SignSheet`) ; appel incomplet = bouton « Aller à l'appel ».
- Tableau de bord : bloc « À faire » (`TodoCard`) ; `Dashboard.tsx` découpé (`parts.tsx`, `DetailPanels.tsx`).
- Opérants : filtre par site, nombre de résultats, « Effacer les filtres », recherche sans accents, croix d'effacement.
- Squelettes de chargement (`components/Skeleton.tsx`) ; vibrations (`lib/haptics.ts`).
- Barre du bas : l'onglet reste allumé sur les pages filles (détail d'une journée → Journées, export → Réglages).
- Vérifié sur téléphone simulé (dev, données de test supprimées ensuite) : chef (frise, 2 chariots enchaînés, récapitulatif bloqué puis signature), admin (À faire, tableau de bord, recherche « hedi » + site, validation). Squelettes vus sur une page d'aperçu. Vibrations non vérifiables dans le navigateur de test.
