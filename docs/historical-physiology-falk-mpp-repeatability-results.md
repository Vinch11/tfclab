# MPP vélo — répétabilité individuelle et coût d'un second sprint : Falk Neto 2024

**Résultat :** sur 27 sujets, deux sprints (meilleur des deux) réduisent l'erreur relative moyenne de 3,273 à 2,516 % vs le premier seul pour anticiper le meilleur des deux à la visite suivante. Mais le fichier auteur comporte des imputations potentiellement fuyantes, sans masque vérifiable. Sensibilité retirant les lignes suspectes : 19 sujets, gain relatif de 27,89 % mais intervalle trop large (19,77 % de la valeur prédite), 17/19 dans ±5 %. Ne pas admettre une ancre actuelle à partir d'un pic historique isolé, ni décider d'un second sprint sur ce seul pilote.

[Protocole avant évaluation](historical-physiology-falk-mpp-repeatability-protocol.md), commit `de41fcc28be20c815dae1a92491e7240c7613bc5`; [runner gelé](../research/historical-physiology/falk_mpp_repeat.py), `bdcdbb9991acd9bc3b915ca98c1df6891811fc6a`.
Falk Neto et al. 2024, [article CC BY](https://doi.org/10.1371/journal.pone.0307325), [S1](https://doi.org/10.1371/journal.pone.0307325.s001), officiel XLSX SHA256 98f12107d9c8d4be884de63018dd436bf53d27f78f90955f2d27eb1b9218c2ca. 27 adultes entraînés endurance vélo/triathlon (22 hommes, 5 femmes), 9 MPP chacun. Mesure maximale du logiciel Velotron à 0,1 s dans sprint 6 secondes lancé à résistance prescrite; pas moyenne 1 s, ni sprint terrain. D1/D2/D3 sont journées après le baseline (écart 48–72 h, préparation comparable); baseline après GXT exclu des prédicteurs/cibles.

## Audit d'imputation et résultats
Article : 8/243 essais invalide(s), remplacés par moyenne personnelle calculée sur l'ensemble des essais; donc des valeurs d'entrée potentiellement influencées par les valeurs futures. Heuristique préenregistrée écart ≤1 W à la moyenne des huit autres : **15 cellules suspectes, 8 sujets concernés**. Ne concorde pas exactement avec 8 cellules invalides/5 sujets publiés. On retire les 8 lignes complètes pour sensibilité, sans prétendre avoir retrouvé les valeurs effectivement imputées. Les 19 restantes ne sont **pas attestées propres**. Ni masquage véritable des cibles avant la publication du XLSX, ni validation stricte possible avec cette provenance. Pas de nettoyage post hoc.

Cible = max des deux sprints D3 ; prédiction = report de D2, 3 opérateurs. Quantile d'erreur relative calibré D1→D2 chez les seuls autres sujets, intervalle appliqué D2→D3.

| Population | Ancre D2 | MAE W | MAE relative | ±5 % | Couverture | Largeur médiane W (% p) |
|---|---|---:|---:|---:|---:|---:|
| 27 fichier publié | Premier | 36,96 | 3,273 % | 20/27 | 26/27 | 238,35 (21,95 %) |
| 27 | Meilleur | 26,89 | 2,516 % | 25/27 | 27/27 | 141,26 (12,95 %) |
| 27 | Moyenne | 35,89 | 3,191 % | 21/27 | 26/27 | 137,76 (13,02 %) |
| 19 sans suspect détecté | Premier | 42,11 | 3,592 % | 13/19 | 19/19 | 277,23 (25,48 %) |
| 19 | Meilleur | 28,58 | 2,591 % | 17/19 | 19/19 | 219,26 (19,77 %) |
| 19 | Moyenne | 40,68 | 3,468 % | 13/19 | 19/19 | 229,81 (20,85 %) |

Gain M vs S = 0,757 point / 23,12 % (27), 1,002 point / 27,89 % (19). Les 27 et 19 sujets ont tous erreur ≤10 % (pas une garantie population). Pour M : biais −13,26 W et LOA [−71,38 ; +44,86] W sur 27, RMSE 31,98 W; biais −12,68 W et LOA [−77,46 ; +52,09] sur 19, RMSE 34,58 W. Couverture 19/19, intervalle exact binomial descriptif 82,35–100 % ; 17/19 dans ±5 %, IC 66,86–98,70 %. Folds dépendants, pas de garantie externe.
Répétabilité des mêmes opérateurs D2→D3 sur 19 : erreur typique de premier 29,31 W, max 23,37 W, moyenne 19,20 W ; biais respectifs −18,05, −12,68, −21,34 W. Les trois opérateurs n'estiment pas la même grandeur (la moyenne ne désigne pas le meilleur effort). Pas de normalisation inter-capteur ou de preuve qu'une variation est une adaptation.

Sur 19, gates gelés : n≥20 **échec**; MAE relative ≤3 % passe; ≥90 % dans ±5 % **échec**; couverture ≥90 % passe; largeur ≤10 % p **échec**; gain abs ≥1 point et relatif ≥10 % passent. **3/7 échouent** sur sensibilité. Sur fichier publié 2/7 échouent (largeur et gain absolu). En plus : provenance d'imputation non admise et limitation à un centre/protocole. Un seul sprint n'est pas démontré non inférieur, le gain du second n'est pas suffisamment démontré pour une décision TFCL; pas de modification de la batterie de tests.

## Reproduction
Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Deux exécutions réelles agrégées identiques SHA256 `4e5f4af406049a00b7626305b946272d3f5042efdcb564a87356fc0a812ecd4c`.
`python research/historical-physiology/falk_mpp_repeat.py /private/path/falk.xlsx`
Le runner rejette empreinte différente, schéma/ligne invalide; aucun CSV individuel en Git. La règle répétition du contrat descriptif ASR/APR reste inchangée, pas de nouveau seuil de péremption, aucune nouvelle catégorie ni obligation de testing sur base du résultat. MAP individuelle à frais absente des données, pas de référence sprint/lactate indépendante ni de performance ultérieure de course. Prochaine étape : source avec essais originaux non imputés et MAP gazeuse, puis test de performance réservée. Aucune activation, fusion, modification du stable/Brief/IA/DET/zones/plans/Nolio.