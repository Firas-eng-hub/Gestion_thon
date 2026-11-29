# Gestion de stock

Application mobile (PWA) de l'atelier emballage BK Food. Elle remplace les fiches papier FOR-PRD-012, 013, 023 et 024 et l'appel du jour. L'admin dispose d'un tableau de bord et d'un export Excel.

Voir `CLAUDE.md` (architecture et règles), `glossary.md` (vocabulaire et formules) et `progress.md` (avancement).

## Démarrer en local

```bash
npm install
CONVEX_AGENT_MODE=anonymous npx convex dev   # backend local, sans compte (ou: npx convex dev)
npx convex run users:seedAdmin '{"matricule":"admin","fullName":"Administrateur","password":"ChangezMoi123"}'
npm run dev                                   # http://localhost:5173
```

## Vérifier

```bash
npm test        # formules
npm run lint
npm run build
```

## Déployer sur Vercel

Le build Vercel (`vercel.json`) lance `npx convex deploy --cmd 'npm run build'` : il déploie les fonctions Convex en **production**, puis construit le front avec la bonne `VITE_CONVEX_URL`.

1. Importer le dépôt GitHub dans Vercel (le framework Vite est détecté).
2. Dans le tableau de bord Convex, projet *gestion-thon* → **Production** → Settings → **Generate Production Deploy Key**.
3. Dans Vercel → Settings → Environment Variables : `CONVEX_DEPLOY_KEY` = cette clé (environnement *Production*).
4. Déployer, puis créer le premier admin de production (une seule fois) :

```bash
npx convex run --prod users:seedAdmin '{"matricule":"admin","fullName":"Administrateur","password":"..."}'
```

La base de production est séparée de celle de développement : elle démarre vide.

### E-mails (Resend)

L'admin se connecte avec son e-mail (ou son matricule). Les chefs se connectent avec leur matricule. « Mot de passe oublié » envoie un lien par Resend. La clé Resend se configure **dans Convex, pas dans Vercel ni dans un fichier** :

```bash
npx convex env set RESEND_API_KEY re_...                          # dev
npx convex env set --prod RESEND_API_KEY re_...                   # production
npx convex env set --prod SITE_URL https://gestionthon.vercel.app # adresse des liens envoyés
# optionnel, avec un domaine vérifié chez Resend :
npx convex env set --prod AUTH_EMAIL_FROM "Gestion de stock <no-reply@votre-domaine>"
```

Sans domaine vérifié, l'expéditeur est `onboarding@resend.dev` et Resend n'envoie qu'à l'adresse du compte Resend. L'admin ajoute son e-mail dans Réglages → E-mail de connexion, puis clique le lien reçu sur le même appareil.
