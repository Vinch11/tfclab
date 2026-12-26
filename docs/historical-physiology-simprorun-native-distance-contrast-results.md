# 26/12/2026 — G-Index natif CAP, contraste de performance 1 km / 3 km réservé

**Résultat négatif sur une dépendance de l'adéquation par distance.** Le profil issu du calcul TFCL existant n'améliore pas ici la prédiction du contraste intra-individuel de vitesse entre deux distances ultérieures. Aucun indice, seuil, zone souhaitable ou effet de l'ambition validé. Ce n'est pas une nouvelle cohorte, ni une validation physiologique.

[Protocole avant évaluation](../research/historical-physiology/simprorun_native_distance_contrast_protocol.md) d6a2d1f7 · [runner](../research/historical-physiology/simprorun_native_distance_contrast.py) de9ab993. [SimProRun Cologne](https://doi.org/10.3389/fphys.2026.1912310), CC BY 4.0, dépôt auteur d113606e; fichier primaire déjà local alldata.xlsx, SHA256 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135. 29 clés uniques, 20 complètes (16 endurance, 4 sprint), 9 exclues pour valeurs requises invalides/manquantes, aucun doublon. Hommes entraînés, âge individuel non attesté. Même cohorte ayant servi d'autres études; **nouvelle cible conjointe** Y=100 × (1 − v3000/v1000), en points de pourcentage (pp), TT semaine 3, tests labo et sprint 100m semaines 1–2. Les deux chronos exclusivement réservés; aucun 1km en entrée. Toutes valeurs Y non négatives, aucun filtre sur Y. Ni TTE ni durabilité, ni objectif déclaré. Rampe après sprint; pas d'historique libre strictement antérieur attesté.

A=vVO2max, R=MLSS/A, E=coût O2 à MLSS, S=vitesse moyenne 100m/A (pas vraie MSS ni ASR), H=taux sanguin calculé après sprint 100m (marqueur distinct, pas flux mesuré ou référence 15s compatible). G1=ratio et G2=ratio+Modèle C du moteur natif CAP stable 6921987f, estimateVLamaxCap puis computeVLamaxV2, estimation sans previous/facteurs; [adaptateur préexistant](../research/historical-physiology/simprorunNativeCapAdapter.mjs) blob 22fb3b715456b1a1ed510278b39d2da38314d295; 4 blobs exacts vérifiés. MLSS utilisée comme champ allure seuil uniquement en hypothèse de transport. Les G sont des transformations déterministes des entrées standard, non des preuves indépendantes.

## Résultats agrégés — séparation LOAO sur 20 athlètes, cible 1 km vs 3 km

| Modèle | MAE pp | RMSE pp | Biais pp | Max abs pp | ±3 pp | Couverture 80% interne | Largeur médiane pp |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 médiane | 3,605 | 4,564 | −0,888 | 10,814 | 12/20 | 16/20 | 13,015 |
| B1 A+R | 2,547 | 3,713 | −0,043 | 9,976 | 15/20 | 16/20 | 8,149 |
| B2 B1+E | 2,656 | 3,834 | −0,035 | 9,980 | 15/20 | 16/20 | 8,446 |
| B3 B2+S | 2,417 | 3,646 | +0,142 | 10,745 | 14/20 | 17/20 | 7,585 |
| M1 B1+G1 | 2,788 | 4,025 | −0,041 | 10,774 | 15/20 | 17/20 | 10,371 |
| M2 B2+G2 | 3,027 | 4,336 | −0,315 | 10,661 | 14/20 | 16/20 | 13,624 |
| M3 B3+G2 | 2,608 | 3,783 | +0,041 | 10,854 | 14/20 | 17/20 | 7,649 |
| M4 B3+H | 2,711 | 4,105 | +0,189 | 12,554 | 14/20 | 16/20 | 8,876 |
| M5 B3+H+G2 | 2,921 | 4,382 | +0,177 | 13,844 | 14/20 | 16/20 | 9,435 |

| Comparaison préfixée | Hausse d'erreur MAE | Améliorés strictement | Gain absolu pp, IC bootstrap 95% |
|---|---:|---:|---|
| M1 vs B1 | +9,48% | 7/20 | −0,241 [−0,442; −0,072] |
| M2 vs B2 | +13,96% | 10/20 | −0,371 [−1,005; −0,019] |
| M3 vs B3 | +7,89% | 10/20 | −0,191 [−0,412; −0,027] |
| M4 vs B3 | +12,19% | 7/20 | −0,295 [−0,521; −0,106] |
| M5 vs M4 | +7,74% | 3/20 | −0,210 [−0,375; −0,077] |
| M5 vs M3 | +12,03% | 8/20 | −0,314 [−0,662; −0,057] |

Chaque M passe seulement la couverture ponctuelle (1/6 critères exploratoires). Couvertures 16/20 ou 17/20, Wilson 95% 58,4–91,9% et 64,0–94,8%; largeur préfixée 6 pp échouée. Même B3 meilleur standard descriptivement ne satisfait pas tous les seuils (14/20 dans ±3 pp; largeur 7,585). Comparaisons descriptives additionnelles contre B3 : M1 +15,36%, M2 +25,26%, M5 +20,87% MAE. M3 sur le sous-groupe endurance (prédictions LOAO principales, sans nouveau fit) : MAE 2,100 vs B3 1,979 pp (+6,08%). Groupe sprint 4, métriques masquées. G1/G2 chacun 6/20 plages arithmétiques monobande; pas de référence ordinale pour la cible performance. IC bootstrap sur erreurs LOAO dépendantes = descriptif non confirmatoire. Aucun choix de modèle après les résultats.

## Conclusions et limites

L'ajout du profil natif ou du taux sanguin de sprint ne fournit pas de gain sur ce contraste; leur combinaison fait aussi moins bien. L'absence de gain ne réfute pas d'autres populations ou distances. La cible utilise des chronos et n'est pas une mesure de glycolyse; H spécifique au protocole. Les distances évaluées ne sont pas celles du référentiel TFCL actuel; ne pas relancer un tableau 5k/semi/marathon sur ces résultats. Aucun jugement humain indépendant, transfert par centre ou vraie répétabilité biologique. Aucun droit au diagnostic, zone ou prescription. Ne pas recalibrer sur Cologne. Prochaine action: paire ouverte distincte, native et compatible (historique antérieur, test glycolytique indépendant répété) et performance ultérieure avec ambition déclarée et revue indépendante.

## Reproduction

Récupérer hors Git uniquement la version officielle CC BY du tableur (empreinte ci-dessus), les quatre fichiers natifs vérifiés par l'adaptateur à la révision 6921987f. Node 24, Python numpy/openpyxl: python research/historical-physiology/simprorun_native_distance_contrast.py /local/alldata.xlsx research/historical-physiology/simprorunNativeCapAdapter.mjs /local/native. Deux exécutions identiques, SHA256 fa6824750571b705fe4d64b6fed05cc28e6213b1cff001bcc5881daa254da122. Compilation passée, mutations du fichier source et du blob natif rejetées (code non nul, stdout vide); aucune ligne individuelle émise ou versionnée. Ces tests vérifient seulement la reproductibilité du calcul et la provenance technique. Aucun changement stable/TFCL 2.1, Nolio, classement, zones, plans/séances, fusion, activation, envoi externe ou déploiement.
