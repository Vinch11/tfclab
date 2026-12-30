# G-Index — Tortu 2024 : échec d'admissibilité de la source corrigée (21/12/2026)

[Protocole avant ZIP](historical-physiology-tortu-g-index-protocol.md) ed3487b15d9bc3a7d0b8592e65a9c8c07f9b3b8f ; addendum structurel avant évaluation 74beb407b9fe50317bfe02eff3b86c6a93102223 ; [runner](../research/historical-physiology/tortu_lab_transfer.py) 0db7d976a37eea79c51371f3fce589b46212d5c2. Tortu E et al., [article](https://doi.org/10.1371/journal.pone.0303888), [correction](https://doi.org/10.1371/journal.pone.0306361), PMC11210755.1 CC BY. Archive officielle corrigée S1 : MD5 48a199a75b940d9fe337d38fe3f0ee8b et SHA256 1bcbd3c6217c6b05a185327d74840889760aef91d656379683e9ae19968945de. 33 sportifs de combat entraînés, laboratoire cycle, 30 s unique / 3×10 s séparés de 30 s, GXT indépendant. Part glycolytique estimée à partir de lactate (équivalence O2) et autres composantes énergétiques, pas un flux direct. Conditions randomisées, pas d'ordre vérifié par athlète ni historique libre.

## Résultat réel du crible gelé
| Contrôle | Résultat |
|---|---:|
| A : clés anthropométrie/ancre aérobie | 33 |
| C : feuilles énergétiques distinctes, clés identiques à A | 33 |
| B : efforts mécaniques (42×30 s et 108×10 s) | 150 |
| B : identifiants individuels explicites vers A/C | 0 |
| A : bande d'âge 16–18 incompatible avec certitude d'adulte | 3 exclus par prudence |
| Adultes certains (19+) | 30 |
| C : cohérence interne des deux tables énergétiques selon critères | 30/30 |
| A : VO2 absolue/masse vs VO2 relative à ±1 ml/kg/min | **1/30** |
| Écart absolu médian VO2 (ml/kg/min) | **4,589** |
| Paires labo A/C admissibles pour modèle secondaire | **1/30** |
| Paires mécaniques+ancre+référence admissibles | **0** |

Le contrôle indépendant de C n'authentifie ni la mesure ni la liaison personne/séance. Aucune correction des valeurs ou hypothèse quant à l'origine de l'écart : les deux colonnes portent les unités usuelles, écart trop important pour un simple arrondi à deux décimales. Identité B non reconstruite à partir de masse, ordre ou dates. **Arrêt du pipeline conformément au seuil n≥20 : aucune régression, erreur prédictive, couverture, reproductibilité ou revue coach calculable.** Il ne s'agit pas d'une preuve d'échec du modèle, mais d'un échec réel de qualité/provenance d'une source ouverte pourtant prometteuse. Ne pas traiter les 150 lignes comme une cohorte de 150 athlètes. Ni APR ni G-Index admissible. Aucune incidence sur VLamax, Compass/Brief, zones/plans/rangs.

## Reproduction
```sh
python research/historical-physiology/tortu_lab_transfer.py --selftest
python -m py_compile research/historical-physiology/tortu_lab_transfer.py
python research/historical-physiology/tortu_lab_transfer.py chemin_local_S1.zip
```
Deux sorties réelles identiques, SHA256 JSON 9bafc028478c9e0036485f9568eb4c2a5fb39699c79ba0703342f9aa9a91f245 ; 3 protections synthétiques (petit n, singularité, modèle imbriqué) ne constituent pas une validation. Aucune donnée individuelle déposée.

## Alternatives
Données non publiques sans contact : Meixner 10.1007/s00421-026-06270-1, 2026 10.1002/ejsc.70253, 10.1096/fba.2025-00330 ; étude rowing PMC10056884, puissance/FFM PMC11519294. Le fichier public Protzen 10.7717/peerj.9791 ne comporte dans son protocole que des efforts intermittents à fractions de PPO imposées, pas de sprint maximal indépendant : ce n'est pas une paire G-Index. Étude récente 10.3389/fphys.2026.1894887, RAST, article/supplément résultats agrégés (figures et tableaux de régression), pas de fichier individuel confirmé; lactate du même RAST. Pas de réacquisition GoldenCheetah, pas de réanalyse des pistes déjà rejetées. Continuer les paires réelles longitudinales ou inter-efforts de même discipline, avec référence énergétique non circulaire, puis revue humaine indépendante.
