# Design — Gestion de stock : direction « Atelier »

Référence visuelle de toute l'application. Les valeurs vivent dans `src/index.css` (`@theme`) ; ce document explique quand s'en servir.

## Intention
Un registre d'atelier soigné. Calme, lisible toute une journée sur un téléphone, rien qui crie. Le papier des fiches (fond pierre chaud), l'encre du tampon (bleu marine), un fil kraft rappelant les cartons.

## Couleurs
| Jeton | Valeur | Usage |
|---|---|---|
| `page` | `#f3f1ec` | fond de l'app (pierre) |
| `card` | `#fbfaf7` | cartes, champs, en-tête, barre d'onglets |
| `raised` | `#ece9e2` | survol, choix segmenté, zones en retrait |
| `fg` | `#1a1f2b` | texte principal |
| `fg2` | `#4a4f5c` | libellés, texte secondaire |
| `fg3` | `#656873` | aides, métadonnées (contraste AA sur `page` et `card`) |
| `line` / `line-strong` | `fg` à 8 % / 15 % | filets, bordures de champs |
| `accent` | `#00233a` (marine du logo BK Food) | action principale, sélection, onglet actif, tampon |
| `accent-hover` / `accent-soft` | `#001827` / `#e3eaef` | survol / fond de badge accent |
| `gold` | `#c99240` (or du logo) | filet de marque sous les titres |
| `ok` · `warn` · `bad` | `#2e7d4f` · `#a65f17` · `#b3362f` | statuts, un peu désaturés pour le fond chaud |
| `kraft` | `#b8945f` | couleur carton (illustration du datage) |

Un seul accent. Pas de dégradé, pas de lueur, pas de couleur de fond vive.

## Typographie
- **Titres** (titre de page, écrans de connexion, titre de feuille modale, date de la journée) : IBM Plex Serif 500 (`font-serif`).
- **Corps** : IBM Plex Sans, poids 400 à 600.
- **Chiffres et codes** (quantités, matricules, codes FOR-PRD) : IBM Plex Mono (`font-mono`). Les chiffres ne passent jamais en serif.
- Pas de libellés en majuscules, pas d'emoji.

## Formes
- Rayon 10 px : champs, boutons. 14 px : cartes, listes. 20 px : feuilles modales.
- Bordures fines (`line`) plutôt qu'ombres. Ombre seulement sur l'option choisie d'un `Segmented`.

## Le filet or
Un filet `gold` de 1 px × 32 px, sous « Gestion de stock » sur l'écran de connexion, sous chaque titre de page (`PageTitle`).

## Logo BK Food
- Fichiers d'origine (bkfood.com.tn) : `src/assets/bkfood/mark.svg` (poisson dans son disque) ; tracés complets dans `components/brand/logoPaths.ts`.
- **Écran de connexion uniquement** : `AnimatedLogo`, logo SVG interactif (dessin à l'apparition, le poisson nage sur place, coup de queue au survol ou au toucher ; fixe si les animations sont réduites).
- **Partout ailleurs** : logo fixe, `BrandMark` (en-tête de l'app), aucune animation.
- Icône de l'app : `public/favicon.svg` (disque sur carré marine), puis `npm run generate-pwa-assets`.

## Barre d'onglets
`BottomNav` (`features/layout/BottomNav.tsx`) : barre flottante `card` aux coins de 20 px, posée à 12 px des bords. L'onglet actif monte dans un rond marine (52 px, icône `card`) et la barre se creuse dessous ; le rond et le creux glissent d'un onglet à l'autre (300 ms, coupé si les animations sont réduites). Seule exception à la règle « bordures plutôt qu'ombres » : un contour d'1 px et une ombre douce en `drop-shadow`, qui suit le creux.

## Le tampon
`Stamp`, en marine, uniquement pour les visas et les journées validées.

## Composants
- Zones tactiles d'au moins 40 px (48 px pour boutons et champs), une colonne sur mobile.
- Mots de passe : `PasswordInput` (bouton œil pour afficher ou masquer).
- Feuilles modales : `Sheet` (portail). Confirmations et messages : `useConfirm`, `useToast` (jamais `window.confirm` / `alert`).
- Icônes lucide 16 à 20 px, trait 1.5.

## Journée du chef
- **Frise d'avancement** (`DayProgress`) : Appel → Articles → Datage → Visa, ronds de 30 px (coche `ok`, point `warn`, numéro `fg3`), étape ouverte cerclée de marine. Sur l'accueil de la journée sous le titre ; dans une fiche, collée en haut avec « Accueil » (remplace les sous-onglets).
- **Stepper** (`components/Stepper.tsx`) : − / + de 48 px autour d'un nombre en IBM Plex Mono, pour les petites quantités (déchets). Les grandes quantités restent au clavier numérique.
- **Vérifier et signer** (`recap/SignSheet`) : feuille avec chiffres clés, contrôles (icône `ok` / `warn` / `bad`), puis l'action. Signature bloquée = bouton « Aller à l'appel », jamais un bouton grisé sans issue.

## Chargement et retour
- **Squelettes** (`components/Skeleton.tsx`) : la forme de l'écran en `raised`, fixe (rien ne pulse), à la place du texte « Chargement ».
- **Vibration** (`lib/haptics.ts`) : 12 ms quand une action est enregistrée, double impulsion pour une signature ou une validation, motif plus long en cas d'erreur. Android seulement (iPhone ne vibre pas depuis le web).

## Écran de connexion
Fond `auth-bg` (`features/auth/auth.css`) : couvercles de boîtes de thon au trait, `fg` à 6 %, en quinconce, sans animation ; seuls les écrans hors connexion l'ont. En-tête compact (logo 200 px, « Gestion de stock » + filet or + « Atelier emballage » sur une ligne) pour que le formulaire tienne au-dessus du clavier. Choix du profil « Chef de ligne / Administrateur » (`Segmented`) : chef = matricule au clavier numérique (bouton « abc » pour les lettres), admin = e-mail ou matricule et « Mot de passe oublié ». Profil et matricule du chef retenus sur le téléphone (jamais le mot de passe), « Ce n'est pas vous ? » pour changer. Avertissement « Majuscules activées », message hors connexion, roue dans le bouton pendant la connexion.

## Installer l'application
Ligne sous la connexion, téléphones seulement (`InstallApp`) : petit téléphone en SVG où l'icône BK Food descend se poser sur l'écran d'accueil (à l'apparition, au survol, au toucher), coche or une fois installée. Bouton secondaire (l'action principale de l'écran reste « Se connecter »). Cachée quand l'app est ouverte depuis l'écran d'accueil.

## Mouvement
Entrées courtes (`rise`, `fade`, `sheet`, 200 à 400 ms, ease-out), désactivées par `prefers-reduced-motion`. Rien qui clignote ou pulse.
