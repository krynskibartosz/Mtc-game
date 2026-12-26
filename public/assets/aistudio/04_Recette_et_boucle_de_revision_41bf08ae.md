# BIODEX — Recette UX/UI V2

## Méthode de contrôle

Enregistrer le niveau, la révision, le viewport et l’état initial utilisés. Comparer les mêmes situations avant et après. Les captures doivent venir de l’application réellement exécutée. Une maquette générée ne prouve pas l’intégration.

Réutiliser les tests existants. Ajouter des tests ciblés seulement pour un risque introduit par les modifications. Ne pas inventer de score de jury, de test utilisateur, de performance mobile ou de compatibilité lecteur d’écran.

## Huit critères d’acceptation

### 1. Composition stable du plateau

Contrôler au minimum 320 × 568, 390 × 844, 844 × 390 et 1440 × 900. Objectifs, coups, plateau et outils restent visibles, sans recouvrement ni débordement horizontal. Les grandes zones vides ne dispersent plus le parcours visuel. Armer une pelle ou afficher une instruction contextuelle ne déplace pas le plateau.

Preuve : captures avant/après du même niveau et état aux quatre dimensions, plus état Pelle armée.

### 2. Lecture et retour d’action

Les objectifs restants et les coups sont prioritaires. La jauge Floraison garde une fonction visuelle distincte. Les pièces, obstacles et bonus restent identifiables par leur forme. La sélection, la cible d’outil et le résultat sont compréhensibles. L’aperçu d’un bonus correspond aux cases effectivement touchées et ne modifie pas le générateur aléatoire.

Preuve : comparaison sélection → aperçu → effet ; contrôle à taille réelle et en niveaux de gris. La désaturation est un contrôle complémentaire, pas une preuve complète d’accessibilité des couleurs.

### 3. Cohérence artistique dans l’application

Jardin, plateau, Lina, Noé et fiche Biodex partagent des matières et une lumière compatibles. Le fond reste périphérique et les pièces dominent la zone de décision. Les illustrations détaillées et les petites silhouettes forment deux niveaux d’une même direction.

Preuve : planche de cinq captures réelles à une échelle lisible. Signaler les éléments encore provisoires.

### 4. Continuité de l’intention du joueur

Le travail choisi avant le niveau reste la proposition pertinente après la victoire, s’il est toujours disponible. La récompense affichée correspond à l’économie existante. Si les étoiles sont insuffisantes, si la tâche est terminée ou si les vingt niveaux sont achevés, la prochaine action reste exacte et ne promet jamais un niveau 21.

Preuve : parcours tâche → niveau → victoire → proposition contextualisée et vérification des trois situations limites.

### 5. Dépense volontaire et unique

Annuler un aménagement conserve étoiles, tâche et variante. Confirmer retire le coût exact une seule fois. L’action est impossible si les fonds sont insuffisants. Un double clic ou un rechargement ne provoque aucune dépense supplémentaire.

Preuve : valeurs avant/après et test ciblé de l’action répétée, en utilisant les transactions existantes.

### 6. Transformation visible et persistante

La caméra et la transformation montrent clairement l’emplacement concerné. L’objet final reste présent après rechargement et son interaction correspond à sa position. Le mouvement réduit conserve toutes les informations nécessaires et n’impose aucune animation prolongée.

Preuve : avant → transformation → après, rechargement et mode mouvement réduit.

### 7. Rencontre facultative, observation explicite

Fermer ou ignorer une rencontre ne bloque pas la progression et conserve l’observation disponible. Une observation volontaire inscrit l’espèce une seule fois. Les chenilles et l’adulte du Paon-du-jour enrichissent la même espèce. Une visite ultérieure rouvre la fiche sans augmenter le compteur.

Preuve : fermer → revenir → observer → consulter, avec compteur et persistance.

### 8. Parcours préservés

Vérifier les zones touchées par les modifications : reprise d’une sauvegarde v1 et d’une tentative, Pause et son focus, clavier, contrôles tactiles simulés, annulation d’outil sans consommation, rucher A04/A05 et reprise d’une récolte interrompue avec un seul pot créé. Les modales restent correctement isolées des interactions du plateau.

Preuve : résultats des tests ciblés et bilan distinguant tests automatisés, contrôle navigateur, téléphone physique, lecteur d’écran et participants humains. Marquer « non réalisé » pour les catégories non testées.

## Évaluation humaine à préparer

Préparer une courte session avec de vraies personnes, sans annoncer qu’elle a été faite. Observer si la personne comprend l’objectif, trouve le premier geste, interprète le résultat, comprend le coût d’un travail et sait qu’elle peut ignorer une rencontre. Après la séquence, demander ce qui lui a paru agréable ou gênant et si elle souhaiterait continuer. Le temps passé seul n’est pas une mesure de satisfaction.

Un essai physique sur téléphone doit porter sur lisibilité, toucher, prise en main, fluidité et interruptions de session. Une moyenne de FPS sur ordinateur ne prouve pas la latence du geste ni les performances du téléphone.

## Consigne de révision après le premier résultat

Copier cette instruction seulement après que la première version soit effectivement implémentée :

> Reprends la version que tu viens d’implémenter. Relis les huit critères de recette et inspecte l’application réelle aux dimensions prévues. Pour chaque critère, indique « vérifié », « partiellement vérifié » ou « non vérifié » avec une preuve précise. Corrige immédiatement les écarts observés qui entrent dans le périmètre : composition, cohérence des assets, continuité du parcours, coût explicite, persistance, accessibilité et absence de régression. Préserve l’économie, les sauvegardes et les règles. Termine la séquence représentative avant de multiplier les effets. Refais uniquement les contrôles nécessaires sur les parties modifiées. Fournis les captures finales de l’application et les limites restantes ; ne publie pas.

## Format de livraison attendu d’AI Studio

1. Version de départ réellement utilisée et référence de la version modifiée.
2. Changements visibles et leur intérêt pour le joueur.
3. Assets créés ou réutilisés, avec leurs rôles et les éléments encore provisoires.
4. Captures comparables prises dans l’application.
5. Huit critères de recette avec preuves et limites.
6. Résultats des commandes réellement exécutées et risques restant à vérifier sur appareil ou avec des joueurs.
