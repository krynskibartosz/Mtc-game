# BIODEX — Revue de design et recherche UX

**État de la recherche : 26 décembre 2026.** Les objectifs pour 2027 sont des intentions de produit, sans promesse de prix ni critères futurs supposés acquis.

## Décision proposée

Concentrer la prochaine itération sur une boucle de cinq minutes : comprendre un aménagement souhaité, jouer un niveau, gagner sa récompense, décider d'utiliser ses étoiles, voir le jardin changer, puis observer une espèce si on le souhaite. La signature proposée est **« Le jardin répond »**.

L'interface du plateau a progressé. La prochaine différence doit venir de la continuité entre puzzle, monde et collection, d'une direction artistique cohérente et du confort constaté auprès de joueurs. Ajouter des effets ou des écrans ne constitue pas un objectif en soi.

## 1. Ce qui a été examiné

### Observations directes sur la version publiée

Adresse : https://untitled-9173mtc.ai.studio/

La session examinée chargeait le fichier `assets/index-ddKtJGtK.js`. Le contrôle effectué dans le navigateur a porté sur un écran d'ordinateur de 1363 × 936 pixels :

- « Reprendre mon jardin » a ouvert une tentative du niveau 2, « Rosée du matin ».
- Le plateau présentait un damier crème/sauge, un cadre chaud et des pièces aux silhouettes distinctes.
- Le fond de cet écran était vert, avec des formes abstraites peu contrastées. Il différait du jardin peint visible dans les captures fournies. La cause de cette différence n'a pas été établie.
- Les objectifs, le plateau et les outils étaient séparés par de grands espaces verticaux. Cela mérite un travail de composition ; cela ne prouve pas une difficulté chez les joueurs.
- Un échange légal a fait passer les coups restants de 17 à 16, puis l'objectif de gouttes restantes de 12 à 9 après résolution.
- Dans la fenêtre Pause, une séquence de dix appuis Tab a conservé le focus dans la fenêtre.

Ces observations ne constituent ni un test intégral des vingt niveaux, ni une validation tactile, ni un essai avec lecteur d'écran. Aucun changement de code n'a été appliqué pendant cette revue.

### Matériaux fournis par le porteur du projet

Le bilan de développement annonce 34 tests unitaires réussis, build et typage réussis, huit formats d'écran contrôlés, et une mesure courte de requestAnimationFrame sur Chromium headless. Ces résultats sont rapportés par le projet ; ils n'ont pas tous été réexécutés dans cette revue.

Les captures de téléphone montrent une galerie « Artifacts » contenant des images du jeu. Les marges de cette galerie ne sont pas celles de BIODEX. Le visuel à trois écrans « Le plaisir de chaque coup » est une référence de conception, pas une preuve de l'interface actuellement déployée.

Le dépôt consulté restait au commit `6ff052e9f2dd3fb84692bad873be407068d710a5`. L'éditeur AI Studio a ensuite été ouvert : il affiche la refonte décrite par le porteur du projet et signale des changements disponibles à pousser vers GitHub. Avant toute nouvelle modification, identifier la correspondance entre cette version, GitHub et le déploiement. Ne pas remplacer un travail plus récent par une ancienne copie sans comparaison.

## 2. Repères de qualité et distinctions

| Référence | Ce qu'elle apporte | Usage proposé pour BIODEX |
|---|---|---|
| Awwwards | Évaluation des sites : design 40 %, utilisabilité 30 %, créativité 20 %, contenu 10 %. [S1] | Examiner les quatre dimensions ensemble, sans prétendre attribuer une note officielle. |
| Apple Design Awards 2026 | Catégories distinctes, notamment Interaction, Inclusivity et Delight and Fun. [S2] | Étudier des expériences complètes et leur qualité d'interaction. |
| Google Android — User experience | Recommandations de cohérence visuelle, hiérarchie, adaptation aux appareils et interaction. [S3] | Utiliser les principes pertinents pour le jeu web ; conserver la technologie existante. |
| Google Developer Experts | Reconnaissance d'experts individuels, qui ne sont pas employés Google. [S4] | Une expertise à solliciter éventuellement, pas un prix décerné au jeu. |

Une cible « niveau de qualité récompensable » est utile. Une promesse « meilleure UX 2027 » n'est pas vérifiable aujourd'hui. La qualité doit pouvoir être démontrée par une session de jeu, des comparaisons avant/après et les réactions de joueurs.

## 3. Ce que les recherches permettent de retenir

Les études ci-dessous éclairent des décisions ; leurs résultats ne sont pas des gains de performance promis à BIODEX.

| Source primaire | Résultat et limite essentiels | Hypothèse de conception à tester |
|---|---|---|
| Google, Material 3 Expressive [S5] | L'équipe décrit 46 études et plus de 18 000 participants. C'est un compte rendu du concepteur du système, sur des interfaces variées. | Renforcer un petit nombre de repères expressifs : action principale, sélection, réussite. |
| Kao et al., CHI 2024 [S6] | Étude préenregistrée, 1 699 participants : l'amplification a diminué compétence perçue et sentiment de provoquer les effets. Pas d'effet direct significatif sur plaisir ou durée volontaire. Un jeu d'action étudié. | Chaque retour doit expliquer la conséquence de l'action et distinguer les réussites. |
| Kao, 2020 [S7] | 3 018 participants : les conditions moyenne/forte surpassaient l'extrême pour le plaisir ; effets de faible amplitude. Un seul RPG d'action. | Comparer deux intensités d'effets sans changer la difficulté du niveau. |
| Ryan, Rigby, Przybylski, 2006 [S8] | Quatre études relient notamment compétence et autonomie à l'expérience de jeu. Pas une recette causale pour dessiner un bouton. | Préserver le choix d'aménager, de continuer à jouer et d'observer plus tard. |
| Tuch et al., 2012 [S9] | Expérience à 80 personnes sur une boutique : embellir n'améliorait pas la facilité perçue ; des problèmes d'usage affectaient certains jugements esthétiques. Contexte différent d'un jeu. | Évaluer les visuels pendant des tâches réelles, pas seulement sur une planche d'images. |
| Parhi, Karlson, Bederson, 2006 [S10] | Étude du pouce à 20 personnes sur un ancien appareil tactile : taille physique et confort importent. Pas de conversion universelle en pixels CSS. | Vérifier les gestes sur un vrai téléphone, avec des prises en main différentes. |
| Rodden, Hutchinson, Fu, CHI 2010 [S11] | HEART relie objectifs, signaux et mesures centrées sur l'utilisateur ; il complète les études qualitatives. | Mesurer compréhension, contrôle et satisfaction en plus de la performance technique. |

## 4. Diagnostic visuel et produit

### Forces à conserver

Le jardin peint des captures donne une atmosphère accueillante et un monde qui paraît plus vaste que l'écran. Les pièces du puzzle possèdent des formes reconnaissables. La palette crème, bois et vert relie déjà une partie des panneaux. Les tâches portent des intentions concrètes, et le Biodex donne une mémoire aux rencontres.

Le choix d'associer habitats et espèces offre une possibilité de design plus personnelle qu'un simple changement de thème. Cette valeur se manifeste quand le joueur voit la relation dans le monde, puis retrouve son observation dans le carnet.

### Écarts à traiter en priorité

**Cohérence des illustrations.** Dans les captures, le Paon-du-jour de la fiche Biodex utilise des aplats et des contours beaucoup plus graphiques que le jardin peint. Il est normal qu'une pièce de puzzle soit simplifiée pour être lisible. Il est moins convaincant qu'une espèce observée semble provenir d'une autre direction artistique.

**Composition du plateau.** L'écran actuellement publié favorise la lecture mais présente un fond nettement plus abstrait que les références. Étudier une composition qui rassemble objectifs, grille et outils et conserve une présence discrète du jardin dans la périphérie. Ne pas agrandir arbitrairement la grille au point de dégrader la portée des gestes.

**Expression du monde.** Les grandes zones pâles et certains repères schématiques des captures expliquent où se trouvent les lieux, mais peuvent affaiblir l'impression d'être dans un jardin. Des habitats et objets intégrés au décor peuvent porter davantage de cette information, avec des marqueurs temporaires quand une action est utile.

**Continuité de la récompense.** La réussite gagne à être reliée à l'aménagement visé. L'étoile et les pièces restent nécessaires à l'économie ; le joueur doit aussi comprendre ce qu'il pourra faire de sa réussite. La transition ne doit pas décider à sa place ni dépenser automatiquement ses étoiles.

**Première impression sur téléphone.** Une des captures montre beaucoup de chemin et de pelouse, avec peu d'intention immédiatement visible. Il s'agit d'une observation sur une image, pas d'un défaut confirmé de la dernière caméra. Vérifier la première scène réelle sur téléphone avant de modifier son cadrage.

## 5. Direction proposée : « Le jardin répond »

### Avant le niveau

Quand une tâche est choisie, mémoriser cette intention et montrer brièvement son lieu et son coût. Le joueur peut ensuite lancer le niveau. Il peut aussi jouer librement sans avoir sélectionné de travail. Cette intention est un contexte, pas un nouvel objectif de grille.

### Pendant le niveau

Donner la priorité aux pièces, aux cases affectées et aux objectifs. Le fond et les éléments vivants servent l'ambiance sans passer devant la grille. Les effets distinguent un échange accepté, un alignement, la création d'un bonus et une réussite exceptionnelle. Le mouvement réduit conserve toutes les informations utiles.

Les commandes Rapide et Touchers, l'aperçu des bonus, les confirmations d'outils et les animations par vagues sont déjà annoncés comme réalisés. Les préserver et vérifier leur cohérence ; ne pas lancer une nouvelle réécriture sur cette base.

### Après la victoire

Afficher les récompenses exactes puis proposer une action adaptée : retrouver le travail visé s'il est disponible, choisir un travail abordable, ou revenir au jardin. Si le joueur souhaite continuer les puzzles, garder cette possibilité visible. Au dernier niveau, respecter la fin du contenu existant.

### Lors de l'aménagement

Recentrer le jardin sur la bonne zone. Présenter le choix de variante existant si nécessaire et le prix en étoiles. Après confirmation seulement, jouer une transformation courte et lisible. Le joueur doit pouvoir reconnaître l'objet avant/après ; une illustration de fond entière remplacée par une autre ne suffit pas à rendre le lieu manipulable.

### Lors d'une rencontre

Une présence apparaît conformément aux règles actuelles, puis un marqueur propose l'observation. Si le joueur passe son chemin, la rencontre reste accessible selon la progression existante. Ouvrir la fiche et valider l'observation restent des actions explicites. Le Paon-du-jour conserve deux stades et une seule espèce comptée.

### Lors du retour

Le jardin garde les transformations et les présences déjà obtenues. Il doit être possible de revoir une espèce ou un objet sans lancer une nouvelle célébration, sans doublon et sans repayer. La découverte ressemble alors à une évolution du lieu dont le joueur se souvient.

## 6. Cahier de direction artistique

| Élément | Rôle | Critère de revue |
|---|---|---|
| Pièces du match-3 | Reconnaissance immédiate | Couleur, silhouette et détail interne distinguent les types. |
| Obstacles et bonus | Lecture de règles | Une couche restante, une corde et un bonus ne se confondent pas avec un décor. |
| Cadre et panneaux | Guider et contenir | Même logique de lumière, de matière et de relief ; limites claires des zones interactives. |
| Personnages et espèces | Attachement et découverte | Même famille visuelle que le jardin, détails naturalistes contrôlés. |
| Milieux et objets restaurés | Mémoire de la progression | États avant/après identifiables, objets séparés, caméra et clic cohérents. |
| Animations | Expliquer puis réjouir | Le joueur peut relier le mouvement à une action ou à un changement d'état. |

Préparer un écran témoin avec une pièce, un bonus, un obstacle, Lina, un banc, une ruche et le Paon-du-jour. Le regarder à la taille réelle du jeu. Une cohérence visible sur ce petit ensemble évite de produire une bibliothèque entière d'assets incompatibles.

Les textes et les commandes restent rendus par l'interface. Les illustrations ne doivent pas contenir de faux boutons ou du texte non adaptable. Une maquette générée sert de direction ; elle doit ensuite être reconstruite en éléments utilisables.

## 7. Trois itérations, avec critères de sortie

### Itération A — Plateau composé

Travailler la proximité visuelle entre objectifs, plateau et outils, et la quantité de décor périphérique. Comparer les versions sur une même grille et un même appareil.

Critères : le joueur repère les objectifs et les coups ; il comprend une sélection et son annulation ; il ne perd pas la grille pendant un effet. Vérifier la petite largeur, le paysage bas et l'agrandissement du texte. Une absence de débordement CSS seule ne démontre pas ce confort.

### Itération B — Une boucle complète et mémorable

Polir un travail du jardin et une observation jusqu'à ce que le passage puzzle → aménagement soit compris. Utiliser une sauvegarde de test préparée pour les variantes de parcours, sans présenter celle-ci comme une progression jouée intégralement.

Critères : le joueur sait où va sa récompense ; aucune dépense involontaire ; il sait retrouver ce qui a changé et l'observation laissée en attente.

### Itération C — Cohérence et extension

Appliquer la direction validée aux espèces, aux personnages et au rucher. Vérifier les cas particuliers A04/A05, la récolte reprise, le pot unique et la fin de chapitre. Ne pas ajouter de zones ou de monnaies pendant cette passe.

Critères : la même qualité reste visible dans les écrans secondaires ; le rucher explique une prochaine action ; une reprise de session conserve l'intention et la progression.

## 8. Protocole d'évaluation proposé

### Premier passage qualitatif

Inviter cinq à huit personnes, avec des habitudes de jeu variées. C'est une taille de première itération pour faire apparaître des difficultés, pas un échantillon permettant d'annoncer un taux de satisfaction général. Prévoir des sessions de quinze à vingt minutes et demander l'autorisation avant tout enregistrement.

1. Donner le téléphone sans expliquer les boutons : « Commence une partie. »
2. Demander ensuite ce qu'il faut réussir et combien de coups restent.
3. Observer un échange, un bonus et une utilisation d'outil annulée.
4. Faire parcourir la victoire et un aménagement ; demander ce que le joueur pense avoir obtenu.
5. Interrompre, reprendre, puis retrouver une observation.
6. Demander ce qui était agréable, confus et inutile, sans suggérer la réponse.

Ne pas transformer le temps de réflexion stratégique en défaut d'utilisabilité. Séparer « je cherche un bon coup » de « je ne sais pas comment agir ». Pour comparer deux versions avec une même personne, varier l'ordre de présentation et tenir compte de l'apprentissage.

### Mesures adaptées au projet

| Objectif | Signal utile | Mesure proposée, sans seuil universel |
|---|---|---|
| Comprendre | Premier geste accepté et but expliqué | Aide nécessaire, hésitations d'interface, explication correcte. |
| Se sentir en contrôle | Choisir, annuler, revenir | Mauvaises cibles, dépenses accidentelles, interventions du testeur. |
| Percevoir la progression | Relier la victoire au jardin | Capacité à montrer et décrire la transformation. |
| Éprouver du plaisir | Réaction et envie libre de continuer | Note courte accompagnée d'une explication, intention de rejouer. |
| Découvrir | Observer ou revenir spontanément | Rencontres ouvertes, retour au carnet, intérêt exprimé. |

Rapporter des nombres bruts sur les petits groupes : « quatre personnes sur cinq ont compris sans aide », avec les observations, plutôt qu'une précision statistique illusoire. Les objectifs chiffrés internes éventuels doivent être présentés comme des choix de produit.

### Vérifications techniques ciblées

Tester sur au moins un téléphone iOS et un Android accessibles, en session suffisamment longue pour observer chaleur, baisse de fluidité et interruptions. Mesurer séparément la réaction au geste, les longues images et la fin des cascades. La documentation Google sur le frame pacing explique pourquoi régularité des images et latence d'entrée méritent une attention distincte. [S12]

La mesure requestAnimationFrame de 1,5 seconde rapportée est un indicateur ponctuel ; elle ne qualifie pas à elle seule une expérience sur téléphone physique. Vérifier également VoiceOver/TalkBack selon les appareils disponibles, l'ordre de lecture, la description des cases, les objectifs annoncés et l'absence de surcharge vocale. Conserver clavier et mouvement réduit.

## 9. Mode de travail avec AI Studio

Utiliser le prompt V2 joint dans le projet existant après identification de sa version. Demander une itération concrète, vérifier le résultat visible puis poursuivre. Garder les captures et mesures associées à la version testée. Une liste d'implémentations terminées ne remplace pas l'observation de la scène produite.

La publication reste une étape séparée selon le souhait du porteur du projet. À la fin de la revue, la connexion au compte Aissata Mara dans AI Studio a été confirmée visuellement. Le projet « Untitled » correspondant à l'adresse publiée de BIODEX a été ouvert et son historique correspond au bilan de refonte fourni. L'outil de pilotage du navigateur a ensuite rencontré une erreur de connexion ; aucun nouveau prompt n'a été envoyé.

Projet vérifié : https://aistudio.google.com/apps/19800c4b-6fde-4c82-bd8e-50ccc4b9dba6?showPreview=true&showAssistant=true

## Sources primaires consultées

- **S1 — Awwwards, Evaluation System.** https://www.awwwards.com/about-evaluation/
- **S2 — Apple, Apple Design Awards 2026.** https://developer.apple.com/design/awards/
- **S3 — Google, User experience quality.** https://developer.android.com/quality/user-experience
- **S4 — Google Developer Experts, FAQ.** https://developers.google.com/community/experts/faq
- **S5 — Google Design, Better, Easier, Emotional UX: recherche Material 3 Expressive.** https://design.google/library/expressive-material-design-google-research
- **S6 — Kao, Ballou, Gerling, Breitsohl et Deterding (2024). How does Juicy Game Feedback Motivate? Testing Curiosity, Competence, and Effectance. CHI.** DOI : 10.1145/3613904.3642656. https://people.csail.mit.edu/dkao/pdf/3613904.3642656.pdf
- **S7 — Kao (2020). The effects of juiciness in an action RPG. Entertainment Computing, 34, 100359.** DOI : 10.1016/j.entcom.2020.100359. https://www.sciencedirect.com/science/article/pii/S1875952118300879
- **S8 — Ryan, Rigby et Przybylski (2006). The Motivational Pull of Video Games: A Self-Determination Theory Approach. Motivation and Emotion, 30, 344–360.** DOI : 10.1007/s11031-006-9051-8. https://selfdeterminationtheory.org/SDT/documents/2006_RyanRigbyPrzybylski_MandE.pdf
- **S9 — Tuch, Roth, Hornbæk, Opwis et Bargas-Avila (2012). Is beautiful really usable? Toward understanding the relation between usability, aesthetics, and affect in HCI. Computers in Human Behavior, 28, 1596–1607.** DOI : 10.1016/j.chb.2012.03.024. https://cpb-us-e1.wpmucdn.com/wp.wwu.edu/dist/8/2868/files/2018/04/Tuch-et-al-2012-Is-Beautiful-Usable-2don1em.pdf
- **S10 — Parhi, Karlson et Bederson (2006). Target Size Study for One-Handed Thumb Use on Small Touchscreen Devices. MobileHCI.** DOI : 10.1145/1152215.1152260. https://www.microsoft.com/en-us/research/wp-content/uploads/2006/01/parhi-mobileHCI06.pdf
- **S11 — Rodden, Hutchinson et Fu (2010). Measuring the User Experience on a Large Scale: User-Centered Metrics for Web Applications. CHI.** DOI : 10.1145/1753326.1753687. https://research.google/pubs/measuring-the-user-experience-on-a-large-scale-user-centered-metrics-for-web-applications/ ; texte : https://research.google.com/pubs/archive/36299.pdf
- **S12 — Google, Android Frame Pacing.** https://developer.android.com/games/sdk/frame-pacing

Les observations et propositions propres à BIODEX sont distinctes de ces résultats de recherche. Les exemples de jeux récompensés sont des références à examiner, pas des modèles à reproduire intégralement.
