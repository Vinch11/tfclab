# McGregor — apport du Wingate à la prévision d'endurance, transfert temporel (21/12/2026)

**Résultat négatif pour l'admission : le marqueur fonctionnel établi améliore légèrement la prévision, sans atteindre les critères prédéfinis. Ni nouvel indice ni nouvelle obligation de testing.**

[Protocole avant score](historical-physiology-mcgregor-sprint-increment-protocol.md), commit a8d6dbb0 ; runner 31bed187. L'accès au fichier CC BY, impossible précédemment, a été récupéré par le chemin public officiel. Premier arrêt avant fit pour ordre inverse des blocs ULTRA, addendum préenregistré 10865616, runner corrigé et gelé e2d4c168. 14/14 identités cohérentes entre les trois feuilles et union ULTRA, adultes, 14/14 paires admissibles, zéro exclusion, PP≥AP. Les champs sélectionnés sont les distances TT 15 min à PRE/CON/POST, la puissance maximale au test incrémental et PP/AP Wingate à PRE/CON. Deux exécutions réelles strictement identiques, self-test synthétique passé. Aucun identifiant ou donnée individuelle dans Git.

Source : [jeu de données McGregor, Babraj, Marley, Abertay University, CC BY](https://doi.org/10.57995/3dw0-d534), [thèse](https://rke.abertay.ac.uk/en/studentTheses/the-effects-of-heat-acclimation-on-physiological-responses-to-spr/) et [article incrémental](https://doi.org/10.1007/s42978-024-00324-6). Deux groupes de sept adultes actifs, 38 °C, 30 % HR ; ni cyclistes routiers entraînés attestés, ni conditions neutres. PRE→CON après trois semaines d'entraînement propre; CON→POST après trois semaines de sprint/acclimatation. Chaque personne réservée en entier ; entraînement des modèles **uniquement PRE→CON des autres**, puis prédiction de POST avec informations CON de la personne réservée. Aucune cible POST n'est utilisée à l'entraînement. Pas de séparation multicentre; la distribution change après intervention, donc pas de promesse probabiliste des bandes. Cible : distance réalisée en 15 min, pas VO₂max, PMA gazeuse, VLamax, chrono routier ou Goal Fit. Le test incrémental donne une puissance terminale publiée; AP/PP Wingate ne sont pas une mesure de glycolyse.

## Résultats agrégés

| Modèle | MAE km | RMSE km | Biais km | Max abs km | ±0,30 km | Couverture exploratoire | Largeur médiane km |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 report TT | 0,550 | 0,838 | -0,421 | 2,000 | 8/14 | 10/14 | 1,800 |
| B1 TT affine | 0,459 | 0,705 | -0,407 | 1,504 | 10/14 | 14/14 | 4,217 |
| B2 TT + puissance test incrémental | 0,491 | 0,735 | -0,463 | 1,646 | 9/14 | 12/14 | 3,791 |
| **M B2 + puissance moyenne Wingate** | **0,452** | **0,704** | **-0,373** | **1,445** | **9/14** | **14/14** | **4,853** |
| P B2 + pic Wingate (secondaire) | 0,443 | 0,681 | -0,362 | 1,595 | 9/14 | 14/14 | 4,989 |
| S B1 + moyenne Wingate (secondaire) | 0,451 | 0,710 | -0,430 | 1,491 | 9/14 | 14/14 | 3,920 |

M vs B2 : MAE −0,038872 km, **−7,92 % d'erreur** (gain de 38,9 m sur 15 min, soit 0,156 km/h de vitesse moyenne équivalente, pas une amélioration réelle de performance). M amélioré 7/14; vs B1 gain de seulement 7,1 m (1,55 %). Groupe 7,5% B2 0,532 / M 0,545; groupe 8,5% 0,450 / 0,359 (n=7 chacun, résultats descriptifs sans preuve d'interaction). La couverture 14/14 provient de bandes très larges; **elle ne signifie pas une bonne précision**.

| Critère gelé | Résultat M | Verdict |
|---|---|---|
| n≥12 | 14 | oui |
| MAE≤0,30 km | 0,452 | non |
| Gain vs B2 ≥10 % | 7,92 % | non |
| Gain vs B2 ≥0,10 km | 0,039 | non |
| Bat B0 | 0,452 vs 0,550 | oui |
| Bat B1 | 0,452 vs 0,459 | oui |
| ≥75 % dans ±0,30 km | 9/14 (64,3 %) | non |
| ≥80 % couverts | 14/14 (100 %, descriptif) | oui |
| Largeur médiane≤0,60 km | 4,853 | non |

**4/9 critères satisfaits.** Ne pas sélectionner a posteriori le pic P, le groupe 8,5% ou une autre formule. Le signal est compatible avec un petit intérêt du sprint mais insuffisant pour proposer un nouvel indice prédictif ou une décision de coaching. Garder les indicateurs classiques et leurs définitions; ne pas conjoindre PP/AP, TTE, et historique en un score double compté. Ces données ne contiennent pas de référence glycolytique indépendante. Le test n'établit ni la causalité du Wingate, ni la pertinence d'un retest, ni l'absence de valeur du Wingate pour d'autres objectifs.

## Reproduction
```sh
python research/historical-physiology/mcgregor_sprint_increment.py --self-test
python research/historical-physiology/mcgregor_sprint_increment.py /local/Data_sheet_MbR.xlsx
```
Le runner refuse le mauvais SHA256. Ne pas redistribuer le classeur via Git; acquisition via le dépôt officiel (voir protocole), licence CC BY. Les valeurs sont des agrégats calculés, sans mesure individuelle.

## Conséquences
Lacune G-Index toujours ouverte : rechercher données adultes compatibles sprint court + ancre aérobie indépendante, capacité glycolytique de référence et performance réservée. Tester les méthodes connues d'abord. Ne pas bloquer le parcours bêta descriptif sur un indice propriétaire, et ne pas traiter ce test comme admission. Aucun changement de capacité, ordre des limiteurs, prescription, IA/DET, testing automatique, Nolio, applis ou statut de candidature.
