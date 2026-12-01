# Gestion de stock — CLAUDE.md

PWA mobile-first **en français** qui remplace les fiches papier de l'atelier emballage de BK Food (conserverie de thon) : FOR-PRD-012, 013, 023, 024 (scans dans `Refrences/`, non versionné). Vocabulaire : `glossary.md`. Design : `design.md`. Architecture complète : `architecture.md`. Avancement : `progress.md`.

**Rôles**
- **admin** : crée les chefs de ligne, les lignes et les articles ; ajoute, modifie, mute et désactive les opérants ; valide les journées (et peut les corriger après validation, correction tracée), consulte le tableau de bord, exporte, reçoit les rapports.
- **chef** (chef de ligne) : fait l'appel du jour, remplit les fiches de sa ligne et signe la journée.
- **opérant** : simple fiche **sans compte** (~100), matricule numérique = son code.

## Contraintes
- Utilisé **principalement sur téléphone** : mobile d'abord, une colonne, grandes zones tactiles (48 px).
- Réseau fiable, **en ligne uniquement** (PWA installable, pas de mode hors ligne).
- Journées supprimées 30 jours après leur date, **seulement si l'admin les a exportées**.

## Architecture modulaire (obligatoire)
- Un fichier = une responsabilité (un domaine Convex, un écran, un composant, un hook).
- **Tout nouveau fichier fait moins de 200 lignes.** Au-delà, découper en sous-dossier (modèles : `convex/reports/`, `src/features/admin/operators/`). Un fichier existant de plus de 200 lignes fortement modifié est découpé au passage.

## Stack
- Vite 8 + React 19 + TypeScript, `vite-plugin-pwa` (autoUpdate), Tailwind v4
- **Convex** : base de données, fonctions, crons, authentification `@convex-dev/auth` (Password : matricule pour tous, e-mail en plus pour l'admin) ; e-mails par Resend
- `react-router`, `recharts` (graphiques), `write-excel-file` (Excel), `zod` (validation), Vitest + `convex-test` (tests)

## Scripts
- `npm run dev` (front) · `npm run dev:backend` (`npx convex dev`, déploiement dev ; sans compte : `CONVEX_AGENT_MODE=anonymous npx convex dev`, backend local port 3210)
- `npm test` · `npm run lint` (oxlint) · `npm run build` (tsc + vite) · `npm run generate-pwa-assets` (icônes depuis `public/favicon.svg`)
- `npx convex codegen` après ajout d'un module Convex · premier admin : `npx convex run users:seedAdmin '{"matricule":"admin","fullName":"Administrateur","password":"..."}'`
- Déploiement : push sur `main` → Vercel lance `convex deploy` (prod) puis le build.

## Carte du projet — où chercher (ne pas fouiller ailleurs)
| Sujet | Backend (`convex/`) | Front (`src/`) |
|---|---|---|
| Schéma, validateurs | `schema.ts` | — |
| Rôles, droits | `lib/auth.ts` (`requireAdmin`, `requireChef`, `requireUser`) | `App.tsx` (routes, gardes) |
| Connexion, comptes | `auth.ts`, `users.ts` | `features/auth/*` (`SignIn` + `IdentifierField` : profil chef/admin, matricule retenu `lastLogin.ts` ; `Forgot` ; fond `auth.css` ; état réseau `lib/useConnection.ts` ; dont `InstallApp` + `InstallPhone` : carte animée « Installer l'application » ; événement d'installation gardé par `lib/pwaInstall.ts`, importé dans `main.tsx`), `admin/Accounts.tsx`, `admin/AdminEmail.tsx` |
| Journée (appel, articles, chariots, datage, visas) | `days.ts` (`get`, `setAttendance`, `markAllPresent`, `finishAppel`, `saveEntry`, `saveControl`, `submit`, `recall` (le chef reprend sa journée transmise), `validate`, `sendBack`, `list`) ; articles et affectations : `runs.ts` (`saveRun`, `endRun`, `removeRun`, `setAssignment`) ; droits de la journée et trace des corrections après validation `lib/dayAccess.ts` (`markValidatedEdit`) ; opérants de l'appel (tous affichés ; à pointer : ligne + sans ligne) `lib/dayOperators.ts` ; règle « un opérant sur un seul article en cours » `lib/assignments.ts`, `lib/busy.ts` | `features/production/DayPage.tsx` + onglets ci-dessous |
| Onglets de la journée | — | `DayHome.tsx` (accueil : tuiles Appel / Production, retour), `DayProgress.tsx` (frise Appel → Articles → Datage → Visa, raccourcis), `DayTabs.tsx` (`NextStep`), `useDayTabs.ts` (URL `?s=appel` ou `?s=prod&t=…`, sans `s` = accueil) ; Appel : `AppelTab` (`production/appel/` : `AppelEntry` saisie, `AppelList` liste après « Terminer l'appel », `AttendanceSheet` fenêtre de correction avec confirmation) ; Production : `ArticlesTab` (FOR-023/024 + mise en carton FOR-012 dans chaque article ; `production/articles/` : `RunSheet`, `AssignSheet`, `TaskAssigner`, `RunCartons` ; fiche chariot `production/carton/EntrySheet` + préremplissage `entryForm.ts` (test)), `DatageTab` (FOR-013), `RecapTab` (visa ; feuille « Vérifier et signer » `recap/SignSheet`), `ValidatedNotice` (journée validée corrigée) |
| Codes de présence P A C R AUTO RC | `lib/attendance.ts` (seule source : libellés, `isWorking`, `defaultStatus`, `WEEKDAYS`) | `production/AttendancePicker.tsx` |
| Opérants | `operators.ts` (`list`, `save`, `importMany`) | `admin/Operators.tsx`, `admin/operators/` (`OperatorSheet`, `OperatorForm`, `ImportSheet`, lecture du collage Excel `parseOperators` + test) |
| Calendrier / planning de l'opérant | `presence.ts` (`calendar`, `setDay`, table `plannedAttendance`) | `admin/operators/PresenceCalendar.tsx` |
| Lignes, articles | `referentiel.ts` | `admin/Referentiel.tsx` |
| Formules (déchets %, cadence) | `lib/metrics.ts` (seule source) | `production/MetricsCard.tsx` |
| Tableau de bord | `dashboard.ts` (`overview`) ; résumé d'une journée `lib/daySummary.ts`, calcul des indicateurs depuis les résumés `lib/overview.ts` | `features/dashboard/Dashboard.tsx` (`TodoCard` « À faire », `DetailPanels` bas de page, `parts.tsx` couleurs et blocs) |
| Export Excel manuel | `exports.ts` (`data`, `markExported`) ; feuilles `lib/exportSheets.ts` | `features/export/ExportPage.tsx` |
| Classeurs Excel avec graphiques (tous les Excel : export, secours, rapports) | `lib/xlsx/` : `build.ts` (`buildWorkbook`, `exportWorkbook`), `productionBook.ts` et `presenceBook.ts` (feuilles tableau de bord + données), `detailSheets.ts` (fiches stylées), `chartXml.ts` + `inject.ts` (graphiques Excel natifs et barres de données ajoutés au fichier de write-excel-file), `theme.ts`, `dataSheet.ts`, `refs.ts` | `export/ExportPage.tsx` |
| Rapports e-mail hebdo / mensuel | `reports/` : `data.ts`, `excel.ts`, `charts.ts`, `html.ts`, `mailer.ts` (API Resend), `send.ts` ; stats `lib/reportStats.ts` | `export/ReportsCard.tsx` |
| Purge 30 jours (garde un résumé dans `dailyStats`), export de secours par e-mail, crons | `purge.ts`, `backup.ts`, `crons.ts` | — |
| Dates (Tunis UTC+1, périodes) | `lib/dates.ts` | `lib/format.ts` (affichage fr, erreurs) |
| Logo BK Food | — | `components/brand/` : `AnimatedLogo` (SVG interactif, écran de connexion seulement), `BrandMark` (logo fixe, en-tête) ; `assets/bkfood/mark.svg` |
| Composants UI | — | `components/ui.tsx` (Button, Field, Input, Select, Sheet, Segmented, Badge, useToast, useConfirm, useRunner), `Skeleton.tsx` (squelettes de chargement), `Stepper.tsx` (− / +), `Stamp.tsx`, `layout/Shell.tsx` ; vibrations `lib/haptics.ts` (barre d'onglets flottante `layout/BottomNav.tsx`) |
| Types du front | — | `production/types.ts` (`DayData` = retour de `days.get`) |
| Tests | `lib/metrics.test.ts`, `dashboard.test.ts`, `presence.test.ts`, `runs.test.ts`, `adminEdit.test.ts`, `appel.test.ts`, `reports.test.ts`, `backup.test.ts` | — |

**Tables** : `users`, `lines`, `articles`, `operators` (matricule, site, dayOff, lineId), `productionDays` (statut draft → submitted → validated, `appelDoneAt`, `exportedAt`, `editedAfterValidationAt/By`), `attendance`, `plannedAttendance`, `articleRuns` (`endTime` absent = en cours), `runAssignments` (R/S/P), `cartonEntries`, `printControls`, `dailyStats` (résumé des journées purgées, gardé sans limite).

## Règles du projet
- **Interface 100 % en français**, pensée pour le téléphone (voir Contraintes) ; fichiers < 200 lignes (voir Architecture).
- **Formules** uniquement dans `lib/metrics.ts`, **codes de présence** uniquement dans `lib/attendance.ts` : importer, ne jamais recopier. Cadence = cartons/min.
- **Chaque fonction Convex publique** appelle `requireAdmin` / `requireChef` / `requireUser` (pas de RLS). Une action passe par une `internalQuery` qui vérifie le rôle.
- Le chef n'écrit que dans **sa ligne**, au statut `draft` (il peut reprendre une journée transmise non validée : `recall`). `validated` = verrouillé pour le chef ; l'admin peut encore corriger (trace qui/quand, `exportedAt` remis à vide pour réexporter).
- Opérants **désactivés, jamais supprimés**. Seuls P et AUTO sont affectables à un poste.
- Clés des objets renvoyés par Convex en **ASCII** (l'export renvoie en-têtes + lignes).
- Connexion : chefs par matricule, admin par e-mail ou matricule. Comptes créés par l'admin seulement (`users.createAccount`) : ne jamais exporter `signUpWithUsernamePassword`.
- **Secrets** : `RESEND_API_KEY`, `SITE_URL`, `AUTH_EMAIL_FROM` = variables du déploiement Convex (`npx convex env set`, `--prod`), jamais dans le code ni sur Vercel. Copie locale dans `.env` (ignoré par git, ne jamais commiter).
- **Rapports** : cron lundi (semaine précédente) et 1er du mois (mois précédent) vers les admins à e-mail confirmé ; graphiques en HTML pur, Excel joint, rien de stocké. L'e-mail doit rester **sous 100 Ko** avec 100 opérants (Gmail coupe à 102 Ko ; test dans `reports.test.ts`) : styles répétés en classes (`EMAIL_CSS`), détail complet dans l'Excel.
- **Design « Atelier »** (`design.md` avant toute UI) : fonds `page`/`card`/`raised`, textes `fg`/`fg2`/`fg3`, un seul accent marine (action principale, sélection), filet `gold` (or du logo) sous marque et titres, logo BK Food officiel (`components/brand/`), IBM Plex Serif/Sans/Mono, icônes lucide 16–20 px trait 1.5, pas d'emoji ni de majuscules. `Stamp` = visas uniquement. Modales via `Sheet`, mots de passe via `PasswordInput`, jamais `window.confirm`/`alert` (`useConfirm`, `useToast`).
- Après chaque étape : **mettre à jour `progress.md`** (et `glossary.md` si nouveau terme, cette carte si nouveau fichier).

## Convex
Avant de coder dans `convex/`, lire `convex/_generated/ai/guidelines.md` (prime sur les connaissances d'entraînement). Skills : `npx convex ai-files install`.
