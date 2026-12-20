# Train2Adapt — prospective rétrospective, contraste sprint/aérobie et 4 km vélo (20/12/2026)

**Gain incrémental négligeable pour le contraste étudié, 4 critères exploratoires sur 9 échouent. Aucun G-Index ou Goal Fit admis.** Nouvelle cohorte indépendante du dossier TFCL, 27 cyclistes récréatifs compléteurs sur 34 entrants, avant/après 12 semaines, un centre (Amsterdam), adultes hommes/femmes.

[Protocole avant évaluation](historical-physiology-train2adapt-goal-fit-protocol.md), commit `2bda14bcfa1350266879b761ebfed86e5189e9a6` ; [runner gelé](../research/historical-physiology/train2adapt_goal_fit.py), commit `1a528b7ffeae0e12d8a85664b260385375ccd425`. Vos et al. (2025), [article](https://doi.org/10.1080/08839514.2025.2565167), [archive CC BY 4.0](https://doi.org/10.5281/zenodo.15115940), [fichiers miroir auteur révision exacte](https://github.com/Luukings/Train2Adapt/tree/e9eabd799ce5fd34fa7aaecacceb77b02491ffd1/data). Droits publics confirmés par DataCite (CC BY 4.0). Fichiers réels acquis depuis le dépôt auteur indiqué dans le papier (Zenodo API 403); Git blobs et SHA256 vérifiés avant évaluation.

## Qualité des données

27/27 correspondances bijectives, 6 champs numériques autorisés complets, 27/27 admissibles. Contrôles d'unités préspecifiés réussis : TT pré moyen 4,0854 W/kg contre 4,09 publié, Wingate pré 12,8316 W/kg contre 12,83 ; ordre de grandeur brut de Maxtest_PO_VO2max compatible W (contrôle, pas certification de méthode). Aucune mesure individuelle, code ni variable de santé exportée.

T = puissance relative du TT 4 km pré, A = champ puissance à VO₂max pré/masse, S = pic Wingate pré/masse, R = S/A. Y = puissance relative du TT 4 km après 12 semaines. Sprint = pic moyen 1 s dans un vrai Wingate 30 s supervisé (Monark), et non record libre 1 s. La rampe gazeuse et le TT sont sur Lode, la procédure ne démontre ni répétition du sprint maximal ni concordance des appareils, ni définition exacte du champ MAP relatif à la fenêtre gazeuse. Contrat ASR/APR TFCL strict non satisfait. R est un contraste mécanique de ce protocole, pas un score ni une mesure de glycolyse. TT = épreuve à résistance définie en référence à puissance à VO₂max; dépendance partielle de protocole, pas de performance en course libre ou d'ambition déclarée.

## Résultats agrégés (W/kg)

Leave-one-athlete-out imbriqué, 27 sujets chacun réservé en entier, modèles identiques en structure d'évaluation. Les autres sujets' post entrent comme cibles d'apprentissage; pas de séparation externe par calendrier ou centre. Intervalles jackknife+ internes, alpha 0,05, sous échangeabilité et symétrie; couverture empirique sur 27, non intervalle externe. Erreurs = prédiction − mesure.

| Modèle | MAE | RMSE | Biais | LOA descriptives | Max abs. | ±0,30 | Couverture | Largeur médiane/max |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| I : T report | 0,14094 | 0,19107 | −0,07630 | −0,4262 / 0,2736 | 0,64377 | 24/27 | 26/27 | 1,28754 / 1,28754 |
| B1 : T affine | 0,13728 | 0,18697 | +0,00122 | −0,3722 / 0,3747 | 0,58573 | 25/27 | 26/27 | 1,17100 / 1,19537 |
| B2 : T+A | 0,13789 | 0,17732 | −0,00230 | −0,3564 / 0,3518 | 0,48914 | 24/27 | 26/27 | 0,97516 / 1,14287 |
| **M : T+A+R** | **0,13593** | **0,18123** | −0,00056 | −0,3625 / 0,3614 | 0,49119 | **24/27** | **26/27** | **0,97986 / 1,15664** |
| S2 : T+A+S | 0,13325 | 0,18005 | −0,00041 | −0,3600 / 0,3592 | 0,49284 | 24/27 | 26/27 | 0,98323 / 1,17477 |
| Q : A+R (sans T) | 0,19028 | 0,21703 | +0,00146 | −0,4320 / 0,4349 | 0,43828 | 23/27 | 26/27 | 0,87464 / 0,99007 |
| L : A affine | 0,18169 | 0,21236 | +0,00047 | −0,4237 / 0,4246 | 0,43084 | 22/27 | 26/27 | 0,86105 / 0,94091 |

Gain M vs B2 = 0,001958 W/kg, **+1,42 %**. À 77,66 kg (masse moyenne publiée), ce gain d'erreur est ~0,15 W à titre illustratif, pas un ajustement de puissance prescrit. L'intervalle M est médian ~0,98 W/kg de largeur totale (~76 W à masse moyenne illustrative) contre marge exploratoire 0,60. 24/27 dans ±0,30 (88,89 %, IC95 % exact descriptif 70,84–97,65 %), couverture 26/27 (96,30 %, IC 81,03–99,91 %). Les folds partagent l'apprentissage, les groupes d'intervention peuvent rompre l'échangeabilité; les IC sont descriptifs, pas preuve confirmatoire.

| Critère primaire gelé | Constat | Tri |
|---|---|---|
| n ≥22 | 27 | satisfait |
| MAE ≤0,15 W/kg | 0,13593 | satisfait |
| Gain absolu ≥0,03 W/kg | 0,001958 | échoue |
| Gain relatif ≥10 % | 1,42 % | échoue |
| Meilleur que B1 | 0,13593 < 0,13728 | satisfait |
| Meilleur que I | 0,13593 < 0,14094 | satisfait |
| ≥90 % dans ±0,30 | 24/27 = 88,89 % | échoue |
| Couverture ≥90 % | 26/27 | satisfait |
| Largeur médiane ≤0,60 | 0,97986 | échoue |

**4/9 critères échouent**, dont les deux critères d'apport incrémental. S2 est une ablation (pas de sélection a posteriori) et ne résout pas la largeur. Sans test antérieur, ajouter R à A augmente la MAE (Q 0,19028 vs L 0,18169). Le test antérieur T est une baseline forte; rien ne justifie d'ajouter le contraste de ce protocole pour cette projection, ou de demander un Wingate spécifiquement pour cette décision. L'observation séparée du sprint peut conserver d'autres intérêts; ce résultat ne démontre pas son inutilité générale. Pas de prescription, pas de catégories de profil, pas de changement du classement actuel ou du Brief. Ne pas réentraîner sur cette cohorte en changeant les critères jusqu'au passage.

## Reproduction

Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, pandas 2.2.3, rdata 1.1.0, xarray 2026.12.0. Dans un environnement autorisé, isolé, fichiers source non versionnés :
```sh
python -m py_compile research/historical-physiology/train2adapt_goal_fit.py
python research/historical-physiology/train2adapt_goal_fit.py /chemin/prive/Pre_dataframe.RData /chemin/prive/Post_dataframe.RData > /chemin/prive/result.json
python research/historical-physiology/train2adapt_goal_fit.py /chemin/prive/Pre_dataframe.RData /chemin/prive/Post_dataframe.RData > /chemin/prive/result2.json
cmp /chemin/prive/result.json /chemin/prive/result2.json
sha256sum /chemin/prive/result.json
```
Deux exécutions réelles agrégées et strictement identiques, SHA256 sortie `cc466eadaa95fee090a73ae75a933524f45f662f21cba49a7512773c36e5e98a`. Aucune donnée individuelle dans Git. Compilation réussie, pas de test logiciel invoqué comme validation physiologique.

## Suites

Nouvelle preuve négative sur l'apport incrémental d'un contraste mécanique en vélo récréatif 4 km contrôlé, différente de Hyttel (Wmax après charge). Aucun transfert Nolio, course longue ou CAP. Rechercher un protocole vrai ASR/APR (sprint répété et validé, rampe indépendante comparable), puis une épreuve ultérieure plus représentative de l'objectif, avec une cohorte externe et une revue indépendante des décisions. Ne pas bloquer le parcours descriptif lorsque ses propres conditions sont satisfaites. VLamax longitudinale indépendante et revue humaine aveugle restent ouvertes, périmètre et verrous inchangés.
