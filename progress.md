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
- [x] 7. Déploiement : dépôt GitHub Firas-eng-hub/Gestion_thon, `vercel.json` (build = `convex deploy` + build Vite, réécriture SPA, cache du service worker)
- [x] 8. Connexion admin par e-mail + « Mot de passe oublié » via Resend ; chefs par matricule (e-mail refusé aux chefs côté serveur). Variables Convex `RESEND_API_KEY` et `SITE_URL` posées sur dev et prod
- [x] 9. En ligne : https://gestionthon.vercel.app, relié à Convex production `good-ferret-317`
- [x] 10. Direction de design « Atelier » (`design.md`) : fond pierre, accent marine, titres IBM Plex Serif, filet kraft ; icônes PWA régénérées. Bouton œil (`PasswordInput`) sur la connexion, le nouveau mot de passe et l'e-mail admin
- [x] 11. Tableau de bord admin : nouveaux graphiques (production par jour, cartons par heure, déchets par type, statut des journées, appel, affectations R/S/P, checklist FOR-PRD-023). Test `convex/dashboard.test.ts`

## Données de test en production
Ligne « 2 / Emb », articles « Sidi Ach HV » et « La Goulette HV », 4 opérants « Test » (T001 à T004), comptes `admin` et `chef1`. Les mots de passe ne sont pas dans le dépôt (public). **À désactiver ou remplacer avant l'usage réel.**

## Vérifié
- `npm test` : 14 tests des formules (convex/lib/metrics.test.ts) ; typage, lint et build OK
- Parcours complet sur téléphone simulé (playwright-cli) : admin → chef → admin → export Excel. Les indicateurs exportés correspondent au calcul à la main.
- Droits : un chef ne peut pas créer d'opérant ni de compte, ne voit pas le tableau de bord et ne modifie pas une journée validée ; l'inscription libre et l'accès anonyme sont refusés.
- E-mail : envoi du lien de confirmation par Resend vérifié (statut « delivered ») sur le dev.
- Production : connexion `admin` et `chef1` testée sur le site Vercel.

## À faire ensuite
- Admin : ajouter son e-mail (Réglages → E-mail de connexion, adresse du compte Resend) et tester « Mot de passe oublié » de bout en bout.
- Avant l'usage réel : changer le mot de passe admin, désactiver `chef1` et les opérants « Test », créer les vrais chefs et importer la vraie liste des opérants.
- Resend : vérifier un domaine (ex. celui de BK Food) pour envoyer à n'importe quelle adresse, puis `npx convex env set --prod AUTH_EMAIL_FROM "Gestion Thon <no-reply@domaine>"`.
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
- Le temps de l'article (somme des durées des chariots) correspond-il à ce que vous calculez sur papier ?
- Les e-mails de Resend sont en anglais (« Validate your email address ») : la bibliothèque ne permet pas encore de les traduire.
