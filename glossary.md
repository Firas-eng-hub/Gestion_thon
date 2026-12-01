# Glossaire

## Formulaires
| Code | Nom | Contenu |
|---|---|---|
| FOR-PRD-012 | Suivi mise en carton – atelier emballage | Une ligne par chariot : quantités, heures, lot, palette, déchets. Synthèse par article. |
| FOR-PRD-013 | Fiche de contrôle impression et datage | Le marquage imprimé sur la boîte et sur le carton, par article et par heure T. |
| FOR-PRD-023 | Checklist nouvel article en atelier d'emballage | Les 7 points à vérifier à chaque changement d'article (cycle de 5 minutes). |
| FOR-PRD-024 | Fiche suivi effectif mise en carton | L'affectation des opérants (R / S / P) par article. |

## Rôles et personnes
- **Admin** : correspond au responsable emballage et au directeur de production. Gère les comptes et valide les journées.
- **Chef de ligne / chef d'équipe** : remplit les fiches de sa ligne et fait l'appel.
- **Opérant** : personne qui travaille sur la ligne, identifiée par son matricule (MAT). N'a pas de compte.
- **Appel** : le relevé quotidien des présences. Le chef le signe. Codes : **P** présent, **A** absent, **C** congé, **R** repos, **AUTO** autorisation (sortie de quelques heures, l'opérant reste affectable), **RC** récupération. Seuls P et AUTO peuvent être affectés à un poste.
- **Terminer l'appel** : bouton du chef une fois tout le monde pointé. Ensuite la liste devient compacte : on touche le nom d'un opérant (ou on le cherche), une fenêtre s'ouvre, on change le code et on confirme. L'admin corrige de la même façon, à tout moment.
- **Jour de congé** : le jour de repos hebdomadaire de l'opérant (fiche opérant). Ce jour-là, « Reste présent » le pointe C.
- **Planning** : les codes que l'admin saisit à l'avance dans le calendrier de l'opérant (congé prévu…). L'appel les propose et « Reste présent » les applique.
- **Site** : site 1 ou 2 de l'opérant.
- **Sans ligne** : opérant pas encore rattaché à une ligne. Il apparaît dans l'appel de toutes les lignes ; dès qu'un chef le pointe, il disparaît de l'appel des autres lignes ce jour-là.
- **Matricule de l'opérant** : un nombre, c'est aussi son code.
- **Rapport de présence** : e-mail envoyé aux admins chaque lundi (semaine précédente) et le 1er du mois (mois précédent), avec graphiques et un Excel joint (Synthèse, Calendrier en couleurs, Par jour). Généré à l'envoi, jamais stocké.
- **Visa** : la validation d'une fiche. Dans l'app, c'est le bouton « Valider », qui enregistre qui a validé et quand.

## Dans l'application
- **Journée** : les fiches d'une ligne pour une date (appel, articles, chariots, datage). Une seule journée par ligne et par date.
- **Statut d'une journée** :
  - **Brouillon** (`draft`) : le chef remplit et peut modifier.
  - **Transmise** (`submitted`) : le chef a signé. L'admin valide ou renvoie en brouillon avec un commentaire ; tant qu'elle n'est pas validée, le chef peut aussi la **reprendre** (retour en brouillon) pour la corriger, puis la signer à nouveau.
  - **Validée** (`validated`) : l'admin a mis son visa ; la journée est verrouillée pour le chef. Affichée avec un tampon.
- **Correction après validation** : l'admin peut encore modifier une journée validée. L'app note qui et quand (« Corrigée après validation par … »), la journée reste validée et redevient « à exporter ».
- **Matricule** : identifiant de connexion du chef de ligne (et identifiant des opérants).
- **E-mail de connexion** : identifiant de l'admin, ajouté dans Réglages et confirmé par un lien. Sert aussi à « Mot de passe oublié ».
- **Désactiver** : un compte ou un opérant désactivé ne peut plus servir mais n'est jamais supprimé (l'historique reste lisible).
- **Export** : le fichier Excel d'une période (une feuille par fiche + indicateurs). Une journée exportée est marquée `exportedAt`.
- **Purge** : suppression automatique, chaque nuit, des journées de plus de 30 jours **déjà exportées**. L'admin est prévenu 5 jours avant.

## Technique
- **Convex** : le backend (base de données, fonctions, cron, connexion). Deux déploiements : **dev** (`grateful-platypus-172`, pour les tests en local) et **production** (`good-ferret-317`, utilisée par le site).
- **Vercel** : héberge le site (https://gestionthon.vercel.app). Chaque push sur `main` redéploie Convex production puis le site.
- **Resend** : service d'envoi des e-mails (liens de confirmation et de mot de passe oublié). Sa clé est une variable du déploiement Convex.
- **PWA** : l'app s'installe sur le téléphone (« Ajouter à l'écran d'accueil ») mais demande une connexion réseau.

## Termes de production
- **Article** : le produit conditionné (ex. Sidi Ach HV, La Goulette HV).
- **Lot** : le numéro de lot de production.
- **Chariot** : le chariot de boîtes amené à la mise en carton (n° chariot). Un nouveau chariot reprend le numéro suivant, l'heure de fin, la date, le lot et la palette du précédent ; « Enregistrer et chariot suivant » enchaîne la saisie.
- **Frise d'avancement** : en haut de la journée, les étapes Appel → Articles → Datage → Visa (coche = fait, point orange = à compléter) ; chaque étape ouvre sa fiche.
- **Vérifier et signer** : récapitulatif présenté au chef avant le visa (chiffres clés, contrôles). Un appel incomplet bloque la signature ; les autres points (article sans heure de fin, sans chariot, sans datage, checklist incomplète) la laissent passer.
- **À faire** : bloc en tête du tableau de bord de l'admin (journées à valider, à exporter, renvoyées, lignes pas encore ouvertes, purge proche).
- **Qté visuel** : la quantité de boîtes du chariot contrôlée visuellement.
- **Palette** : le numéro de la palette de cartons.
- **Agrément sanitaire** : le numéro d'agrément imprimé sur l'emballage.
- **Date prod / EXP** : la date de production et la date d'expiration imprimées.
- **Ligne / site** : la ligne de production (ex. « Emb ») et le site (ex. 2).

## Postes (FOR-PRD-024)
- **R** : remplissage
- **S** : scotcheuse
- **P** : palettisation
- **T** : l'heure de démarrage de l'article

## Déchets
- **CF** : déchet cartons fournisseurs
- **MC** : déchet mise en carton
- **DS** : déchet défaut de sertissage (boîte)
- **BE** : déchet boîte emballage
- **BQ** : déchet boîte pour qualité
- **DC** : total des déchets cartons (CF + MC)
- **DB** : total des déchets boîtes (DS + BE + BQ)
- **Déchet conservé** : la colonne de la même fiche pour les déchets gardés

## Conservation des données
- **Purge** : chaque nuit, suppression du détail des journées de plus de 30 jours déjà exportées.
- **Résumé de journée** : les chiffres d'une journée purgée (cartons, déchets, temps, appel, absences, tâches, checklist), gardés pour le tableau de bord.
- **Export de secours** : l'Excel envoyé par e-mail aux admins pour une journée de 30 jours jamais exportée, juste avant sa purge.

## Formules
- **% déchet CF** = qté CF / (qté CF + total cartons emballés) × 100
- **% déchet MC** = qté MC / (qté MC + total cartons emballés) × 100
- **% déchet total carton** (par article) = % CF + % MC
- **% déchet DS** = qté DS / (qté DS + total boîtes emballées) × 100
- **% déchet BQ** = qté BQ / (qté BQ + total boîtes emballées) × 100
- **% déchet BE** = qté BE / (qté BE + total boîtes emballées) × 100
- **% déchet total boîte** = % DS + % BQ + % BE
- **Temps de l'article** (min) = H. fin − H. début, avec 1 h = 60 min. Dans l'app : la somme des durées des lignes de l'article.
- **Cadence de ligne** = nbre total de cartons ÷ temps de l'article → cartons/min. Même calcul pour les boîtes → boîtes/min.
