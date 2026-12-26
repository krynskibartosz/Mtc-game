# BIODEX — Ressources et direction visuelle

## 1. Distinguer ressources et références

Les fichiers `assets/*.jpg` proviennent du projet BIODEX existant. Le manifeste de l’ancienne copie les décrit comme des créations originales générées dans AI Studio. Ce sont des images opaques : elles ne constituent pas une collection de sprites transparents. Les réutiliser si elles correspondent à la direction actuelle ; ne pas écraser automatiquement une version plus récente du même asset.

| Fichier dans `assets/` | Dimensions | Usage pertinent | Point de vigilance |
|---|---:|---|---|
| `garden_terrain_base_1798303134746.jpg` | 1376 × 768 | Terrain peint du jardin, végétation, lumière, continuité du monde | Les objets aménageables et visiteurs restent des éléments indépendants. |
| `match3_backdrop_1798303138687.jpg` | 1376 × 768 | Ambiance illustrée autour du plateau | Composer pour chaque orientation ; conserver une surface de décision calme. |
| `portrait_lina_1798303137286.jpg` | 1024 × 1024 | Portrait et référence de traitement de Lina | Le JPG est opaque ; ne pas le présenter comme un personnage détouré animé. |
| `portrait_noe_1798303134045.jpg` | 1024 × 1024 | Portrait et référence de traitement de Noé | Même distinction entre portrait et personnage du monde. |
| `title_key_art_1798303137505.jpg` | 1376 × 768 | Ambiance d’accueil, lumière et végétation | Ressource de cohérence ; ne pas consacrer cette itération à refaire tout l’accueil. |
| `world_map_art_1798303137884.jpg` | 1376 × 768 | Cohérence du monde et des territoires | Référence secondaire pour cette refonte du jeu. |

`references/Biodex_reference_trois_ecrans.jpg` est une maquette de 1536 × 1024 : jouer, choisir une cible, célébrer. Elle exprime une intention de lisibilité, de matières et de hiérarchie. Les boutons, textes, compteurs et pièces dessinés dedans ne sont pas des composants réutilisables. Les recréer dans l’interface et le moteur, avec les vraies données. Les stocks, coûts et récompenses du jeu priment sur l’image.

Les anciennes captures de la galerie « Artifacts », les captures de compte et les captures App Store ont volontairement été omises. Elles ne décrivent pas toutes la version actuelle et ne doivent pas devenir des éléments graphiques du produit.

## 2. Charte à établir dans le projet

La direction est un jardin peint chaleureux et vivant, associé à un plateau lisible immédiatement. Choisir et documenter une lumière principale cohérente, des ombres de contact douces, une palette commune, une manière de rendre le bois, la pierre et les feuillages, ainsi qu’un traitement homogène des contours.

Deux niveaux de détail sont nécessaires :

- **Pendant l’action :** pièces à silhouettes franches, volumes simples, contraste local stable et faible bruit visuel. La couleur complète la forme. Le fond et les animations périphériques gardent une intensité inférieure aux pièces et aux informations de jeu.
- **Pendant l’observation :** espèces et habitats plus riches, détails biologiques reconnaissables, textures et lumière compatibles avec les portraits et le jardin. La fiche du Biodex peut montrer davantage de détail que le sprite présent dans le monde.

La maquette et les JPG guident cette direction. Évaluer le rendu à la taille réelle, pas seulement sur une grande planche d’illustration. Ne pas déduire qu’une palette validée sur une image convient à tous les états interactifs.

## 3. Éléments à vérifier et produire

Consulter les versions actuelles de `src/assets/speciesArt.tsx`, `src/game/textureGenerator.ts` et `src/assets/uiIcons.tsx`, ou leurs successeurs. La copie historique utilisait du SVG et du Canvas pour les espèces, pièces, bonus, obstacles et objets. Ces anciennes sources ne sont pas fournies comme remplacement.

Prioriser les éléments visibles dans la première boucle choisie :

1. Terrain et aménagement concerné, avec état avant, état après et variantes existantes.
2. Une espèce rencontrée, son apparence dans le jardin et sa fiche Biodex.
3. Pièces, états de sélection, bonus et obstacles du niveau utilisé.
4. Portrait et personnage qui accompagnent l’action.

Étendre ensuite le traitement aux douze espèces et aux contenus déjà disponibles. Ne pas créer de nouvelles espèces ni de nouveaux déblocages pour simplifier la démonstration. Les douze espèces actuelles sont : Pâquerette, Trèfle des prés, Coccinelle à sept points, Rougegorge familier, Ortie commune, Paon-du-jour, Hérisson d’Europe, Osmie rousse, Mésange charbonnière, Noisetier commun, Bourdon terrestre et Abeille mellifère. Vérifier leurs identifiants dans le projet avant toute modification.

Le Paon-du-jour conserve deux représentations : chenilles sur orties et adulte. Ces deux stades correspondent à une seule espèce du Biodex. Utiliser les informations naturalistes déjà sourcées et vérifier toute nouvelle affirmation biologique.

## 4. Contrat des assets de production

Chaque ressource créée doit avoir un usage clair. Documenter son identifiant, son fichier, ses dimensions, son point d’ancrage, son échelle dans la scène et son état. Garder les objets, ombres, visiteurs et fonds séparés lorsque leur état doit varier. Réutiliser les identifiants fonctionnels existants.

- Fonds : formats adaptés au paysage et au portrait, avec zones de recadrage identifiées.
- Objets : transparence réelle quand nécessaire, marges prévues pour les ombres, ancrage au sol stable entre variantes.
- Espèces : version du monde lisible à petite taille et illustration de fiche compatibles ; détails distinctifs préservés.
- Pièces : silhouette identifiable dans leur taille de jeu ; état sélectionné, aperçu de cible et effet ne dépendent pas uniquement d’une teinte.
- UI : texte rendu en DOM ou par le moteur, jamais intégré dans une illustration ; compteurs reliés à l’état présenté.
- Optimisation : dimensionner les fichiers selon leur usage et mesurer le chargement. Les JPG fournis sont des sources, pas une obligation de conserver leur poids dans la production.

Ne pas qualifier d’asset jouable un panneau entier où le plateau, les compteurs et les boutons sont dessinés ensemble. Vérifier les contours alpha, l’absence de bordure opaque involontaire, les ancrages, le tri en profondeur et les zones réellement cliquables.

## 5. Prompts visuels à adapter dans AI Studio

Ces consignes servent à produire des ressources lorsqu’un outil d’image est effectivement disponible. Elles ne constituent pas des images déjà générées. Joindre les JPG et la maquette comme références quand l’outil le permet. Si le générateur est indisponible, poursuivre l’intégration des ressources existantes et annoncer précisément les créations restant à fournir.

### A — Décor du match-3

« À partir du décor et de la palette BIODEX fournis, créer un décor de jardin peint pour encadrer un plateau mobile. Garder des masses végétales lisibles aux marges, une lumière douce cohérente avec les portraits et une zone centrale calme. Prévoir un recadrage portrait et paysage sans couper les motifs principaux. Aucun texte, chiffre, bouton, plateau ou HUD intégré dans l’image. Ce fichier sert seulement au décor ; les éléments interactifs seront rendus séparément. »

### B — Objet aménageable et variantes

« Créer l’objet BIODEX [objet existant choisi] dans la perspective et la lumière du jardin de référence, sur transparence réelle. Respecter la silhouette et l’échelle de l’objet actuel. Livrer séparément son état avant et son état après, puis uniquement les variantes déjà prévues dans le jeu. Conserver exactement le même ancrage au sol et une emprise compatible entre les fichiers. Ombre douce cohérente. Aucun texte, bouton, marqueur d’action, décor complet ni espèce intégrée à l’objet. »

### C — Espèce pour le Biodex et le jardin

« Illustrer [nom commun et nom scientifique présents dans les données BIODEX] avec le rendu peint des références. Préserver les caractères d’identification vérifiés dans la fiche source. Produire une illustration de carnet plus détaillée et une version simplifiée pour le monde, avec une silhouette immédiatement reconnaissable à petite taille. Même palette et même direction de lumière. Aucune étiquette, aucun texte, aucune interface intégrée. Fond transparent si l’illustration doit être superposée au jardin. Vérifier séparément les chenilles et l’adulte si l’espèce possède plusieurs stades dans le jeu. »

### D — Pièce de plateau ou obstacle

« À partir des formes déjà jouables dans BIODEX, améliorer [pièce ou obstacle existant] sans changer son sens ni sa silhouette fonctionnelle. Rendu peint avec volume simple, ombre de contact discrète, contour net à la taille réelle du plateau. Les états à une et deux couches doivent être reconnaissables par leur construction, au-delà de leur couleur. Fond transparent, aucun texte ni cellule de plateau intégrée. L’effet de sélection et les particules seront rendus séparément par le moteur. »

## 6. Éléments à ne pas introduire dans cette intervention

Préserver l’identité BIODEX, ses personnages et son contenu. Les références à Gardenscapes servent à expliquer une sensation de jeu et une famille de mécaniques ; utiliser les illustrations et composants originaux de BIODEX. Cette intervention visuelle ne demande pas de musique supplémentaire, de nouveau système économique, d’écran d’achat, de nouvelle infrastructure ou de publication.
