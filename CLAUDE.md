# Gestion Thon — CLAUDE.md

PWA mobile-first **en français** qui remplace les fiches papier de l'atelier emballage de BK Food (conserverie de thon) : FOR-PRD-012, 013, 023, 024 (scans dans `Refrences/`, non versionné). Vocabulaire : `glossary.md`. Design : `design.md`. Avancement : `progress.md`.

**Rôles** — admin : comptes, lignes, articles, opérants, validation, tableau de bord, export, rapports. Chef de ligne : appel et fiches de sa ligne, signature. Opérant : simple fiche sans compte (~100), matricule numérique = son code.
**Contraintes** — téléphone d'abord, en ligne uniquement, journées purgées 30 jours après leur date **seulement si exportées**.

## Stack et commandes
Vite 8 + React 19 + TS, Tailwind v4, `vite-plugin-pwa`, `react-router`, `recharts`, `write-excel-file`. Backend **Convex** (BDD, fonctions, crons, `@convex-dev/auth`). Tests Vitest + `convex-test`.
- `npm run dev` (front) · `npm run dev:backend` (`npx convex dev`, déploiement dev) · `npm test` · `npm run lint` (oxlint) · `npm run build` (tsc + vite)
- `npx convex codegen` après ajout d'un module Convex · premier admin : `npx convex run users:seedAdmin '{...}'`
- Déploiement : push sur `main` → Vercel lance `convex deploy` (prod) puis le build.

## Carte du projet — où chercher (ne pas fouiller ailleurs)
| Sujet | Backend (`convex/`) | Front (`src/`) |
|---|---|---|
| Schéma, validateurs | `schema.ts` | — |
| Rôles, droits | `lib/auth.ts` (`requireAdmin`, `requireChef`, `requireUser`) | `App.tsx` (routes, gardes) |
| Connexion, comptes | `auth.ts`, `users.ts` | `features/auth/*`, `admin/Accounts.tsx`, `admin/AdminEmail.tsx` |
| Journée (appel, articles, chariots, datage, visas) | `days.ts` (`get`, `setAttendance`, `markAllPresent`, `saveRun`, `setAssignment`, `saveEntry`, `saveControl`, `submit`, `validate`, `sendBack`, `list`) | `features/production/DayPage.tsx` + onglets ci-dessous |
| Onglets de la journée | — | `DayTabs.tsx`, `useDayTabs.ts` (URL `?s=prod&t=…`) ; Appel : `AppelTab` ; Production : `ArticlesTab` (FOR-023/024), `CartonTab` (FOR-012), `DatageTab` (FOR-013), `RecapTab` (visa) |
| Codes de présence P A C R AUTO RC | `lib/attendance.ts` (seule source : libellés, `isWorking`, `defaultStatus`, `WEEKDAYS`) | `production/AttendancePicker.tsx` |
| Opérants | `operators.ts` (`list`, `save`, `importMany`) | `admin/Operators.tsx`, `admin/operators/` (`OperatorSheet`, `OperatorForm`, `ImportSheet`) |
| Calendrier / planning de l'opérant | `presence.ts` (`calendar`, `setDay`, table `plannedAttendance`) | `admin/operators/PresenceCalendar.tsx` |
| Lignes, articles | `referentiel.ts` | `admin/Referentiel.tsx` |
| Formules (déchets %, cadence) | `lib/metrics.ts` (seule source) | `production/MetricsCard.tsx` |
| Tableau de bord | `dashboard.ts` (`overview`) | `features/dashboard/Dashboard.tsx` |
| Export Excel manuel | `exports.ts` (`data`, `markExported`) | `features/export/ExportPage.tsx` |
| Rapports e-mail hebdo / mensuel | `reports/` : `data.ts`, `excel.ts`, `charts.ts`, `html.ts`, `mailer.ts` (API Resend), `send.ts` ; stats `lib/reportStats.ts` | `export/ReportsCard.tsx` |
| Purge 30 jours, crons | `purge.ts`, `crons.ts` | — |
| Dates (Tunis UTC+1, périodes) | `lib/dates.ts` | `lib/format.ts` (affichage fr, erreurs) |
| Composants UI | — | `components/ui.tsx` (Button, Field, Input, Select, Sheet, Segmented, Badge, useToast, useConfirm, useRunner), `Stamp.tsx`, `Logo.tsx`, `layout/Shell.tsx` |
| Types du front | — | `production/types.ts` (`DayData` = retour de `days.get`) |
| Tests | `lib/metrics.test.ts`, `dashboard.test.ts`, `presence.test.ts`, `reports.test.ts` | — |

**Tables** : `users`, `lines`, `articles`, `operators` (matricule, site, dayOff, lineId), `productionDays` (statut draft → submitted → validated, `exportedAt`), `attendance`, `plannedAttendance`, `articleRuns`, `runAssignments` (R/S/P), `cartonEntries`, `printControls`.

## Règles du projet
- **Interface 100 % en français**, mobile d'abord : grandes zones tactiles, une colonne.
- **Architecture modulaire** : un fichier = une responsabilité. **Tout nouveau fichier < 200 lignes** ; sinon découper en sous-dossier (modèle : `convex/reports/`, `admin/operators/`). Un gros fichier fortement modifié est découpé au passage.
- **Formules** uniquement dans `lib/metrics.ts`, **codes de présence** uniquement dans `lib/attendance.ts` : importer, ne jamais recopier. Cadence = cartons/min.
- **Chaque fonction Convex publique** appelle `requireAdmin` / `requireChef` / `requireUser` (pas de RLS). Une action passe par une `internalQuery` qui vérifie le rôle.
- Le chef n'écrit que dans **sa ligne**, au statut `draft`. `validated` = verrouillé pour tous.
- Opérants **désactivés, jamais supprimés**. Seuls P et AUTO sont affectables à un poste.
- Clés des objets renvoyés par Convex en **ASCII** (l'export renvoie en-têtes + lignes).
- Connexion : chefs par matricule, admin par e-mail ou matricule. Comptes créés par l'admin seulement (`users.createAccount`) : ne jamais exporter `signUpWithUsernamePassword`.
- **Secrets** : `RESEND_API_KEY`, `SITE_URL`, `AUTH_EMAIL_FROM` = variables du déploiement Convex (`npx convex env set`, `--prod`), jamais dans le code ni sur Vercel. Copie locale dans `.env` (ignoré par git, ne jamais commiter).
- **Rapports** : cron lundi (semaine précédente) et 1er du mois (mois précédent) vers les admins à e-mail confirmé ; graphiques en HTML pur, Excel joint, rien de stocké.
- **Design « Atelier »** (`design.md` avant toute UI) : fonds `page`/`card`/`raised`, textes `fg`/`fg2`/`fg3`, un seul accent marine (action principale, sélection), filet `kraft` sous marque et titres, IBM Plex Serif/Sans/Mono, icônes lucide 16–20 px trait 1.5, pas d'emoji ni de majuscules. `Stamp` = visas uniquement. Modales via `Sheet`, mots de passe via `PasswordInput`, jamais `window.confirm`/`alert` (`useConfirm`, `useToast`).
- Après chaque étape : **mettre à jour `progress.md`** (et `glossary.md` si nouveau terme, cette carte si nouveau fichier).

## Convex
Avant de coder dans `convex/`, lire `convex/_generated/ai/guidelines.md` (prime sur les connaissances d'entraînement). Skills : `npx convex ai-files install`.
