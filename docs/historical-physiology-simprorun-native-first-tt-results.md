# G-Index CAP natif — première réponse lactatée TT selon l'ordre individuel (26/12/2026)

**Nouvelle épreuve individuelle avec pièce d'ordre réellement acquise, résultat négatif.** La transformation native CAP ratio seule / ratio+économie n'améliore pas la prédiction du delta sanguin après le premier TT déclaré, séparé du laboratoire antérieur. 19 cas; l'ajout du candidat le plus riche augmente la MAE de 25,67 % par rapport aux mêmes variables standard. Le volet record 1 km réellement antérieur à un autre TT atteint 14 cas seulement, sous le seuil gelé de 16 : aucun modèle évalué dans ce volet. Aucune admission, ni équivalence à une glycolyse mesurée, ni conclusion prescriptive.

## Source, gel et chronologie

- [Gel préalable](../research/historical-physiology/simprorun_native_first_tt_protocol.md) `5aaccb012dcda3727d8583eedd1443610f8d2c60`, [addendum schéma/empreintes avant valeurs](https://github.com/Vinch11/tfclab/commit/e433119749be5b4f46ab66330c0d0c9c498218f9), [runner](../research/historical-physiology/simprorun_native_first_tt.py) `cf7b4178aaddead88913e092b453e57f5cd6524c`, tous gelés avant évaluation. Adaptateurs exacts déjà gelés `simprorunNativeCapAdapter.mjs` f0839b6b et `simprorunNativeRecordsAdapter.mjs` 4e16bef6, source stable 6921987f (blobs vérifiés). Aucun développement stable.
- [Article Sondermann](https://pmc.ncbi.nlm.nih.gov/articles/PMC13735571/), [dépôt auteurs, révision fixe, README licence CC BY 4.0](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142), [dossier data](https://github.com/yannickmaxschwarz/SimProRun/blob/d113606e8b93412146da068b8c435ea7081f6142/data/README.md) décrit explicitement `tt_order.xlsx` comme ordre des contre-la-montre. Nouveau fichier obtenu via API GitHub officielle, 9272 octets, blob 594a5d6d978099009f3cd7c091b643b5175569f2, SHA256 d382901d356760bdb3f5eb2767063c2bbf4a5b9d938a2373794cdb865e5d7e85. Deux originaux antérieurs récupérés par la même source : `alldata.xlsx` SHA256 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135, `lactate/tt.xlsx` SHA256 5bb3a6a128a1bdb2583aa8349906e263fc4692d1aeae04fa177a2c7c26a499e6, tous conformes. Aucun fichier de participants/rapport individuel acquis, aucun brut/ID exporté.
- 29 entrants, 29 lignes d'ordre, 62 lignes lactate TT, clés uniques, 19 ordres de visites univoques (permutation 1/2/3), 10 exclus sans ordre admissible. **19/29** premiers TT admissibles : 11×1000 m, 3×2000 m, 5×3000 m; 15 endurance et 4 sprint (hommes entraînés, âge individuel non attesté). Pas de remplacement par le TT suivant si manque; aucun filtre sur amplitude de réponse. Ordre déclaré, pas horodatage réalisé vérifié. Les méthodes décrivent les TT sur piste en semaine 3, randomisés, après laboratoire semaines 1–2. La sélection du premier TT exclut le TT précédent dans cette séquence, pas nécessairement toute fatigue préalable ou activité libre. Nouvelle question par rapport à l'ancien [fit lactate TT sur les 3 distances séparément](historical-physiology-simprorun-tt-lactate-results.md) et à [l'essai natif sur lactate 100 m, dans l'ordre inverse](historical-physiology-simprorun-native-g-index-results.md). Même source, agrégats antérieurs connus : exploration secondaire, pas réplication externe ni test vierge. 
- Entrées : A vitesse à VO₂max rampe après sprint et repos une heure, L MLSS expérimentale, R=L/A, E économie gazeuse au MLSS, S vitesse moyenne 100 m (pas MSS), D distance prescrite du premier TT, indicatrices 2000/3000. L→paceThresholdSecPerKm = adaptation de recherche, pas équivalence validée à LT2/CS/allure seuil. G1/G2 points natifs ratio seul / ratio+Modèle C, `estimateVLamaxCap` puis `computeVLamaxV2` sans précédent/facteurs; pas appel complet wrapper asOf (dates non attestées). Modèle C actif 19/19. Y=max lactate post TT 0/3/6 min − PRE, mmol/L, effort distinct. Y non disponible en entrée, pas de chrono TT cible ni de lactate de sprint en prédicteurs, pas de référence glycolytique pure : pacing/durée/transport/clairance et effort différent d'un sprint 15 s.

## Résultat primaire : 19 paires, une par personne

B0 médiane d'apprentissage; B1 D; B2 D+A+R; B3 D+A+R+E; B4 D+S+A. M1 B2+G1; M2 B3+G2; C1 D+G1, C2 D+G2 compression descriptive. OLS intercept standardisation train seulement, LOAO par personne, intervalle symétrique descriptif 80% via résidus LOAO imbriqués du train; aucun ajustement du G natif. Aucun résultat sélectionné après fit, comparaison à l'ablation propre et meilleur B0–B4 à couverture complète. Écarts et largeur en mmol/L de **lactatémie TT**, pas erreur G dans son unité historique.

| Modèle | MAE | RMSE | Biais | Max abs. | ±1 /19 | Couverture /19 | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 2,288 | 2,801 | −0,481 | 6,015 | 4 | 16 | 7,160 |
| B1 | 2,186 | 2,520 | 0,000 | 4,736 | 2 | 17 | 7,644 |
| B2 | 2,145 | 2,624 | +0,085 | 5,437 | 5 | 16 | 7,419 |
| **B3** | **1,727** | **2,257** | +0,111 | 5,484 | 7 | 16 | 7,734 |
| B4 | 2,216 | 2,702 | +0,121 | 5,448 | 6 | 15 | 8,881 |
| **M1** | 2,479 | 3,014 | −0,054 | 5,790 | 5 | 16 | 10,334 |
| **M2** | 2,171 | 2,894 | −0,258 | 8,029 | 6 | 16 | 7,600 |
| C1 | 2,085 | 2,524 | +0,047 | 5,067 | 6 | 15 | 7,748 |
| C2 | 2,174 | 2,595 | +0,037 | 5,352 | 5 | 15 | 7,876 |

M1 vs B2 erreur +15,59 %, 8/19 améliorés, IC95% bootstrap descriptif gain absolu [−0,863 ; −0,006] ; vs B3 +43,54 %, 7/19 améliorés, IC [−1,506 ; −0,063]. M2 vs B3 erreur +25,67 %, 9/19 améliorés, IC [−1,361 ; +0,147]. Aucun gain; M1/M2 passent **2/7** critères seulement (couverture numérique, aucune abstention du fit); tolérance M2 6/19 (31,6%, IC95% exact descriptif 12,6–56,6%) et couverture 16/19 (84,2%, IC95% 60,4–96,6%) mais largeur 7,60 (>2). Les intervalles en lactate TT ne sont pas ceux du G-Index (les deux n'ont pas la même cible). Toutes les variantes échouent à la MAE ≤1. Les compressions C1/C2 ne battent pas B3. B3 n'est pas admis : résultat comparatif interne, couverture trop large, pas de validation externe. 
Disposition native G1 et G2 : 6/19 bandes arithmétiques déterminées, 13/19 indéterminées chacune. **Aucune classe de référence**, pas d'ordinalité physiologique à partir de lactate TT, ni erreur de classification par seuils historiques. Ne pas traiter les 6 comme diagnostics. 
Sous-groupes par distance, résultats descriptifs des mêmes prédictions externes au pli (non nouveaux fits) :

| Première distance | n | MAE B3 | MAE M1 | MAE M2 | Couverture B3/M1/M2 |
|---|---:|---:|---:|---:|---|
| 1000 | 11 | 2,387 | 2,569 | 2,303 | 8/9/9 sur 11 |
| 2000 | 3 | — | — | — | — |
| 3000 | 5 | 0,751 | 2,307 | 2,548 | 5/4/4 sur 5 |

Pas de sélection du petit gain M2 à 1000 (analyse descriptive secondaire, échec principal). Erreurs sous n<5 masquées. Groupe sport endurance→sprint : 4/4 calculés mais effectif <5, erreur agrégée masquée; direction inverse 15/15 abstentions, train 4<8. Pas de preuve de transfert.

## Volet conditionnel : 1 km en amont d'un autre TT

19 permutations admissibles, 4 ont le 1 km en dernier (exclus, pas de fuite), 15 avec 1 km antérieur au TT suivant; 1 réponse lactatée suivante invalide/manquante. **14/29** candidats complets, 8 TT 2 km, 6 TT 3 km; seuil n≥16 gelé, aucun appel de l'adaptateur M3 ni fit, pas de MAE/couverture. Ce résultat réduit un verrou documentaire (ordre individuel déclaré), mais ne valide ni le record ni sa fusion. Ne pas abaisser n ni prendre le troisième TT si le suivant manque. Ne pas réactiver M3, branche actuelle unifiée prioritaire au rendu. 

## Reproduction et conclusion

Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5, Node 24.24.0; deux sorties identiques SHA256 a71b63d6234367948d9eeb3d6bbd6886fdfe20e16b9477fb4c3cd696da12e89f. Compilation Python et syntaxe des deux adaptateurs OK; ordre XLSX altéré et blob natif CAP altéré refusés sans résultat. Exécution du runner commité, aucun paramètre ajusté après résultat; dossier original privé et fichiers natifs vérifiés :
```sh
python -m py_compile research/historical-physiology/simprorun_native_first_tt.py
python research/historical-physiology/simprorun_native_first_tt.py /prive/data /prive/native > /prive/result.json
```
Le candidat n'apporte pas de bénéfice de prédiction de cette réponse **distincte et ultérieure** avec les transformations CAP actuelles. Ne pas ajouter G1/G2 comme preuve indépendante aux facteurs R/économie, qui en sont la source. Même un gain n'aurait pas démontré le construit glycolytique ni une zone cible; pas de vrai sprint CAP de 15 s, pas de référence répétée, de centre externe, d'ambition déclarée ni de revue coach datée. Les critères scientifiques d'admission restent gelés. Priorité à une nouvelle cohorte ouverte avec vrai sprint court et référence lactate distincte compatible, ancre indépendante, historique antérieur, puis performances et décisions réservées; **ne pas répéter les tests de cette cohorte sans hypothèse réellement nouvelle**. G-Index non admis, VLamax compatible distincte, aucun autre facteur TFCL 2.1 modifié, aucun stable/Compass/Brief, zones/plans/séances/classement, Nolio, envoi externe, contact, fusion, activation ou déploiement.
