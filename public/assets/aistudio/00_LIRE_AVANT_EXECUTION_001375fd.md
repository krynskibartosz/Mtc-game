# BIODEX — Dossier d’exécution UX/UI V2

Préparé le 26 décembre 2026 pour le projet BIODEX existant dans Google AI Studio.

## Projet cible

- Éditeur : https://aistudio.google.com/apps/19800c4b-6fde-4c82-bd8e-50ccc4b9dba6?showPreview=true&showAssistant=true
- Jeu publié : https://untitled-9173mtc.ai.studio/
- Dépôt lié : `krynskibartosz/Mtc-game`.

L’utilisateur autorise l’implémentation dans l’aperçu du projet existant. Il souhaite une expérience simple, chaleureuse et agréable à jouer, avec une ambition de qualité visuelle et d’interaction élevée. Il conserve la publication en production.

## Ordre de lecture et autorité

1. Lire `01_Prompt_execution_V2.txt` : c’est la demande d’exécution principale.
2. Consulter `02_Etudes_et_revue.md` pour les observations, la recherche et les limites des preuves.
3. Utiliser `03_Assets_et_direction_visuelle.md` pour comprendre le rôle de chaque image et produire les éléments manquants.
4. Appliquer `04_Recette_et_boucle_de_revision.md` pour vérifier la version obtenue et la corriger.

Le code actuellement ouvert dans AI Studio et ses données font foi pour les règles et l’économie. Les documents ne sont pas un motif pour réinstaller une ancienne version. Les chiffres dessinés dans une maquette ne remplacent jamais les valeurs du jeu. Si une consigne contredit une règle existante que l’utilisateur a demandé de conserver, préserver la règle et expliquer le choix.

## État du projet et portée des éléments fournis

Le projet a déjà reçu une refonte fonctionnelle puis une refonte du match-3. Le compte rendu transmis par son auteur annonce notamment 34 tests réussis, build et typage réussis, huit dimensions d’écran vérifiées, causalité des animations, clavier, focus des modales et reprise des sauvegardes. Ces éléments sont des résultats rapportés ; ils ne prouvent pas la qualité du plaisir de jeu ni un contrôle physique sur téléphone.

Un contrôle navigateur limité du déploiement a observé un plateau crème/sauge lisible, un fond vert abstrait sur ordinateur et de grands intervalles entre le HUD, le plateau et les outils. Un échange légal et le maintien du focus dans Pause ont été vérifiés. La revue donne les détails. Le bundle observé était `index-ddKtJGtK.js` ; vérifier la version présente au début de l’intervention, car elle peut avoir évolué.

Les six JPG sont des ressources existantes récupérées dans une copie plus ancienne du dépôt, révision `6ff052e9f2dd3fb84692bad873be407068d710a5`. Ils sont fournis comme images, sans le code de cette copie. L’éditeur avait signalé des changements disponibles à pousser vers GitHub. Conserver les changements actuels d’AI Studio ; ne pas synchroniser en écrasant le projet avec cet ancien dépôt.

## Ce que contient le dossier

- Un brief exécutable pour trois priorités : composition du plateau, cohérence artistique, boucle « Le jardin répond ».
- Une revue avec douze sources primaires, leur portée et un protocole de test.
- Six images JPG existantes : deux décors, deux portraits, une illustration d’accueil et une carte.
- Une maquette à trois écrans : référence de hiérarchie et de rendu, avec du texte intégré à l’image.
- Une direction d’assets et huit critères de recette, suivis d’une consigne de correction.
- Un inventaire des fichiers et dimensions dans `manifest.json`.

## Résultat attendu

Modifier réellement le projet existant et rendre le résultat utilisable dans l’aperçu. Commencer par une boucle représentative, puis étendre sa cohérence aux contenus existants. Fournir des captures prises dans l’application et un bilan des vérifications effectuées. Une nouvelle maquette ou une liste de recommandations seule ne constitue pas le résultat demandé.

Ce dossier ne contient aucune nouvelle implémentation du jeu. Son existence ne signifie pas qu’un message a déjà été envoyé à AI Studio ni qu’une modification y a déjà été appliquée.

## Si les pièces jointes ne sont pas accessibles

Vérifier concrètement quels fichiers sont lisibles avant d’annoncer les avoir analysés. Si l’environnement ne lit pas une archive ZIP, utiliser ses fichiers extraits. Les JPG existent peut-être déjà dans le projet : rechercher d’abord leur nom exact. Si une image fournie reste inaccessible, poursuivre les travaux qui disposent de leurs entrées et préciser la ressource manquante. Ne pas remplacer un fond ou une illustration validée par une approximation sans indiquer ce changement.
