# R45 — Contrat objectif, sport et split : normalisations divergentes
30/12/2026 — audit produit synthétique, pas validation physiologique. [Protocole](tfcl21-a2z-r45-objective-contract-protocol.md). [Runner](../research/historical-physiology/tfcl21ObjectiveContractAudit.mjs).

## Carte exacte
`performanceComparison.goalDistance` normalise espaces, tirets et underscores puis exige des alias exacts. `raceTimePredictor.predictRaceDurationMin` recherche des sous-chaînes dans une autre table. Les producteurs Dashboard/diagnostic appellent le prédicteur avec `AMBITION_LEVEL_TO_PREDICTOR`; le Compass compare la cible via `goalDistance`. Le résultat suivant est donc une divergence de contrat d'entrée entre deux surfaces natives, pas une différence de modèle physiologique démontrée.

## Résultats
27 cas synthétiques, 67 blobs natifs SHA1 vérifiés, stable et branche, quatre exécutions (2+2) strictement identiques SHA256 `72a47a6867e520768904d42f188be932a3f8630cbd0f3f995d3186395bf99bca`. 27/27 fixtures non mutées, 0 autorisation de décision, aucun historique individuel/Nolio/Garmin, aucune IA externe, aucun plan/Brief/stable modifié.

| Entrée | Comparateur Compass | Prédicteur course | Conséquence |
|---|---|---|---|
| `Ironman 70.3` | distance `null`, aucune vitesse | baseline 70.3, 290 min pour ambition perf | **Divergence P1** : le même libellé est ignoré par une surface et utilisé par l'autre. |
| `Triathlon 70.3` | distance `null` | baseline 70.3, 290 min | Même défaut d'alias composé. |
| `70,3` | distance 21,0975 km, triathlon | `null` | Inverse : Compass comprend l'objectif, prédicteur le refuse. |
| `70.3` | distance 21,0975 km, triathlon | baseline 290 min | Témoin positif cohérent. |
| `Ironman` / `IM` | 42,195 km, triathlon | baseline 660 min | Témoin positif. |
| `Olympique` / `Sprint` | 10/5 km, triathlon | baseline 128/80 min pour perf/finish | Témoin positif, baseline explicitement non personnalisée. |
| objectif inconnu ou vide | distance `null`, pas de projection | `null` | Témoin de refus. |
| objectif `null` | exception `objective.trim` dans le comparateur | pas de projection | **Entrée invalide non gérée**; l'absence devrait être « inconnue », pas un crash. |

Les cibles triathlon incohérentes sont refusées par `readPerformanceGoal` dans 5/5 fixtures : zéro, split égal au total, somme de splits supérieure au total, non-fini, ou run égal au total. Les cinq ambitions 70.3 sans référence renvoient bien les baselines 330/290/264/238/218 min; ces valeurs sont des replis de logiciel, pas des capacités physiologiques.

## Impact coach / décision
**P1 qualité d'information** : avant génération ou comparaison, le même objectif textuel doit produire une distance, un sport, un split et un statut identiques dans toutes les surfaces. Sinon le Brief, le diagnostic et les moteurs peuvent ne pas parler du même objectif. R45 ne montre pas encore qu'une séance réelle change; il démontre une contradiction amont susceptible de rendre une référence incohérente. L'exception sur objectif nul est également un défaut de robustesse des données manquantes.

Proposition isolée, sans intégration : définir une normalisation canonique unique (objectif inconnu → état explicitement manquant; « Ironman 70.3 », « Triathlon 70.3 », « 70,3 » → même clé), l'utiliser dans Compass et prédicteur, préserver le libellé original et la provenance, puis tester les mêmes 27 cas en non-régression. Ne pas inventer de chrono, de split ou de seuil; si l'objectif reste ambigu, bloquer la référence et demander une revue coach. Ne pas modifier le Brief ni le stable.

## Limites
Les cas sont entièrement synthétiques et n'établissent ni validité physiologique, ni efficacité clinique/coach, ni équivalence IA/DET. Le prédicteur triathlon reste une baseline explicitement étiquetée lorsqu'il n'a pas les données nécessaires. Signature TFCL/VLamax n'est pas impliquée; critères d'admission inchangés.

Suite : isoler le contrat canonique objectif/sport dans un prototype de recherche et vérifier sa propagation aux consommateurs réellement utilisés, puis reprendre les contrôles moteurs déjà priorisés (R20/R26/R27–R29) uniquement si cette contradiction est résolue.
