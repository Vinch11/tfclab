# Étape 64 — suivi d'affûtage : sprint/lactate et charge prévue vs réalisée

**Résultat nouveau, pas de validation individuelle TFCL.** [Préenregistrement](historical-physiology-taper-lactate-protocol.md) commit 55dfed5ab34b7760114478c2348ef9a025269b2b avant lecture des résultats, complément exploratoire après lecture mais avant calcul 61d44c6434523ba3f3ded0ae79797a1aba2662f9. Source de Lange et al. (2025), Physiological Reports, [article primaire CC BY](https://doi.org/10.14814/phy2.70302), [copie institutionnelle](https://iris.cnr.it/retrieve/4c03cc51-2fcc-4482-b7a9-bcd0d3a6fabe/deLange%20et%20al_PhysiologicalReport_2025.pdf), §2–3, tables 1–3 et figure 2. 

## Admissibilité de la nouvelle cohorte
24 cyclistes hommes allemands entraînés recrutés, 15 inclus (8 TAPER et 7 CON), 9 sorties (maladie/blessure, adhérence ou diagnostic manquant). Tests pré-intervention t0, après neuf semaines t9, puis deux semaines après t9. Instructions d'enregistrement de la puissance et FC de chaque séance, données examinées chaque semaine pour contrôler le programme; ces historiques précèdent les tests ultérieurs. Le groupe de réduction de volume a été constitué à t9 selon volume réellement atteint et performances de base, pas un choix TFCL ni une référence coach indépendante. Projet allemand 070122/21-22, autre période et autre programme que la RAAM Manunzio 2016, mais centre Cologne partagé, indépendance des personnes non démontrée. Sprint isocinétique 15 s, 120 tr/min après un test progressif sous-maximal et récupération jusqu'à lactate <1,5 mmol/L; prélèvements capillaires chaque minute dix minutes après le sprint. Calcul de VLamax renvoyé aux méthodes antérieures, convention exacte non détaillée ici. La puissance moyenne du sprint couvre jusqu'au premier recul de cadence, pas nécessairement 15 s. Aucun transfert vers la formule TFCL sans concordance.

Le texte expose agrégats, table S7 décrite comme TSS et luTRIMP moyens hebdomadaires, S1–S6 liées aux protéines; l'inventaire public n'identifie aucun fichier d'historique puissance à la seconde ou de résultats individuels sprint/lactate. Recherche ciblée titre/DOI/numéro de projet n'a pas confirmé un dépôt individuel ouvert; pas de téléchargement de fichiers non nécessaires ni contact des auteurs. La licence de l'article ne prouve pas une licence sur des fichiers non publiés. **0 paire individuelle acquise; aucune entrée stable TFCL complète.** Le critère principal préfixé MAE ≤0,02 mmol/L/s et gain sur baseline LOAO est non évaluable, ni réussi ni échoué. Les groupes doivent rester séparés pour toute future analyse principale. 

## Bilan sanguin t9 → t11 : persistance conditionnelle en unités relatives

Le texte donne −8,3 ± 9,3 % de t0 à t9, −14,2 ± 14,4 % de t0 à t11 (groupes combinés). §2.9 indique moyenne ± SD pour les paramètres physiologiques; conditionnellement à des statistiques appariées des mêmes 15 personnes et à la normalisation à t0 individuel représentée en figure 2, l'écart de persistance t9 moins t11 *en points de pourcentage de t0* a un biais nominal +5,9. La covariance est inconnue, donc avec tous r possibles et arrondi ±0,05 des quatre moments: 

| Mesure exploratoire | Valeur |
|---|---:|
| Biais | 5.80–6.00 points |
| MAE minimale | 5.80 points |
| RMSE compatible | 7.55–23.76 points |

La différence des pourcentages n'est pas le pourcentage de t9, et aucun de ces nombres n'est en mmol/L/s. Impossible de convertir à partir de la moyenne t0, faute de covariance taux initial/changements; les moments absolus t9/t11 par groupe sont absents. Aucune couverture d'intervalle ni taux exact de franchissement. Le résultat combiné ne prouve pas un effet de l'affûtage : pas d'interaction VLamax significative (p=0,749) ni preuve d'équivalence. Le taux varie sur la période alors que les effets temporels sur puissances de sprint ne sont pas significatifs; pas de preuve que les puissances sont constantes, ni que leur variation prédit celle du lactate. Ne pas recalibrer l'historique à l'aide du résultat futur.

## Répartition d'intensité prévue et réalisée : 24 cellules, analyse exploratoire
Les objectifs fixés en trois zones de l'étude ne sont pas les zones de TFCL. On calcule le biais réalisé−prévu et RMSE = sqrt(biais²+(n−1)/n SD²), en points de pourcentage, conditionnellement à n=8 ou 7 par cellule avec SD échantillonnale et mêmes objectifs pour tous les membres du groupe. Valeurs nominales arrondies de la table 2 uniquement. 

| Groupe | Phase | Zone (source) | Prévu % | Réalisé moyenne ± SD % | Biais pp | RMSE pp |
|---|---:|---:|---:|---:|---:|---:|
| TAPER | 1 | 1 | 90 | 83.6 ± 9.5 | -6.4 | 10.95 |
| TAPER | 1 | 2 | 7.5 | 12.8 ± 6.1 | 5.3 | 7.79 |
| TAPER | 1 | 3 | 2.5 | 3.7 ± 3.8 | 1.2 | 3.75 |
| TAPER | 2 | 1 | 80 | 80.1 ± 4.5 | 0.1 | 4.21 |
| TAPER | 2 | 2 | 15 | 14.9 ± 2.7 | -0.1 | 2.53 |
| TAPER | 2 | 3 | 5 | 5.1 ± 3.3 | 0.1 | 3.09 |
| TAPER | 3 | 1 | 75 | 76.9 ± 4.4 | 1.9 | 4.53 |
| TAPER | 3 | 2 | 10 | 13.0 ± 4.1 | 3.0 | 4.87 |
| TAPER | 3 | 3 | 15 | 10.2 ± 2.5 | -4.8 | 5.34 |
| TAPER | 4 | 1 | 75 | 73.5 ± 6.5 | -1.5 | 6.26 |
| TAPER | 4 | 2 | 10 | 14.4 ± 4.8 | 4.4 | 6.29 |
| TAPER | 4 | 3 | 15 | 12.1 ± 5.3 | -2.9 | 5.74 |
| CON | 1 | 1 | 90 | 84.4 ± 5.3 | -5.6 | 7.45 |
| CON | 1 | 2 | 7.5 | 11.5 ± 3.9 | 4.0 | 5.39 |
| CON | 1 | 3 | 2.5 | 4.1 ± 1.9 | 1.6 | 2.38 |
| CON | 2 | 1 | 80 | 77.4 ± 5.4 | -2.6 | 5.64 |
| CON | 2 | 2 | 15 | 16.7 ± 3.6 | 1.7 | 3.74 |
| CON | 2 | 3 | 5 | 5.7 ± 2.0 | 0.7 | 1.98 |
| CON | 3 | 1 | 75 | 73.9 ± 3.6 | -1.1 | 3.51 |
| CON | 3 | 2 | 10 | 13.7 ± 2.3 | 3.7 | 4.27 |
| CON | 3 | 3 | 15 | 12.4 ± 2.8 | -2.6 | 3.67 |
| CON | 4 | 1 | 75 | 75.4 ± 2.8 | 0.4 | 2.62 |
| CON | 4 | 2 | 10 | 11.7 ± 3.4 | 1.7 | 3.58 |
| CON | 4 | 3 | 15 | 12.9 ± 1.5 | -2.1 | 2.52 |

Pour TAPER, réduction de volume rapportée de 47,4 ± 6,1 % contre objectif de 50 % : biais −2,6 points, RMSE 6.27 points, sous les mêmes hypothèses. Cette réduction moyenne individuelle publiée ne se recalcule pas par le ratio des deux moyennes de volume. Exemple coach : dans la dernière phase, zone 2 programmée 10 %, moyenne réellement observée 14,4 % pour TAPER, RMSE 6,29 points. Une intensité prévue proche de la moyenne d'exécution n'exclut pas un écart individuel. Sur les 24 cellules, aucune agrégation pseudo-indépendante ni classement de groupes; phases répétées et proportions dépendantes par composition. Ce sont des écarts d'exécution, pas la pertinence de la prescription, ni un taux de conformité. Les volumes, les objectifs, les séances et réponses doivent conserver leur provenance distincte dans le Brief; pas de nouvelle recommandation TFCL.

## Reproduction et suite
`node research/historical-physiology/taperLactateBounds.mjs`: exit 0, 6 assertions, dont limites analytiques, rejets et 24 cellules. Aucune donnée individuelle, aucune dépendance ou réseau, aucun test physiologique ou d'intégration de production. Prochaine validation réellement ouverte : rechercher un dépôt autorisé des historiques à la seconde avec bilan sprint/lactate compatible et date de coupure, confirmer les groupes puis suivre le primaire; pour le Brief, obtenir des jugements indépendants datés sur les décisions admissibles, et non les cibles d'un plan seules. Aucun élargissement de la vue descriptive ni du périmètre beta, aucun déploiement.
