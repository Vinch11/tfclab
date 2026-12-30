# Étape 53 — Seuils et VLamax : calcul inverse ; répétabilité du TTE à MLSS

19 décembre 2026. **Résultats secondaires réels calculés à partir de statistiques publiées, pas de données individuelles ni de validation du moteur TFCL.** [Protocole avant extraction des tableaux](historical-physiology-inverse-threshold-tte-repeat-protocol.md), commit `6bbefdd7de7fed77a536197adf635368a33b9892`. [Complément avant extraction SD](historical-physiology-inverse-threshold-single-protocol.md), commit `d87a8619e3d49b9777434b2d93e340888d6791cd` (préspécifié après lecture des coefficients, explicitement exploratoire). Calculs effectués sans réajuster TFCL.

## A. Cohorte de 182 cyclistes et triathlètes : peut-on remonter des seuils au taux sanguin de sprint ?

Daniel Röhrs, Carl-Maximilian Wagner, Rüdiger Reer, Michael Keiner (24 septembre 2026). [Article CC BY](https://doi.org/10.1007/s00421-026-06444-x), [PDF, tableaux 1–3](https://link.springer.com/content/pdf/10.1007/s00421-026-06444-x.pdf). 107 hommes, 75 femmes, tiers 1–3 environ, une session de labo. Sprint 15 s isocinétique 130 rpm puis prélèvements jusqu'au pic ; vLamax_blood = élévation de lactate / (15 s − temps jusqu'au pic de puissance), vLapeak = élévation / 15 s. Ensuite, test paliers lactate (4 min par palier, LT1 et LT2 selon Dickhuth/Röcker) et test rampe VO2max. Le rendement brut est mesuré au palier précédant LT1 : il dépend du même test de seuil. Les trois entrées sont **postérieures** au sprint servant de cible et mesurées en laboratoire. Aucun historique antérieur admissible à TFCL ; données individuelles sur demande uniquement, pas de contact. Les deux marqueurs proviennent des mêmes prélèvements et ne constituent pas deux validations indépendantes.

Colonnes d'entrée (statistiques agrégées arrondies des tableaux 1–3, n=182, ddl résiduel 178) :

| Seuil | Marqueur | B | SE | β standardisé | SD marqueur (mmol/L/s) | R² réduit | R² complet |
|---|---|---:|---:|---:|---:|---:|---:|
| LT1 | vLapeak | −0,803 | 0,135 | −0,224 | 0,13 | 0,704 | 0,753 |
| LT1 | vLamax_blood | −0,681 | 0,119 | −0,216 | 0,14 | 0,704 | 0,750 |
| LT2 | vLapeak | −0,900 | 0,134 | −0,226 | 0,13 | 0,754 | 0,804 |
| LT2 | vLamax_blood | −0,727 | 0,120 | −0,207 | 0,14 | 0,754 | 0,796 |

Pour X=marqueur sanguin, Y=un seuil, Z=(VO2max, rendement brut), r(X,Y|Z) est symétrique. Le R² partiel est calculé par deux méthodes (t²/(t²+178), ΔR²/(1−R² réduit)). L'identité de régression OLS ΔR²=β² × Var(X résiduel après Z)/Var(X) permet ensuite de reconstruire approximativement le RMSE **apparent** de la régression inverse X~Z+Y sur les mêmes sujets. Les quatre q sont entre 0 et 1, cohérence des deux R² partiels à 0,0011 près (critère préenregistré 0,02 franchi). Toutes les données d'entrée sont publiées ; les coefficients et prédictions de la régression inverse elle-même ne sont pas estimés sur lignes individuelles.

| Seuil | Marqueur | r partiel | R² partiel (ΔR²) | RMSE apparent Z seul | RMSE apparent Z + seuil |
|---|---|---:|---:|---:|---:|
| LT1 | vLapeak | −0,407 | 16,55 % | 0,128 | 0,117 |
| LT1 | vLamax_blood | −0,394 | 15,54 % | 0,139 | 0,127 |
| LT2 | vLapeak | −0,450 | 20,33 % | 0,128 | 0,114 |
| LT2 | vLamax_blood | −0,413 | 17,07 % | 0,138 | 0,126 |

Unités des RMSE : mmol/L/s. Même dans ce contexte avec références labo et ajustement sur l'ensemble de la cohorte, LT2 ne retire que 17,07 % de la variance résiduelle du taux sanguin corrigé après VO2max et rendement (15,54 % pour LT1). Le RMSE inverse approximatif est 0,126–0,127, contre 0,138–0,139 avec ces deux covariables seules. Les ~80 % de variance expliquée du **seuil** par le modèle publié ne signifient donc pas 80 % de VLamax expliquée ni une erreur individuelle faible. Le calcul à un seuil démontre une limite de cette inversion linéaire particulière ; il ne borne pas tous les modèles futurs ou une combinaison LT1+LT2. Pas de matrice de covariance complète exploitable vérifiée, donc pas de RMSE conjoint. Arrondis des SD à 0,01 et β/R² à 0,001 ; pas de précision physique au millième. Aucune MAE ni couverture individuelle, aucun test externe de TFCL. La chronologie du modèle inverse interdit de le présenter comme calibration historique. Ne pas convertir ces valeurs en poids de limiteur, norme ou intervalle personnel.

## B. TTE à MLSS : répétition d'une mesure réelle, pas FTP20 ni durabilité

Faude et coll. (2017), [DOI](https://doi.org/10.1139/apnm-2016-0375), [résumé PubMed](https://pubmed.ncbi.nlm.nih.gov/28128633/), [notice institutionnelle](https://researchportal.lih.lu/en/publications/reliability-of-time-to-exhaustion-and-selected-psycho-physiologic/). 21 hommes en bonne santé, MLSS déterminée par tests charge constante, puis deux maintiens ouverts jusqu'à épuisement à cette même intensité. Moyennes TTE 50,8 (SD 14,0) et 48,2 (SD 16,7) min ; différence V2−V1 −2,6 min (IC déclaré 95 % −7,8 à +2,6), CV 24,6 %. La [prévisualisation éditeur](https://www.researchgate.net/publication/309022450_Reliability_of_time-to-exhaustion_and_selected_psycho-physiological_variables_during_constant-load_cycling_at_the_maximal_lactate_steady-state) mentionne des IC à 90 % dans les légendes de tableaux ; non résolu pour ce chiffre précis. Faute de méthode IC confirmée au niveau des paires brutes, les reconstructions sont **conditionnelles** à un IC t apparié, non des erreurs individuelles effectivement lues. La sensibilité 90 % est ajoutée explicitement après observation de la divergence documentaire.

| Scénario de reconstruction | Biais persistance (V1−V2) | RMSE persistance | RMSE moyenne V1 (50,8 min) | Limites d'accord descriptives persistance |
|---|---:|---:|---:|---|
| IC 95 % (résumé) | +2,6 | 11,45 | 16,50 | −19,79 à +24,99 |
| IC 90 % (sensibilité) | +2,6 | 13,73 | 16,50 | −24,48 à +29,68 |

Le report du TTE mesuré précédemment est meilleur que la moyenne de la première visite dans les deux scénarios, mais l'erreur reconstruite reste >10 min (repère exploratoire déjà utilisé pour FTP20, non un seuil MLSS ou une norme). Cela justifie de conserver les mesures datées et de ne pas transformer une durée passée en durée maximale actuelle, même quand l'intensité de référence a été mesurée. Les valeurs sont des moments échantillonnaux ; elles ne donnent pas les erreurs, la couverture ou le nombre de sujets franchissant une marge individuelle. Aucun TTE→durabilité, aucune conclusion sur un autre protocole ou niveau. La différence de TTE entre deux jours n'est pas le déclin après une charge standardisée.

## Reproduction et suite

```sh
cd research/historical-physiology
python -B -m unittest -v test_inverse_threshold_tte_repeat
python -B inverse_threshold_tte_repeat.py
```

6/6 tests logiciels réussis, notamment identité FWL vérifiée contre régression inverse directe sur données fictives, cohérence des quatre lignes, rejets et mathématique des différences. NumPy 2.3.5, SciPy 1.17.0. Aucun fichier de données individuel ni transfert. Les tests ne valident pas la physiologie.

Sources repérées mais non acquises : étude récente de terrain Rummel, 3 décembre 2026, 105 amateurs et découplage FC/respiration (pas de données téléchargeables selon [notice](https://www.jsc-journal.com/index.php/JSC/article/view/1183)); ce proxy ne remplace ni perte de capacité mesurée, ni TTE. La cohorte du Plessis 2022 [CC0](https://ro.ecu.edu.au/datasets/115/) compare deux charges sévères de 2/4 min et sprints pré/post : question de fatigabilité aiguë, pas validation durabilité longue ni VLamax, cible distincte. Aucune nouvelle source historique/sprint-lactate admissible ni appréciation coach datée indépendante acquise. Prochaine recherche : jeu longitudinal contenant tous les prédicteurs avant un bilan sprint vérifié, et décisions de coaching évaluables à l'aveugle. Le dossier candidat reste fermé, aucune prescription, fusion, activation ou modification production.

## Extension de visibilité (préspécifiée avant modification de la démo)

Ajouter deux cartes agrégées clairement libellées, en dehors des exemples fictifs, avec lien vers ce rapport ; aucun changement du moteur de projection. VLamax : 182, RMSE apparent 0,126–0,127 ; TTE MLSS : 21, RMSE conditionnel 11,45/13,73. Rejouer le contrôle de l'étape 52 intégralement : 100/100 états aux deux largeurs, 16/16 tests unitaires, aucun débordement horizontal, aucune erreur JS, aucune requête HTTP(S). Vérifier que les cartes n'introduisent aucun poids ni décision. Cela reste une restitution de résultats secondaires, pas une validation par les tests.

**Résultat du contrôle** : 16/16 tests unitaires (démo + projection) réussis. Audit navigateur Chromium : 100/100 états (largeurs 390 et 1280 px), 0 requête HTTP(S), 0 erreur JavaScript, assertions de non-débordement et verrouillage réussies. Les deux cartes agrégées sont séparées des scénarios fictifs ; elles documentent une incertitude et ne donnent aucun score/poids de limiteur, aucune prescription. [Démo hors ligne](../research/historical-physiology/compass_tte_durability_demo.html), ajout au commit `46715ac98c80c9da925bd1b078d3bf9c0f29c0e1`. Les résultats ne changent pas le statut de candidature ni l'isolation en production (non déployée).
