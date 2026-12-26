# Étape 81 — report du bilan vélo à 12 semaines : nouvelles paires longitudinales réelles
20/12/2026, recherche isolée. **Un ancien bilan ne peut pas être reporté quantitativement par identité pour ces deux cibles dans ce protocole.** Aucun résultat de calibration VLamax, de PMA fraîche, de seuil métabolique ou de prescription.

## Provenance et acquisition
Hyttel MK, Kristiansen M, Hansen EA (2023), *Maximal accelerations for twelve weeks elicit improvement in a single out of a collection of cycling performance indicators in trained cyclists*, [article doi:10.3389/fspor.2022.1027787](https://doi.org/10.3389/fspor.2022.1027787). Hansen EA, Hyttel M, Kristiansen M (2023), [données Figshare 10.6084/m9.figshare.22102322.v1](https://doi.org/10.6084/m9.figshare.22102322.v1) ; page du [dépôt](https://figshare.com/articles/dataset/Data_for_the_paper_Maximal_accelerations_for_twelve_weeks_elicit_improvement_in_a_single_out_of_a_collection_of_cycling_performance_indicators_in_trained_cyclists_/22102322). Licence propre aux données CC BY 4.0 confirmée dans la page et dans Readme.txt (le champ licence de l'API est nul). Métadonnées du dépôt puis téléchargement officiel effectif après gel ; fichiers vérifiés :
| Fichier | Octets | MD5 conforme | SHA256 |
|---|---:|---|---|
| Results.xlsx ([source](https://ndownloader.figshare.com/files/39304910)) | 265180 | de4eb8bc24d8435511596f1474e38c99 | 8368bab49bc025e88b57082cbfe457bfc5acc960a73b37cb1f524c96f9225813 |
| Readme.txt ([source](https://ndownloader.figshare.com/files/39304931)) | 2378 | cb567fcac4113d86250cd4c28b638b51 | 4671e9b99316a17df9484d8c3c4f3dce69848fccc6a4aac95b7c082f346d7810 |

[Protocole](historical-physiology-cycle-anchor-persistence-protocol.md) gelé avant acquisition au commit `03941c4597a6779d99e581640a75a0b9fd54c2c4`. Données analysées localement sans export individuel. Article et agrégats généraux connus avant gel. 30 hommes cyclistes entraînés initialement; 24 ont terminé (12 entraînement usuel, 12 supplément accélérations), 6 abandons sans données dans le fichier. 24 identifiants distincts et blocs pré/post alignés sur une seule ligne par sujet, deux mesures séparées de 12 semaines, 24/24 paires numériques pour chaque cible. Le fichier contient les paliers, mais pas de sprint/lactate éligible ni de gaz VO2, et le fichier de formation d'une puissance libre historique compatible avec la grille TFCL n'est pas fourni (le readme indique des agrégats d'entraînement). Aucun effort ni identifiant exposé.

## Résultat principal
Cibles source : W2,5 puissance interpolée à concentration sanguine fixe 2,5 mmol/L (140 W + 40 W toutes les 5 min), et Wmax terminal interpolé après test lactate, sprint 7 s, 70 min à 170 W, 5 min à 120 W, puis 200 W + 25 W/min jusqu'à épuisement. Les deux cibles sont des repères de protocole, pas LT1/LT2/MLSS ou PMA fraîche gazeuse. Prévalence de l'erreur identité pré−post (W) :

| Indicateur | W2,5 | Wmax après charge |
|---|---:|---:|
| Paires | 24 | 24 |
| Biais | −2,25 | −15,36 |
| MAE | 28,33 | 21,45 |
| RMSE | 35,31 | 30,96 |
| Médiane erreur absolue | 23,50 | 15,23 |
| Limites d'accord descriptives | −72,81 ; +68,31 | −69,19 ; +38,46 |
| Dans ±20 W / ±25 W (respectivement) | 12/24 (50 %) | 18/24 (75 %) |
| IC exact 95 % fraction dans tolérance | 29,1–70,9 % | 53,3–90,2 % |
| MAE baseline médiane post autres sujets, LOO | 32,04 | 34,35 |
| Différence MAE identité − baseline | −3,71 | −12,89 |
| Couverture d'intervalle de prédiction | inconnue | inconnue |
| Critères de tri | 2/4 (effectif, biais) | 1/4 (effectif) |

Baseline transversale descriptive, pas un modèle chronologique indépendant par centre. Toutes les valeurs publiées ont été conservées dans l'analyse principale, y compris celles dont l'audit de provenance est incertain. Aucun recalage post hoc. Les seuils de tri gelés sont des résolutions d'ingénierie, pas marges physiologiques ou de coaching. En termes d'erreur individuelle, 12/24 dépassent ±20 W pour W2,5 et 6/24 dépassent ±25 W pour Wmax. Le biais moyen proche de 0 de W2,5 ne signale donc pas un report fiable.

## Sous-groupes pré-étiquetés, descriptifs, n=12 chacun
| Cible / groupe | Biais W | MAE W | RMSE W | Limites d'accord W | Dans tolérance | IC exact 95 % | MAE baseline LOO intra-groupe W |
|---|---:|---:|---:|---|---|---|---:|
| W2,5 usuel | +3,42 | 27,08 | 36,55 | −71,07 ; +77,90 | 7/12 | 27,7–84,8 % | 37,42 |
| W2,5 accélérations | −7,92 | 29,58 | 34,04 | −75,69 ; +59,85 | 5/12 | 15,2–72,3 % | 24,17 |
| Wmax usuel | −16,11 | 24,08 | 31,64 | −71,86 ; +39,63 | 8/12 | 34,9–90,1 % | 32,95 |
| Wmax accélérations | −14,61 | 18,82 | 30,27 | −68,88 ; +39,65 | 10/12 | 51,6–97,9 % | 30,56 |

Aucun effet causal de l'entraînement déduit de ces erreurs : allocation visant l'homogénéité, pas une comparaison aléatoire conçue pour ce résultat. Rapports en sous-groupes selon le gel.

## Contrôle supplémentaire prévu : admissibilité de la valeur interpolée lactate
- Support observé des paliers pré et post identique chez 23/24 (la différence du support observé peut tenir à une valeur manquante, ne pas conclure à un protocole différent).
- Pré : 24/24 traversées ascendantes adjacentes uniques de 2,5 mmol/L, 23/24 reproduites à ±1 W, écart absolu moyen interpolation−valeur auteur 0,37 W.
- Post : 21/24 traversées uniques, dont 20/21 reproduites à ±1 W ; écart absolu moyen 1,08 W. Pour 2/24, traversée ambiguë ; pour 1/24, aucune traversée ascendante adjacente admissible, donc la valeur dérivée publiée n'est pas reproductible par la règle strictement encadrée. Pas de supposition sur la cause de ces écarts.
- Les 3 cas non résolus ne sont pas un label physiologique validé ; aucune reconstruction, extrapolation, substitution ou imputation, maintien du verrou. Ce contrôle ne modifie pas le dénominateur principal ni l'analyse préspécifiée des valeurs des auteurs.

## Reproduction et conséquence coach
Runner [cycle_anchor_persistence.py](../research/historical-physiology/cycle_anchor_persistence.py), commit `e01c7f8822a0d365dfd03d519c20b82af4952156`; Python 3, openpyxl 3.1.5, scipy 1.17.0. 
```sh
python -m py_compile research/historical-physiology/cycle_anchor_persistence.py
python research/historical-physiology/cycle_anchor_persistence.py /prive/Results.xlsx /prive/Readme.txt > /tmp/pa1.json
python research/historical-physiology/cycle_anchor_persistence.py /prive/Results.xlsx /prive/Readme.txt > /tmp/pa2.json
cmp /tmp/pa1.json /tmp/pa2.json
```
Compilation et double exécution réussies, résultats identiques octet pour octet ; données retirées du répertoire temporaire après exécution. Aucun brut Git. 
**Portée du résultat :** conserver un bilan daté et son contexte. À 12 semaines, ne pas considérer automatiquement le repère précédent à concentration fixe ni Wmax après charge comme une valeur actuelle admissible pour une décision. L'ancien bilan reste consultable, une mesure récente compatible peut éclairer le coach ; ne pas créer un délai d'expiration universel ni imposer automatiquement un nouveau test si preuve récente équivalente existe. Pas de diagnostic ou classement de limiteurs sur ce résultat. On ne peut pas inférer un changement de durabilité ni de TTE, aucune comparaison Wmax frais vs chargé. Le repère 2,5 mmol/L n'est pas un seuil individuel établi. Le changement de mesure mélange adaptation, variabilité et erreur; pas répétabilité pure, pas de test indépendant de coaching. Un seul centre, hommes adultes entraînés completers, 6 non évalués. Aucun nouveau paramètre n'est admis. La priorité VLamax historique avec sprint/lactate compatible et revue indépendante reste ouverte, aucune modification du lecteur existant, du moteur stable, des plans ou du déploiement.
