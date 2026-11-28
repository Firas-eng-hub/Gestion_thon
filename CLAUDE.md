# Gestion Thon — CLAUDE.md

## L'application
PWA mobile-first, **en français**, qui remplace les formulaires papier de l'atelier emballage de BK Food (conserverie de thon). Les modèles scannés sont dans `Refrences/` : FOR-PRD-012, 013, 023 et 024, plus les formules manuscrites. Le vocabulaire est dans `glossary.md`.

**Rôles :**
- **admin** : crée les chefs de ligne, les lignes et les articles. Ajoute, modifie, mute et désactive les opérants. Valide les journées, consulte le tableau de bord et exporte les données.
- **chef** (chef de ligne) : fait l'appel du jour, remplit les formulaires de sa ligne et valide (signe) la journée.
- **opérant** : simple fiche, **sans compte**. Environ 100 opérants.

**Contraintes :** utilisé surtout sur téléphone, réseau fiable (en ligne uniquement), données supprimées 30 jours après la date de production, seulement après export par l'admin.

## Stack
- Vite 8 + React 19 + TypeScript, `vite-plugin-pwa` (autoUpdate), Tailwind v4
- **Convex** pour le backend : base de données, fonctions, cron et authentification avec `@convex-dev/auth` (Password : matricule pour tous, e-mail en plus pour l'admin)
- `react-router`, `recharts` pour les graphiques, `zod` pour la validation, Vitest et `convex-test` pour les tests

## Scripts
- `npm run dev` : le front avec Vite.
- `npm run dev:backend` (`npx convex dev`) : le backend. Sans compte Convex, `CONVEX_AGENT_MODE=anonymous npx convex dev` lance un backend local (port 3210, écrit dans `.env.local`).
- Premier admin : `npx convex run users:seedAdmin '{"matricule":"admin","fullName":"Administrateur","password":"..."}'`.
- `npm run build` : vérification des types puis build de production
- `npm run lint` : oxlint
- `npm test` : Vitest
- `npm run generate-pwa-assets` : régénère les icônes depuis `public/favicon.svg`

## Organisation des dossiers
- `convex/` : `schema.ts`, les fonctions par domaine, `crons.ts`, `lib/auth.ts` (helpers de rôle), `lib/metrics.ts` (formules), `lib/attendance.ts` (codes de présence P, A, C, R, AUTO, RC), `presence.ts` (calendrier de l'opérant)
- `convex/reports/` : rapports de présence par e-mail (`data.ts` données, `excel.ts` classeur, `charts.ts` + `html.ts` e-mail, `mailer.ts` API Resend, `send.ts` cron et envoi manuel) ; statistiques dans `lib/reportStats.ts`
- `src/features/{auth,production,admin,dashboard,export}` : les écrans (`admin/operators/` : fiche, formulaire, calendrier et import des opérants) (l'appel est un onglet de `production/`) ; `src/features/layout/` : le cadre commun (`Shell`)
- `src/App.tsx` : routes et gardes par rôle

## Règles du projet
- **Architecture modulaire** : un fichier = une responsabilité (un domaine Convex, un écran, un composant). Tout **nouveau fichier fait moins de 200 lignes** ; au-delà, découper (sous-dossier par domaine, comme `convex/reports/` ou `src/features/admin/operators/`). Un fichier existant qu'on modifie fortement et qui dépasse 200 lignes est découpé au passage.
- **Présence** : codes P présent, A absent, C congé, R repos, AUTO autorisation, RC récupération (pas de « retard »), définis uniquement dans `convex/lib/attendance.ts`. Seuls P et AUTO peuvent être affectés à un poste. Le **matricule** est un nombre : c'est le code de l'opérant.
- **Rapports e-mail** : chaque lundi (semaine précédente) et le 1er du mois (mois précédent), cron `reports.send.scheduled` vers les admins qui ont un e-mail confirmé. Graphiques en HTML pur dans l'e-mail (pas d'images ni de JavaScript), Excel joint, **rien n'est stocké**.
- **Toute l'interface est en français**, pensée d'abord pour le mobile : grandes zones tactiles, une colonne.
- Les **formules** des indicateurs vivent uniquement dans `convex/lib/metrics.ts`. Le front et les requêtes les importent ; elles ne sont jamais recopiées ailleurs. Cadence = cartons/min.
- **Chaque fonction Convex publique** vérifie le rôle avec `requireAdmin` ou `requireChef`. Convex n'a pas de RLS : sans ce contrôle, la fonction est ouverte à tous.
- Le chef n'écrit que dans les journées de **sa ligne** au statut `draft`. Une journée `validated` est verrouillée pour tout le monde.
- Les opérants sont **désactivés**, jamais supprimés.
- Le cron purge les journées de plus de **30 jours uniquement si elles ont été exportées** (`exportedAt`).
- Les clés des objets renvoyés par Convex doivent être en ASCII (pas d'accents) : l'export renvoie donc des en-têtes + lignes.
- Connexion : chefs par matricule (`signInWithUsernamePassword`), admin par e-mail (`signInWithEmailPassword`, refusé aux chefs dans `users.checkActiveOnSignIn`) ou matricule. Les e-mails passent par Resend ; `RESEND_API_KEY`, `SITE_URL` et `AUTH_EMAIL_FROM` sont des variables du déploiement Convex (`npx convex env set`, dev et `--prod`), jamais dans le code ni sur Vercel (le front n'envoie aucun e-mail). Copie locale de la clé dans `.env`, ignoré par git : ne jamais le commiter.
- Les comptes sont créés uniquement par l'admin (`users.createAccount`) : ne jamais exporter `signUpWithUsernamePassword` dans `convex/auth.ts`.
- **Design** : direction « Atelier », détaillée dans `design.md` (à lire avant toute modification d'interface). Fonds pierre chauds (`page`, `card`, `raised`), trois rôles de texte (`fg`, `fg2`, `fg3`), un seul accent `accent` (bleu marine) réservé à l'action principale et à la sélection, filet `kraft` uniquement sous la marque et les titres de page. Titres en IBM Plex Serif, corps en IBM Plex Sans, IBM Plex Mono pour chiffres et codes, poids 400 à 600, icônes lucide 16 à 20 px trait 1.5, pas d'emoji ni de libellés en majuscules. Le tampon (`Stamp`) sert uniquement aux visas et aux journées validées. Les feuilles modales passent par `Sheet` (portail), les mots de passe par `PasswordInput`.
- Pas de `window.confirm` / `alert` : utiliser `useConfirm` et `useToast` (`src/components/ui.tsx`).
- Après chaque étape terminée, **mettre à jour `progress.md`**.

<!-- convex-ai-start -->

This project uses [Convex](https://convex.dev) as its backend.

When working on Convex code, **always read
`convex/_generated/ai/guidelines.md` first** for important guidelines on
how to correctly use Convex APIs and patterns. The file contains rules that
override what you may have learned about Convex from training data.

Convex agent skills for common tasks can be installed by running
`npx convex ai-files install`.

<!-- convex-ai-end -->
