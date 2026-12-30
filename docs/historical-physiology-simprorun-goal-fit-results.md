# SimProRun — épreuve CAP ultérieure et contraste sprint/aérobie, résultats (20/12/2026)

**Résultat primaire négatif, sensibilité endurance-only intéressante mais insuffisante.** Sur 20 coureurs entraînés, l'ajout du contraste vitesse moyenne 100m − vitesse à VO₂max augmente la MAE 3000 m de 10,24 % par rapport aux ancres aérobies seules. Sur la sensibilité préspécifiée des 16 coureurs d'endurance, il réduit la MAE de 24,27 %; n petit, intervalle non estimable sous la règle gelée, aucune sélection, validation ou prescription. Cette différence est une piste de réplication, pas une preuve d'interaction ni de catégories G-Index.

[Protocole avant évaluation](historical-physiology-simprorun-goal-fit-protocol.md) commit `941d012d35e31ee21948ddeda84f8083c1f630d6`, [runner initial gelé](../research/historical-physiology/simprorun_goal_fit.py) commit `73b2665858682cdf974fcab1cddf6347f0b6594b`. Correction sémantique du codage des groupes auteur, protocolée avant tout fit (commit `be39dd6b21d8038a939a4cc14a4e5484506c71d3`, runner `7baae8d6b1c42047287e374a0806a595cad4bea3`). Initialement 20 cas avec trois TT mais 0/20 labels reconnus sous l'ancien dictionnaire : arrêt sans calcul d'erreur ni fit. L'analyse auteur confirme exactement "sprint"/"endurance" ; rien d'autre modifié.

Sondermann et al. (2026), [article](https://doi.org/10.3389/fphys.2026.1912310), [données officielles CC BY 4.0, révision exacte](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142), 29 entrants, 20 hommes entraînés avec les 3 TT, 4 sprinteurs et 16 endurance ; 20/20 cas complets sur les 9 champs numériques gelés. Contrôles de cohérence vitesse, unités et contraste réussis. Fichier réel SHA256 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135, également Git blob vérifié. Colonne temps 100m = moyenne, non vitesse maximale radar. Rampe gazeuse après sprint et repos une heure : pas vVO₂max à frais au sens contrat TFCL; vMLSS de semaine 2, protocolé à interruptions pour prélèvement, pas CS. Sprint/lactate et rampe semaine 1, MLSS semaine 2, TT 1/2/3 km semaine 3 (ordre randomisé, aucun TT en prédicteur). G = taux d'accumulation sanguine lactate 100m, temps alactique interpolé, pas débit glycolytique musculaire mesuré. Aucune VLamax historique calibrée. Pas de donnée personnelle ni résultat individuel dans Git, pas de contact.

## Résultats primaires : temps 3000 m (s), 20 sujets

A = vitesse à VO₂max, L = vitesse MLSS, S = moyenne sprint 100m, C = S−A, G = taux d'accumulation sanguine sur ce sprint. I = moyenne train. LOAO : chaque athlète réservé en entier, mais les autres TT entrent en cibles d'apprentissage; un seul centre, pas de séparation temporelle inter-sujets. Intervalles jackknife+ internes alpha 0,05, hypothèses d'échangeabilité et symétrie, couverture descriptive (pas calibration externe). Les deux représentations M et S2 sont linéairement équivalentes; prédictions vérifiées égales à 10⁻⁸ s pour les 6 analyses. Ce n'est pas deux preuves indépendantes.

| Modèle | MAE | RMSE | Biais | LOA descriptives | Max abs. | ±30 s | Couverture | Largeur médiane/max |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| I moyenne | 39,851 | 46,731 | 0,000 | −93,97 / 93,97 | 88,201 | 7/20 | 19/20 | 175,88 / 184,47 |
| B1 A | 19,246 | 23,983 | +0,366 | −47,86 / 48,59 | 59,282 | 17/20 | 19/20 | 118,35 / 121,80 |
| B2 A+L | 16,858 | 20,216 | −1,320 | −41,89 / 39,25 | 54,360 | 18/20 | 19/20 | 108,17 / 124,64 |
| **M A+L+C** | **18,584** | **23,707** | −0,373 | −48,04 / 47,30 | 61,930 | **18/20** | **19/20** | **124,28 / 233,03** |
| S2 A+L+S | 18,584 | 23,707 | −0,373 | −48,04 / 47,30 | 61,930 | 18/20 | 19/20 | 124,28 / 233,03 |
| G2 A+L+G | 18,940 | 25,011 | +0,589 | −49,69 / 50,87 | 71,423 | 18/20 | 19/20 | 141,19 / 196,57 |
| Q A+C | 21,088 | 27,969 | +0,726 | −55,50 / 56,95 | 79,920 | 17/20 | 19/20 | 159,45 / 234,77 |

Le gain primaire B2−M est −1,7258 s (−10,237 %), donc erreur **+10,24 %**. 18/20 dans ±30 s (90 %, IC95 % exact descriptif 68,30–98,77 %), couverture 19/20 (95 %, IC 75,13–99,87 %), intervalle beaucoup trop large. Folds dépendants, mélange sprint/endurance, IC descriptifs.

| Critère primaire gelé | Constat | Tri |
|---|---|---|
| n ≥20 | 20 | satisfait |
| MAE ≤15 s | 18,584 | échoue |
| Gain absolu ≥3 s | −1,726 | échoue |
| Gain relatif ≥10 % | −10,24 % | échoue |
| Meilleur que B1 | 18,584 < 19,246 | satisfait |
| Meilleur que I | 18,584 < 39,851 | satisfait |
| ≥90 % dans ±30 s | 18/20 | satisfait |
| Couverture ≥90 % | 19/20 | satisfait |
| Largeur médiane ≤60 s | 124,28 | échoue |

**4/9 gates échouent.** G2 ne réduit pas non plus l'erreur primaire; aucune conclusion de validité sur G.

## Distances secondaires et sensibilité endurance, MAE (s)

| Population / distance | I | B1 | B2 | M | G2 | Q | Gain M vs B2 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 20 sujets, 1000 | 8,396 | 6,026 | 6,398 | 6,331 | 6,565 | 5,825 | +1,05 % |
| 20 sujets, 2000 | 20,489 | 12,384 | 11,955 | 12,375 | 13,108 | 13,499 | −3,51 % |
| 20 sujets, 3000 | 39,851 | 19,246 | 16,858 | 18,584 | 18,940 | 21,088 | −10,24 % |
| **16 endurance, 1000** | 9,136 | 5,379 | 5,709 | 6,054 | 6,645 | 5,293 | −6,05 % |
| **16 endurance, 2000** | 19,293 | 9,252 | 10,902 | 11,376 | 10,852 | 9,823 | −4,35 % |
| **16 endurance, 3000** | 33,269 | 15,531 | 17,117 | **12,963** | 14,237 | 11,401 | **+24,27 %** |

S2 identique à M partout (mêmes prédictions, pas seconde preuve). Pour M groupé aux 1000/2000, respect ±10/20 s = 17/20, 17/20 ; couverture 19/20 sur les deux ; largeur médiane 31,18/86,26 s, max 52,32/126,40 s. Pour M endurance-only aux 1000/2000/3000, respect marges 14/16, 14/16, 15/16 ; MAE 3000 12,963 vs 17,117 B2, gain 4,154 s ; biais −1,779 s, LOA −35,77 / 32,22 s, max 40,001 s, 15/16 (93,75 %, IC descriptif 69,77–99,84 %). Pas d'intervalle extrapolé pour n=16, conformément au protocole. Les autres métriques secondaires restent dans le JSON agrégé reproductible; aucune sélection ni gate secondaire. Le contraste change de comportement suivant composition/épreuve, ce qui justifie de répliquer par population plutôt qu'adopter un poids universel ; ce n'est pas une preuve que son effet diffère réellement, ni une norme endurance. Ne pas privilégier Q ou changer la baseline a posteriori. Le signal sanguin G2, lui aussi non validé, reste distinct.

## Reproduction et suite

Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Après acquisition licite du fichier exact, dossier privé hors Git :
```sh
python -m py_compile research/historical-physiology/simprorun_goal_fit.py
python research/historical-physiology/simprorun_goal_fit.py /chemin/prive/alldata.xlsx > /chemin/prive/result.json
python research/historical-physiology/simprorun_goal_fit.py /chemin/prive/alldata.xlsx > /chemin/prive/result2.json
cmp /chemin/prive/result.json /chemin/prive/result2.json
sha256sum /chemin/prive/result.json
```
Deux exécutions réelles agrégées identiques; SHA256 `8d7358c0b2e7ce519d178f4acc488832052e0a7366b6e66cc23b346dcff1f153`. Premier arrêt groupe non concordant conservé (SHA protocole). Aucun indicateur individuel ou identité exporté. Les vérifications logicielles ne valent pas validation physiologique.

**Prochaine action** : chercher une cohorte indépendante de coureurs d'endurance (notamment 3000/5000, ancrages distincts de performance antérieure, vrais MSS et vVO₂max à frais), geler avant acquisition/évaluation une réplication du contraste primaire chez ce périmètre, prévoir n suffisant pour largeur/couverture, vérifier absence de fuite et bénéfice décisionnel vs baseline avec avis indépendant. Prioriser ce signal prometteur *sans* le promouvoir sur le seul sous-groupe de 16. Ne pas transformer le contraste moyen 100m en ASR stricte. Ni profil prescriptif, ni Goal Fit/G-Index, ni VLamax longitudinale admis; aucun changement stable/Compass/Brief IA/IA/DET/zones/plans ou Nolio.
