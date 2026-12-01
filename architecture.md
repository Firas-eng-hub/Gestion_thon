# Architecture — Gestion de stock

Document de référence de tout le projet : comment l'application est construite, où se trouve chaque chose et ce qu'il faut toucher pour la modifier. Complète `CLAUDE.md` (règles), `design.md` (interface), `glossary.md` (vocabulaire, formules) et `progress.md` (avancement).

## 1. Vue d'ensemble

```
Téléphone (PWA React)  ──WebSocket──►  Convex (base + fonctions + crons + auth)  ──►  Resend (e-mails)
        ▲                                         ▲
        └──────── Vercel (site statique) ─────────┘  push sur main : convex deploy puis build Vite
```

- **Front** : Vite 8, React 19, TypeScript, Tailwind v4, `react-router`, `vite-plugin-pwa` (installable, en ligne uniquement). Code dans `src/`.
- **Backend** : Convex. Requêtes réactives (l'écran se met à jour seul), mutations transactionnelles, crons, `@convex-dev/auth`. Code dans `convex/`.
- **E-mails** : Resend (mot de passe oublié, confirmation d'e-mail, rapports hebdo et mensuels).
- **Hébergement** : Vercel. `vercel.json` lance `npx convex deploy --cmd 'npm run build'`, réécrit toutes les URL vers `index.html` (SPA) et ne met pas en cache `sw.js`.
- **Déploiements Convex** : dev (local, `npx convex dev`) et production (utilisée par le site).

## 2. Rôles et droits

| Rôle | Compte | Peut |
|---|---|---|
| admin | oui (matricule ou e-mail) | tout : comptes, lignes, articles, opérants, planning, validation, **correction après validation**, tableau de bord, export, rapports |
| chef | oui (matricule) | ouvrir la journée de **sa ligne**, faire l'appel, remplir les fiches, signer, reprendre une journée transmise non validée |
| opérant | non | rien : simple fiche (matricule numérique) |

Contrôles côté serveur (pas de RLS chez Convex) :
- `convex/lib/auth.ts` : `currentUser`, `requireUser`, `requireAdmin`, `requireChef`. **Chaque fonction publique en appelle un.**
- `convex/lib/dayAccess.ts` : droits sur une journée.
  - `loadReadableDay` : l'admin lit tout, le chef seulement sa ligne.
  - `loadEditableDay` / `loadEditableRun` : le chef écrit seulement au statut `draft` ; l'admin écrit à tout statut.
  - `markValidatedEdit` : si la journée est validée, note `editedAfterValidationAt/By` et remet `exportedAt` à vide.
- Côté front, `App.tsx` choisit les routes selon `users.me` (chef : `/chef/…`, admin : `/admin/…`) ; `days.get` renvoie `canEdit` que chaque onglet utilise pour griser les champs.

## 3. Cycle de vie d'une journée

```
            ouvrir (chef)            signer (chef)              valider (admin)
  (aucune) ─────────────► draft ─────────────────► submitted ─────────────────► validated
                           ▲   ◄── reprendre (chef, recall) ──┘                     │
                           └────── renvoyer avec commentaire (admin, sendBack) ─────┘(non)
                                                                                    │
                                     corriger (admin seulement, tracé) ◄────────────┘
```

| Statut | Chef | Admin |
|---|---|---|
| `draft` (brouillon) | modifie, signe (`days.submit`, appel complet obligatoire) | modifie |
| `submitted` (transmise) | lecture ; peut reprendre (`days.recall`) | modifie, valide (`days.validate`) ou renvoie (`days.sendBack`) |
| `validated` (validée) | lecture seule | **corrige** (appel, articles, affectations, chariots, datage, observations, calendrier de l'opérant) |

### Correction après validation (admin)
- Aucune action à faire : sur une journée validée, l'admin voit les fiches modifiables comme avant la validation. Un encadré (`production/ValidatedNotice.tsx`) le rappelle.
- Chaque mutation passe par `loadEditableDay` → `markValidatedEdit` : enregistre **qui** (`editedAfterValidationBy`) et **quand** (`editedAfterValidationAt`, dernière correction).
- La journée reste **validée** (le visa n'est pas retiré) mais `exportedAt` est effacé : elle réapparaît « à exporter » et la purge des 30 jours attend un nouvel export, pour que l'Excel archivé contienne la version corrigée.
- Le calendrier de l'opérant (`presence.setDay`) peut aussi corriger le pointage d'une journée validée, avec la même trace.
- Le chef voit « Corrigée après validation par … le … » sur la journée ; l'export Excel a une colonne « Corrigée après visa » (feuille Journées).
- Test : `convex/adminEdit.test.ts` (chef refusé, admin accepté, trace, export à refaire) et `presence.test.ts`.

## 4. Modèle de données (`convex/schema.ts`)

| Table | Rôle | Index utiles |
|---|---|---|
| `users` | comptes admin / chef (`role`, `matricule`, `lineId`, `active`) | `by_matricule`, `by_role` |
| `lines` | lignes (site, nom) | — |
| `articles` | produits conditionnés | `by_name` |
| `operators` | opérants (matricule, site, `dayOff`, `lineId`, `active`) | `by_matricule`, `by_line` |
| `plannedAttendance` | planning saisi par l'admin (congé prévu…) | `by_operator_date`, `by_date` |
| `productionDays` | une journée par ligne et date : statut, visas, `appelDoneAt`, `adminComment`, `exportedAt`, `editedAfterValidationAt/By` | `by_line_date`, `by_date`, `by_status` |
| `attendance` | l'appel (P A C R AUTO RC) | `by_day`, `by_day_operator`, `by_operator` |
| `articleRuns` | article passé sur la ligne (FOR-023 : lot, heures, checklist) ; sans `endTime` = en cours | `by_day` |
| `runAssignments` | affectation R / S / P (FOR-024) | `by_run`, `by_day` |
| `cartonEntries` | un chariot (FOR-012 : quantités, déchets) | `by_run`, `by_day` |
| `printControls` | contrôle impression et datage (FOR-013) | `by_run`, `by_day` |
| `dailyStats` | résumé d'une journée purgée (sommes, appel, absences, tâches, checklist), gardé sans limite pour le tableau de bord | `by_date` |

Règles : opérants et comptes **désactivés, jamais supprimés** ; clés renvoyées au front en ASCII ; heures `HH:MM`, dates `YYYY-MM-DD` (heure de Tunis, `lib/dates.ts`).

## 5. Backend : modules Convex

| Fichier | Fonctions publiques | Rôle |
|---|---|---|
| `auth.ts`, `auth.config.ts` | connexion matricule / e-mail, mot de passe oublié | inscription publique non exportée |
| `users.ts` | `me`, `myEmail`, `listAccounts`, `createAccount`, `updateAccount`, `resetPassword` ; interne `seedAdmin` | comptes |
| `days.ts` | `findMine`, `open`, `get`, `setObservations`, `setAttendance`, `markAllPresent`, `finishAppel`, `saveEntry`, `removeEntry`, `saveControl`, `removeControl`, `submit`, `recall`, `validate`, `sendBack`, `list` | journée, appel, chariots, datage, visas |
| `runs.ts` | `saveRun`, `endRun`, `removeRun`, `setAssignment` | articles et affectations |
| `operators.ts` | `list`, `save`, `importMany` | opérants |
| `presence.ts` | `calendar`, `setDay` | calendrier / planning de l'opérant |
| `referentiel.ts` | `listLines`, `saveLine`, `listArticles`, `saveArticle` | lignes et articles |
| `dashboard.ts` | `overview` | indicateurs de l'admin (journées présentes + résumés `dailyStats` ; calcul dans `lib/daySummary.ts`, `lib/overview.ts`) |
| `exports.ts` | `data`, `markExported` | Excel manuel (7 feuilles, construites par `lib/exportSheets.ts`) |
| `lib/xlsx/` | — | tous les Excel : feuille tableau de bord (indicateurs + graphiques Excel natifs), fiches stylées, feuille de données des graphiques ; graphiques ajoutés au fichier de write-excel-file par `inject.ts` (fflate) |
| `backup.ts` | internes `pending`, `markExported`, `run` | export de secours par e-mail des journées de 30 jours jamais exportées |
| `purge.ts` | `upcoming` ; interne `run` | purge 30 jours des journées exportées (résumé gardé dans `dailyStats`) |
| `reports/` | `send.sendNow` ; interne `send.scheduled` | rapports e-mail (`data`, `excel`, `charts`, `html`, `mailer`) |
| `crons.ts` | — | export de secours 01:30, purge 02:00, rapport lundi 06:00, rapport le 1er 06:30 (Tunis) |

Bibliothèque partagée `convex/lib/` (seules sources, à importer, jamais recopier) :
- `metrics.ts` : formules (déchets %, temps, cadence).
- `attendance.ts` : codes de présence, `isWorking`, `defaultStatus`, `WEEKDAYS` (aussi importé par le front).
- `dayOperators.ts` : qui apparaît dans l'appel d'une journée (opérants actifs de la ligne + opérants actifs sans ligne, sauf ceux déjà pointés le même jour sur une autre ligne). Utilisé par `days.get`, `markAllPresent`, `submit`.
- `assignments.ts`, `busy.ts` : un opérant sur un seul article en cours.
- `dayAccess.ts` : droits d'écriture, trace des corrections, contrôles d'heures et de nombres.
- `dates.ts` : date de Tunis, périodes, `RETENTION_DAYS`.
- `reportStats.ts` : statistiques des rapports.

## 6. Front : écrans

```
src/
  App.tsx                    routes et gardes selon le rôle
  main.tsx                   ConvexAuthProvider, router, PWA
  components/                ui.tsx (Button, Sheet, useConfirm, useToast…), Stamp, brand/ (logo)
  lib/format.ts              affichage fr (dates, nombres), messages d'erreur
  features/
    auth/                    Login, ResetPassword, AuthCard
    layout/Shell.tsx         en-tête, barre d'onglets, bandeau hors connexion
    production/              journée (chef et admin)
      DayPage.tsx            page d'une journée : en-tête, ValidatedNotice, accueil, onglets
      DayHome / DayTabs / useDayTabs   navigation (?s=appel | ?s=prod&t=articles|datage|recap)
      AppelTab, AttendancePicker       appel : appel/AppelEntry (saisie), appel/AppelList (après « Terminer l'appel » et pour l'admin), appel/AttendanceSheet (fenêtre + confirmation)
      ArticlesTab + articles/          FOR-023/024 + mise en carton FOR-012 par article
      carton/EntrySheet                fiche d'un chariot
      DatageTab                        FOR-013
      RecapTab                         observations, visas, signer / valider / renvoyer
      ValidatedNotice                  encadré de correction après validation
      ChefToday, ChefHistory           écrans du chef
    admin/                   DaysList, Operators (+ operators/ : fiche, import Excel avec parseOperators), Accounts, AdminEmail, Referentiel
    dashboard/Dashboard.tsx  graphiques recharts (chargé à la demande)
    export/                  ExportPage (Excel), ReportsCard (rapports)
```

Routes : chef `/chef`, `/chef/historique`, `/chef/journee/:dayId`, `/chef/historique/:dayId` ; admin `/admin` (tableau), `/admin/journees`, `/admin/journee/:dayId`, `/admin/operants`, `/admin/comptes`, `/admin/plus`, `/admin/export` ; publiques `/nouveau-mot-de-passe`, toute autre adresse = connexion.

Données : chaque écran lit par `useQuery(api.…)` (temps réel) et écrit par `useMutation` enveloppé dans `useRunner` (toast de succès ou d'erreur). Le type `DayData` (`production/types.ts`) est déduit du retour de `days.get`.

## 7. Flux principaux

1. **Journée du chef** : `days.open` → appel (`setAttendance`, `markAllPresent` qui applique planning et jour de congé, puis `finishAppel` ; ensuite chaque correction passe par la fenêtre d'un opérant et une confirmation) → articles (`runs.saveRun` avec affectations, `endRun`) → chariots (`saveEntry`) → datage (`saveControl`) → `submit`.
2. **Visa de l'admin** : `/admin/journees` → journée → onglet Visa → `validate` ou `sendBack` ; ensuite correction directe si besoin (section 3).
3. **Export et purge** : `exports.data` (période) → Excel côté navigateur (`write-excel-file`) → `markExported`. La nuit, `backup.run` envoie par e-mail aux admins l'Excel des journées de plus de 30 jours jamais exportées et les marque exportées (seulement si l'envoi réussit), puis `purge.run` enregistre le résumé de chaque journée de plus de 30 jours **déjà exportée** dans `dailyStats` et supprime son détail.
4. **Rapports** : cron → `reports/send.scheduled` → `data.presence` (internalQuery) → HTML (< 100 Ko) + Excel → Resend vers les admins à e-mail confirmé. Rien n'est stocké.

## 8. Modifier le projet : où aller

| Je veux… | Fichiers |
|---|---|
| ajouter un champ à une fiche | `schema.ts` (champ optionnel), mutation dans `days.ts` / `runs.ts`, formulaire dans `production/…`, colonne dans `lib/exportSheets.ts` |
| changer une formule | `convex/lib/metrics.ts` (+ `metrics.test.ts`), affichage `MetricsCard.tsx` |
| ajouter un code de présence | `schema.ts` (`vAttendance`) + `lib/attendance.ts` uniquement |
| changer un droit | `lib/auth.ts`, `lib/dayAccess.ts`, puis `canEdit` dans `days.get` |
| ajouter un écran | `src/features/<domaine>/`, route dans `App.tsx`, entrée de menu (`CHEF_NAV` / `ADMIN_NAV`) |
| changer le style | `src/index.css` (`@theme`) en suivant `design.md` |
| changer les rapports | `convex/reports/*`, garder l'e-mail sous 100 Ko (`reports.test.ts`) |

Après un nouveau module Convex : `npx convex codegen`. Avant de pousser : `npm test`, `npm run lint`, `npm run build`. Fichiers de moins de 200 lignes. Mettre à jour `progress.md`, `glossary.md`, la carte de `CLAUDE.md` et ce document.

## 9. Tests

Vitest + `convex-test` (`npm test`) : `lib/metrics.test.ts` (formules), `dashboard.test.ts`, `presence.test.ts` (calendrier, correction d'une journée validée), `runs.test.ts` (un opérant par article en cours, reprise), `adminEdit.test.ts` (correction après validation), `appel.test.ts` (opérants de l'appel), `src/features/admin/operators/parseOperators.test.ts` (import Excel), `reports.test.ts` (taille de l'e-mail), `backup.test.ts` (résumé gardé par la purge, export de secours).
