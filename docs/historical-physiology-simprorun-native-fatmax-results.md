# 26/12/2026 — FatMax inverse natif : fermeture numérique ≠ exactitude glycolytique

**Résultat négatif individuel exploratoire**, essentiel au choix du candidat G-Index issu des calculs TFCL existants. [Protocole avant évaluation](../research/historical-physiology/simprorun_native_fatmax_protocol.md) commit 06e93c45; [adaptateur](../research/historical-physiology/simprorunNativeFatmaxAdapter.mjs) fb32fa43; [runner](../research/historical-physiology/simprorun_native_fatmax.py) 3fdc84ad. Reprise 7ea02b43. Stable exact 6921987f; inverse FatMax du modèle Mader natif inchangé, pas nécessairement utilisé dans le wrapper CAP ni qualifié CAP. L'hypothèse n'avait pas été évaluée dans le registre ; ne pas assimiler FatMax à MLSS/OBLA ou au précédent ablatif VO₂-MLSS.

## Données et chronologie
Sondermann et al. [article](https://doi.org/10.3389/fphys.2026.1912310), [données auteurs CC BY 4.0](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142), alldata.xlsx et dictionnaire empreintes au protocole. 29 entrants, 28 complets (22 endurance, 6 sprint, hommes entraînés Cologne, âge individuel non attesté), 0 clé dupliquée, 1 champ manquant/invalide exclu, aucune incohérence fraction >0,01. Séance antérieure : paliers avec gaz, MFO estimée par ajustement polynomial, vitesse et VO₂ à FatMax. Référence séparée : taux lactaté sanguin calculé sur sprint 100 m, durée alactique estimée, non flux glycolytique et non protocole 15 s TFCL. Rampe VO₂max **postérieure** au sprint : le pourcentage utilisé par l'inverse natif n'est donc pas historique. A0–A2 n'emploient que les entrées gazeuses/mécaniques de la séance précédente ; c'est un essai prospectif à l'échelle de deux visites contrôlées, pas un historique libre ni une validation indépendante (même centre/cohorte, sélection des complets). Pas de contrôle répété alimentation, jeûne, état de fatigue ou reproductibilité de FatMax. Pas de nouvelle population ni d'échantillon indépendant du programme.

## Résultat quantifié — G, marqueur sanguin calculé, unités nominales mmol/L/s
Toutes les méthodes mêmes 28 individus. OLS et médiane entraînées LOAO, intervalles empiriques 80 % résidus LOAO imbriqués (pas IC calibrés externes). Natif sans ajustement ; marge heuristique estimation, non IC. Les discordances numériques ne sont **pas** des erreurs de VLamax compatible.

| Méthode | MAE | RMSE | Biais | Max abs | ±0,10 | Couvert | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|---:|
| Inverse FatMax natif + V2 CAP | 0,421 | 0,450 | −0,421 | 0,720 | 0/28 | **0/28** | 0,120 |
| B0 médiane | 0,137 | 0,180 | −0,000 | 0,479 | 13/28 | 23/28 | 0,530 |
| B1 fraction FatMax | 0,149 | 0,177 | −0,004 | 0,391 | 11/28 | 23/28 | 0,473 |
| B2 fraction + VO₂max | 0,124 | 0,146 | −0,002 | 0,307 | 13/28 | 22/28 | 0,406 |
| A0 vFatMax antérieure | 0,113 | 0,133 | −0,003 | 0,249 | 12/28 | 22/28 | 0,382 |
| A1 A0 + MFO/kg | 0,117 | 0,137 | −0,004 | 0,249 | 11/28 | 23/28 | 0,390 |
| A2 A1 + VO₂ à FatMax | 0,121 | 0,141 | −0,001 | 0,233 | 11/28 | 23/28 | 0,406 |

Natif vs meilleure baseline B2 : MAE +240,13 % (gain −240,13 %, IC bootstrap apparié 95 % −362,27 à −162,16 %), 2/28 améliorés (7,1 %). Couverture 0/28 IC95 Wilson 0–12,1 %, échec seuil 80 %. **Fermeture de l'équation** : 28/28 sorties brutes retrouvent FatMax à <2 points de %VO₂max (MAE 0,686 pp, aucune borne), 26/28 après le traitement CAP (MAE 0,842 pp) ; MAE brute vs G = 0,423. Donc simple convergence numérique ne garantit ni validité du modèle ni transfert des contraintes au marqueur sanguin. 

Secondaire strictement antérieur : A0 vs B0 +17,42 % de gain MAE, mais 16/28 améliorés (57,1 %, <70 %), IC bootstrap −19,52 à +40,51 % ; couverture 22/28 (78,6 %, IC95 Wilson 60,5–89,8), largeur 0,382. Ajouter MFO/kg (A1) dégrade MAE −3,66 % vs A0, 1/28 amélioré ; ajouter aussi VO₂ à FatMax (A2) −7,09 %, 14/28 améliorés. A1 et A2 couvrent 23/28 (82,1 %, IC95 Wilson 64,4–92,1) mais avec largeur 0,390/0,406. Aucun signal additionnel ne remplit les critères prégelés. A0 ne remplace ni ASR/APR ni les facteurs stables ; marqueur mécanique issu d'un test non invasif, **pas** G-Index admis et pas une raison d'imposer un test FatMax aux clients.

## Catégories historiques CAP (seulement comparaison arithmétique)
Seuils historiques .30/.40/.50/.60 ; lignes G, colonnes point natif, ordre croissant. Distribution G déséquilibrée (0/0/3/4/21). Pas de véritables classes biologiques établies.

| G \\ point | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| 1 | 0 | 0 | 0 | 0 | 0 |
| 2 | 0 | 0 | 0 | 0 | 0 |
| 3 | 2 | 1 | 0 | 0 | 0 |
| 4 | 1 | 3 | 0 | 0 | 0 |
| 5 | 11 | 7 | 3 | 0 | 0 |

0/28 exact, 1/28 adjacent, 27/28 non adjacents. 22/28 plages traversent une classe → indéterminé ; 6/28 stables, **6/6 non adjacentes**, 0/6 exactes. La stabilité arithmétique de la plage ne protège donc pas d'une discordance sévère de protocole/modèle. Ne pas recaler les classes sur cette cohorte, ni attribuer un profil vrai à partir de G seul. Critères d'admission inchangés.

## Reproduction et sûreté
Depuis un checkout recherche, avec Node 24.24.0, Python 3 + numpy/openpyxl et sources natives épinglées hors production :
```sh
python research/historical-physiology/simprorun_native_fatmax.py /chemin/donnees-officielles /chemin/native-stable > agrégats.json
```
Sources natives vérifiées par hash Git, fichiers données/dictionnaire SHA256. Compilation Python et syntaxe Node OK. Deux exécutions identiques octet pour octet, sortie agrégée SHA256 1a9c3e7dac1db758f069d9c8ec9023cfc00dfe49fe4be11b275b2b7d1f34b9e6 ; rejet d'alldata et source native altérés, sans sortie. IPC local uniquement; aucun identifiant, ligne ou valeur individuelle en Git. IC Wilson et bootstrap secondaire descriptifs ; meilleur B2 identifié pour le rapport sur les trois comparateurs gelés, non choisi pour modification du modèle.

## Décision de recherche
Ne pas utiliser ce chemin inverse comme profil glycolytique ni comme preuve independent de l'objectif, même si sa boucle converge. Aucun changement de code production, aucun score ou seuil nouveau, classe, zone souhaitable, écart signé, ambition ou prescription admis. Cette comparaison ne réfute pas tout modèle FatMax dans tout sport, ni ne prouve l'impossibilité du G-Index; elle écarte ce raccourci sur ce protocole et ne valide pas les baselines. Ne pas répéter ces données/variables sous un autre nom. Nouvelle piste Welburn et al. [DOI](https://doi.org/10.1007/s00421-025-05912-0) (cyclistes, données individuelles sur demande uniquement selon article) non admissible ouvertement, aucune demande. Prochaine action conditionnelle : accéder licitement à une nouvelle cohorte avec entrées natives antérieures exactes et référence sprint/lactate indépendante compatible répétée, évaluer classes conditionnelles et validité temporelle/externe, puis performance réservée sport/distance/ambition et appréciation coach indépendante. Aucun contact, aucune modification Nolio ni stable, classement, zones, plans, séances, transfert, fusion, activation, intégration ou déploiement.
