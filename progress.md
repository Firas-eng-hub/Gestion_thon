# Avancement

Dernière mise à jour : 2026-11-28

## Étapes
- [x] Scaffold Vite + React 19 + TypeScript + PWA, git initialisé
- [x] 0. Documents du projet (CLAUDE.md, progress.md, glossary.md)
- [x] 1. Convex : schéma, auth (matricule + mot de passe, sans inscription libre), helpers de rôle, seed du premier admin
- [x] 2. Connexion, mise en page mobile, routage par rôle, bandeau hors ligne
- [x] 3. Admin : opérants (CRUD, mutation de ligne, désactivation, import par copier-coller), comptes (chefs/admins, mot de passe, désactivation), lignes, articles
- [x] 4. Chef : appel → articles (checklist FOR-023 + affectation R/S/P FOR-024) → mise en carton (FOR-012) → datage (FOR-013) → signature
- [x] 5. Admin : relecture, validation ou renvoi des journées, tableau de bord, export Excel, bandeau et cron de purge (30 jours, journées exportées uniquement)

- [x] 6. Refonte de l'interface (unslop) : fonds neutres, accent bleu encre, IBM Plex, icônes lucide, tampon pour les visas, datage en police jet d'encre, logo couvercle
- [x] 7. Prêt pour Vercel : `vercel.json` (build = `convex deploy` + build Vite, réécriture SPA), dépôt GitHub Firas-eng-hub/Gestion_thon (28/11/2026)

- [x] 8. Connexion admin par e-mail + « Mot de passe oublié » via Resend (composants authEmail et resend) ; chefs par matricule. Variables Convex posées sur dev et prod (28/11/2026)

- [x] 9. En ligne sur https://gestionthon.vercel.app (Convex production good-ferret-317). Données de test en production : ligne « 2 / Emb », 2 articles, 4 opérants « Test », comptes `admin` et `chef1` (mots de passe hors dépôt). À désactiver ou remplacer avant l'usage réel (28/11/2026)

## Vérifié
- `npm test` : 14 tests des formules (convex/lib/metrics.test.ts)
- Parcours complet sur téléphone simulé (playwright-cli) : admin → chef → admin → export Excel. Les indicateurs exportés correspondent au calcul à la main.
- Droits : un chef ne peut pas créer d'opérant ni de compte, ne voit pas le tableau de bord et ne modifie pas une journée validée ; l'inscription libre et l'accès anonyme sont refusés.

## À faire ensuite
- Vercel : ajouter `CONVEX_DEPLOY_KEY` (clé de production Convex), déployer, puis créer le premier admin en production (voir README).
- Remplacer le logo (`public/favicon.svg`) par celui de BK Food si souhaité, puis `npm run generate-pwa-assets`.
- Importer la vraie liste des opérants (écran Opérants → Importer).
- Tests automatiques des droits avec `convex-test` (pour l'instant vérifiés à la main par script).

## Décisions prises
- Backend : Convex (offre gratuite)
- Opérants sans compte
- Cadence en cartons/min et boîtes/min
- Visa = bouton « Valider » (qui + quand)
- En ligne uniquement
- Temps de l'article = somme des durées des chariots (les pauses entre chariots ne comptent pas)

## Points à confirmer
- Le temps de l'article (somme des durées des chariots) correspond-il à ce que vous calculez sur papier ?
