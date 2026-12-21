# TFCL Signature — chronos natation 100/200m, résultat individuel exploratoire (21/12/2026)

**Signal nouveau positif pour performance, pas admission.** Sur 15 nageurs spécialistes sprint compétitifs en Pologne, le chrono 100m déjà disponible améliore la prédiction du 200m ultérieur par rapport au même 200m seul. Aucun besoin de faire un test supplémentaire ne peut être déduit de ce seul résultat. Pas de CSS, de vitesse aérobie, de G-Index ni de diagnostic métabolique.

## Sources et gel
Czuba M et al. (2017), [article](https://doi.org/10.1371/journal.pone.0180380) et [S2 Fig chronos](https://doi.org/10.1371/journal.pone.0180380.s002), [S2 Table GXT](https://doi.org/10.1371/journal.pone.0180380.s005), [S3 Table Wingate](https://doi.org/10.1371/journal.pone.0180380.s006), CC BY. Les PDF téléchargés depuis PLOS ont les empreintes exactes du [protocole](historical-physiology-czuba-swim-goal-fit-protocol.md) gelé **deb16ae69511191d7974a3e5dcaaef322e4d6057**, correction purement documentaire page s006 avant fit **723c450753fb205271e650e5b5db41b1cf9e490f**. Runner gelé **d221b4a89b4ad5ddc02e58abf274e784540106c4**. Pas de valeur individuelle, de clé ni de trace dans Git. Dates individuelles non publiées; ordre S1 → 31 jours → S2 explicitement décrit, chronométrage indépendant électronique 25m libre. H 8/C 7, sexes hommes uniquement, âges individuels non attestés (H moyenne 19,1; C 20,5), possibilité de mineurs, **aucune conclusion adulte-only**. Deux programmes de mésocycle, aucune causalité ni conseil interventionnel. Un centre.

15/15 clés uniques concordantes dans les 4 pages nécessaires, contrôles de valeurs et distances relatifs tous franchis. Vérification des quatre changements de moyennes à ±0,15 point: H 100/200 -2,08189/-1,79923%, C -1,05168/-0,85616%. N=15 retenus sur 16 entrants (1 abandon). LOAO par athlète sur les 15 paires, 14 autres pour chaque fit; aucune réutilisation de la cible réservée dans son propre ajustement. Cependant tous sujets d'un seul centre même étude et phase d'intervention, séparation externe temporelle/centre absente.

## Résultats agrégés
MAE, biais (prédit − mesuré), RMSE, erreur max (secondes) ; intervalle individuel nominal 90% modèle t; couverture et largeur médiane empiriques. Ne pas prendre intervalle B0 (résidus training corrigés du biais pour son centre) pour une calibration du point B0.

| Modèle | MAE | Biais | RMSE | Max | MAPE | ±1% | Couverture | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| B0 report 200m S1 | 1,623 | +1,623 | 1,729 | 2,500 | 1,381% | 5/15 | 15/15 | 2,290 s (1,911%) |
| B1 affine 200m S1 | 0,637 | +0,026 | 0,682 | 1,009 | 0,541% | 15/15 | 15/15 | 2,427 s (2,035%) |
| M1 + 100m S1 | **0,438** | +0,027 | 0,585 | 1,231 | 0,374% | 14/15 | 13/15 | 2,219 s (1,863%) |
| M2 + VO2max vélo | 0,495 | +0,016 | 0,610 | 1,217 | 0,422% | 14/15 | 13/15 | 2,351 s (2,014%) |
| M3 + Ppeak I bras Wingate | 0,460 | +0,021 | 0,591 | 1,147 | 0,392% | 15/15 | 13/15 | 2,323 s (1,946%) |
| M4 + delta lactate après double Wingate bras | 0,508 | +0,052 | 0,595 | 1,048 | 0,433% | 15/15 | 14/15 | 2,113 s (1,798%) |

M1 améliore MAE vs B0 de 73,02% et vs B1 de 31,30%; erreur absolue maximale **augmente** vs B1, 1 cas au-delà de ±1% contre 0, couverture baisse de 15 à 13. Exact IC95% binomial descriptif M1 ±1% 68,05–99,83%, couverture 59,54–98,34%, B1 15/15 78,20–100%; ces IC n'effacent pas la dépendance des folds LOAO. MAE M1 par groupe C 0,421 s / H 0,453 s contre B0 1,026 / 2,145 s. Les **7/7 conditions de tri exploratoire gelées** sont franchies, pas les gates de candidature; ni reproductibilité de test pur (intervention entre les mesures), ni validité externe ni incertitude individualisable garantie. Les contrôles intersport M2-4 n'apportent pas de gain MAE par rapport à M1 ; pas de transfert vélo/bras→natation, ni de conclusion d'absence universelle de valeur. 100m = chrono moyen, non vitesse maximale; 200m = chrono, non CSS; delta LA après deux sprints non VLamax.

### Conséquence coach
Valoriser des chronos historiques complets et comparables (distance, bassin, nage, départ/chronométrage, source, date) en observation, et garder 100m et 200m distincts. Aucune prédiction individuelle à ce stade. Ne pas imposer un bilan vélo/bras pour ce seul objectif; examiner les sources existantes en premier, un test complémentaire n'est justifiable qu'après une nécessité indépendante. Réplication sur nageurs adultes indépendants, dates et contexte documentés, autre centre, distances pertinentes pour triathlon, comparaison à CSS et ancre aérobie réellement natation; jugement coach indépendant préverrouillé. Un gain de prévision ne valide pas une décision de coaching.

## Reproduire
Python 3, numpy 2.3.5, scipy 1.17.0, pdftotext. Télécharger uniquement les 3 fichiers S2/S2/S3 listés (URLs officielles PLOS, `article/file?id=10.1371/journal.pone.0180380.s00N&type=supplementary`) dans dossier privé sous noms s002.pdf/s005.pdf/s006.pdf. Exécuter:
```sh
python research/historical-physiology/czuba_swim_goal_fit.py /chemin/prive
```
Deux exécutions identiques, SHA256 de l'agrégat 843d62461347a3062cddfc15dbe1cc3cf93fe808cbc877432063f37a52d36712, cache source altéré rejeté avant lecture. Aucune donnée individuelle n'est sortie. Aucun contact, aucune écriture Nolio, aucun stable/IA/DET/plans/zones/Brief externe ni activation. 

## Projection commune (protection technique distincte)
[Contrat gelé](historical-physiology-signature-swim-performance-protocol.md) 8144321d48c10091b266dbf9f2dfd519f40b0380. Module c1796a89d983fff5686ec8f0497a322620aa33dd, tests a3fea4342fa25028b71819d9bb905cd5b4628a51, replay 3e31ff2c8c65024b875cbbe1773ed298523bc9ec. Les chronos sont distincts par distance, bassin, nage, départ, chronométrage, source, date et dépendance de preuve. Le même objet local alimente les quatre vues, le CSS existant n'est pas recalculé. Aucun score ni extrapolation. Démo statique fictive [ici](../research/historical-physiology/signature_source_demo.html).
- Rejeu sur 30 chronos S1 authentiques de 15 dossiers, sans inventer de date de calendrier ni de départ : 15/15 revue de source, zéro scalaire, 15/15 CSS inchangé, 15/15 cohérence des quatre vues et verrous, zéro test automatique ou dispense. 2 sorties identiques, mauvais hash rejeté. Pas d'affichage de dossiers réels publics, ni preuve de décisions.
- 22 nouveaux tests sur les risques spécifiques natation, 363/363 tests ciblés au total sur fichiers locaux vérifiés identiques à la branche (20 fichiers mjs). `node --test research/historical-physiology/*.test.mjs` dans le sous-ensemble local des neuf suites ciblées, non suite complète du projet. `python research/historical-physiology/czuba_swim_review_replay.py /chemin/prive`. Démo mise à jour statiquement, pas encore audit navigateur de cette version, pas de vérification serveur ni environnement bêta indépendant.
