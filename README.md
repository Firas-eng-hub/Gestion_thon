# Gestion Thon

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
