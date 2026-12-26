# SimProRun — deux efforts et performance 2000 m réservée : résultats (21/12/2026)

**Signal de recherche sur réduction du testing, non validation CS/D′, non dispense.** [Protocole gelé avant analyse](historical-physiology-simprorun-cs-two-trial-protocol.md) (commit `8379ad117c2db278e42dbbff1bb60dfc61f213a8`), [runner isolé](../research/historical-physiology/simprorun_two_trial_screen.py) (commit `c5f03304d769d34d0e130bfba6ebe52b94bbf7df`). Aucun seuil modifié après lecture des résultats.

## Population et référence

Sondermann et al. 2026 ([DOI](https://doi.org/10.3389/fphys.2026.1912310), [données CC BY 4.0, révision auteur](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142)). Fichier `alldata.xlsx` SHA256 `6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135`. 29 participants, 20 triplets exploitables, tous hommes (16 endurance, 4 sprint); 9 incomplets, aucune imputation, 0 abstention parmi les 20. Déjà utilisée pour une question Goal Fit différente. Tests piste distincts randomisés la même semaine, l'ordre individuel n'est pas attesté : la référence est le **temps réalisé** de 2000 m masqué au calcul individuel, pas une échéance future, pas une mesure indépendante de CS. Le vrai protocole TFCL étudié récemment (3000/1500/1000) est différent.

## Résultat individuel agrégé, 2000 m

M : distance-temps deux points (1000/3000), B1 : allure constante 3000, B2 : moyenne des deux vitesses. Erreur = temps prédit moins observé, secondes. M n'ajuste aucun coefficient sur le chrono 2000 individuel.

| Méthode | MAE | RMSE | Biais | Limites d'accord descriptives | Max abs. | ±20 s | Couverture LOAO nominale 90% | Largeur médiane/max |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| M | 7,601 | 8,564 | +5,620 | −7,374 ; +18,614 | 18,385 | 20/20 | 18/20 | 28,320 / 28,320 |
| B1 | 20,105 | 22,660 | +20,105 | −0,914 ; +41,124 | 44,950 | 11/20 | 18/20 | 61,020 / 61,020 |
| B2 | 11,435 | 12,765 | −11,343 | −23,116 ; +0,429 | 22,404 | 17/20 | 18/20 | 40,113 / 40,113 |

IC binomiaux exacts descriptifs 95% pour ±20 s : M 83,16–100%, B1 31,53–76,94%, B2 62,11–96,79%. Couverture pour chaque méthode 90% (68,30–98,77% descriptif ; folds dépendants, donc pas une garantie). Sous-groupe endurance (n=16) : M MAE 6,596 s, 16/16 dans ±20 s; B1 16,816 s/11 sur 16; B2 10,574 s/14 sur 16. Pas d'intervalle de prédiction dans ce sous-groupe (n<20), pas de statistique sprint seul.

**8/8 critères exploratoires gelés atteints** : n=20 et 0 abstention; MAE ≤10 s; M meilleure que B1; gain M vs B2 de 3,834 s et 33,53% (seuils ≥2 s et ≥10%); 20/20 dans ±20 s, 18/20 couverts, largeur médiane 28,320 s ≤40 s. Le biais positif reste visible, aucune correction sur ces résultats.

## Comparaison mathématique de fits avec efforts partagés

| Attribut (2 points moins 3 points OLS) | MAE | Biais | Limites d'accord | Max abs. |
|---|---:|---:|---|---:|
| Pente, km/h | 0,007881 | +0,007881 | −0,005594 ; +0,021356 | 0,026101 |
| Intercept, m | 12,231 | −9,107 | −29,739 ; +11,525 | 27,567 |

0 intercept négatif et 0 pente non positive sur les 20 fits trois points. **Deux efforts sur trois sont communs**, et le troisième est intermédiaire : la proximité de pente découle largement de la structure géométrique de cet ajustement. Ce n'est pas une validation indépendante de CS, D′, capacité aérobie, DQI ni une mesure de répétabilité. Un modèle à deux points ne dispose pas de résidu d'ajustement permettant de vérifier sa qualité interne. Ce contraste n'évalue pas non plus une extrapolation (distance hors des deux ancres), ni le protocole TFCL exact. Aucun diagnostic ou rang physiologique ne découle du résultat.

## Reproduction et confidentialité

En environnement Python avec openpyxl, scipy et numpy, à partir de la révision du runner ci-dessus et du fichier auteur vérifié localement, exécuter :

```sh
python -m py_compile research/historical-physiology/simprorun_two_trial_screen.py
python research/historical-physiology/simprorun_two_trial_screen.py /chemin/prive/alldata.xlsx > /chemin/prive/two_trial.json
sha256sum /chemin/prive/two_trial.json
```

Remplacer les chemins par ceux de l'archive autorisée et de la sortie locale hors Git. Compilation vérifiée, deux exécutions identiques (SHA256 du JSON agrégé `9e7fc76d8c02933819fb285f588917824262d34e6e9096c97836ee8bdd2edae0`), empreinte erronée rejetée. Aucun identifiant, chrono individuel, fichier source, jugement de coach ni donnée Nolio brute dans Git. Ce résultat est une analyse réelle secondaire, pas un test logiciel faisant office de preuve.

## Conséquence pour Signature

Le signal quantifié justifie **de tester** un protocole réduit sur un autre centre/athlètes, avec essais répétés, horodatage strict et référence indépendante compatible. Il ne justifie pas de sauter le troisième effort, de reconstruire les rôles manquants d'un test Nolio, de modifier les zones, ou de transférer une estimation au Brief. Pour le protocole 1000/2000/3000 identique, les seuils exploratoires ci-dessus restent gelés; le protocole TFCL 3000/1500/1000 requiert un préenregistrement séparé (pas de réutilisation post hoc des seuils). Évaluer alors erreur, couverture et largeur hors centre/temps, répétabilité des références et de l'estimation, et coût décisionnel réel (tests inutilement demandés/dispensés, erreur, abstention) avec appréciation indépendante datée et aveugle. Pas d'avis humain disponible. VLamax longitudinale, ASR/APR, Goal Fit prospectif et axes du Compass restent ouverts. Aucune admission, aucun changement de porte scientifique, production, Compass/Brief externe, IA/DET, planning ou Nolio.
