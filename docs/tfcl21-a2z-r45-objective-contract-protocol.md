# R45 — Contrat objectif, sport et split
Pré-enregistrement avant exécution. 30/12/2026. Stable TFCL 2.1 `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`; branche au départ `292e9f97050030db1b3a7d3a16729e6e0eecc620`. Périmètre logiciel : fonctions natives de sélection d'objectif et de performance, sans données personnelles, historique Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèses et critères gelés
H1. Les alias documentés des objectifs doivent converger vers la bonne distance et le bon statut (CAP ou triathlon). Une cible de triathlon doit utiliser le split CAP explicite; une cible CAP doit utiliser le chrono total. Les objectifs inconnus refusent la distance, sans repli silencieux.
H2. `readPerformanceGoal` doit refuser zéro, valeurs non finies, split négatif ou égal/supérieur à la durée totale et une somme de splits supérieure au total. Il ne faut ni inventer ni corriger une cible.
H3. Les cinq ambitions internes de `predictRaceDurationMin` sont testées séparément sur 70.3 sans références : les valeurs restent un repli explicitement étiqueté, pas une capacité physiologique mesurée. Les appels producteurs (Dashboard/plan) ont déjà leur pont canonique; cette passe teste sa cible native et les valeurs attendues.
H4. Les chronos CAP ne doivent pas devenir un split triathlon dans `storedPerformance/comparePerformance`; la cible déclarée et l'observation restent séparées. Toute sortie positive est logicielle, pas preuve physiologique ou d'efficacité coach.

## Cas synthétiques préfixés
- R1–R11 : alias CAP/triathlon valides et objectif inconnu.
- I1–I5 : cibles nulles, incohérentes, non finies ou mélangeant les sports.
- G1–G4 : objectifs nuls/vides/inconnus.
- A1–A5 : finish/perf/sub/elite/world_class sur 70.3 sans chrono.
- Contrôles : non-mutation, distance/tri, refus des entrées invalides, split CAP explicite, source baseline triathlon.
Sources exactes : `raceTimePredictor.ts`, `performanceComparison.ts`, `raceAnalysis.ts`, `bikeSplitEstimator.ts`, `raceBikePower.ts`, `runSplitEstimator.ts`, producteurs Dashboard et plan. Rejouer stable et branche, au moins deux fois chacun, vérifier blobs Git et sorties normalisées. Les résultats restent une vérification de contrat de données; aucun seuil physiologique, score ou modification de production.
