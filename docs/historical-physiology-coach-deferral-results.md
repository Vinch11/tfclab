# Étape 47 — Peut-on juger quand différer une séance soutenue en course ?

Chez des coureurs de loisir entraînés, une stratégie fondée sur la variabilité de la fréquence cardiaque (VFC) matinale a conduit à réaliser en moyenne **4,5 séances modérées ou intenses de moins** sur huit semaines. Le contraste de gain de vitesse sur 3 000 m est de **+1,00 point de pourcentage**, avec un intervalle approximatif allant de **−0,73 à +2,73 points**. Le critère directionnel du [protocole gelé](https://github.com/Vinch11/tfclab/blob/74fcd054a0b81f84174fc584a58da0ef0b780f4b/docs/historical-physiology-coach-deferral-protocol.md) reste non atteint.

## Référence et calcul

Vesterinen et coll. (Finlande, 2016) ont apparié puis randomisé 40 coureurs après une période préparatoire de quatre semaines. Le groupe expérimental utilisait la VFC matinale pour programmer une séance soutenue ou légère. Le comparateur suivait un calendrier prédéfini. Les résultats disponibles portent sur 31 participants ayant terminé le suivi. L’abandon de neuf personnes et la disponibilité des seules statistiques marginales limitent l’interprétation du contraste. [Étude primaire](https://pubmed.ncbi.nlm.nih.gov/26909534/) · [Manuscrit institutionnel, méthodes, résultats et tableau 3](https://jyx.jyu.fi/bitstreams/433eb986-9c07-4a0a-b124-7ca9773b2941/download)

| Résultat au terme des huit semaines | Règle VFC (13) | Calendrier (18) |
|---|---:|---:|
| Nombre de séances modérées ou intenses, moyenne ± ET | 13,2 ± 6,0 | 17,7 ± 2,5 |
| Changement de vitesse sur 3 000 m, moyenne ± ET individuels | +2,1 ± 2,0 % | +1,1 ± 2,7 % |

Les auteurs rapportent p = 0,021 pour la différence de nombre de séances et une taille d’effet intergroupe de 0,42 pour le changement de vitesse. Notre intervalle de Welch à 95 % utilise les valeurs arrondies du tableau 3 et les effectifs analysés. Il ne tient pas compte de la covariance au sein des paires initiales, indisponible dans ces statistiques. Il ne constitue ni une analyse en intention de traiter ni un intervalle de prédiction individuel. L’absence de différence résolue ne démontre pas l’équivalence des stratégies.

Reproduction avec Python et SciPy 1.17.0 : `python research/historical-physiology/coach_deferral_contrast.py`. Résultat : différence 1,0000, IC [−0,7267 ; 2,7267], 28,9616 degrés de liberté. Deux contrôles exécutés : concordance de la statistique avec la routine de Welch de SciPy et inversion du contraste en permutant les groupes. [Script](../research/historical-physiology/coach_deferral_contrast.py)

## Admissibilité pour la décision TFCL

**Zéro décision individuelle admissible dans les pièces examinées.** La figure 3 présente trois exemples choisis avec trajectoires temporelles. L’étude documente le suivi ultérieur de la performance. Elle ne fournit pas, pour ces décisions, un avis indépendant daté sur l’opportunité de maintenir, alléger ou reporter la séance. Un gain de performance après huit semaines ne permet pas d’attribuer un bénéfice à chaque report. Le dénominateur des décisions justes ou erronées de TFCL reste inconnu.

La recherche par titre, auteurs et termes « dataset », « raw data », « repository » a retrouvé le manuscrit à Jyväskylä et une notice à Victoria University. Aucun jeu de décisions accompagné de l’historique antérieur, d’une évaluation indépendante et de droits de réutilisation vérifiés n’a été identifié. Aucun exemple individuel n’a été numérisé. [Catalogue de Jyväskylä](https://jyu.finna.fi/Record/jyx.123456789_50625) · [Notice de Victoria University](https://vuir.vu.edu.au/33485/)

Pour la prochaine comparaison, utiliser l’action au niveau de la séance comme unité, avec l’information réellement disponible avant la décision. Geler les sorties avant lecture des avis datés, réserver les athlètes par groupe et examiner séparément les décisions discordantes et les abstentions. Aucun poids de VFC, classement de limiteurs ou droit de modifier une séance ne découle de cet essai. La calibration VLamax reste un chantier distinct.
