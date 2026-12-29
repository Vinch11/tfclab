# R27 — Assemblage IA : durée réparée, dose réellement décrite et restitution
Gel avant toute exécution, 29/12/2026. Main exact ad01e92b6ba3635c85a87af1ceb7eef97c4941e7, brouillon d56a13d0d46f5a4c6260b46c2d4c1a4321e23350. Population humaine 0. Aucun LLM, historique ou réseau de livraison. Dépendance directe du moteur IA; Brief et DET inchangés.

## Hypothèse et critères opérationnels
Après réparation de charge sur assemblage global, le champ durationMin, les blocs textuels entièrement chronométrés et leurs secondes compilées localement doivent exprimer la même dose. Une réparation numérique ne doit pas faire disparaître une alerte de charge si la prescription réellement décrite reste supérieure. Le plafond de progression/récupération et la tolérance sont ceux du code natif (pas de nouvelle norme physiologique). En cas de divergence >1 seconde (tolérance d'arrondi, texte entier en minutes), exiger une revue explicite, sans modifier la dose. Une compilation indéterminée ne doit pas être déclarée conforme. Ne pas considérer les avertissements natifs comme des refus : politique coach. Vérifier intégrité de texte, clé, séance la plus longue, date/jour, sport, nombre de séances, quotas et ordre; comparer la dose scalaire vs dose textuelle par la même validation native. Échec si une contradiction sans alerte spécifique ou un dépassement de charge effacé par le seul scalaire. Le garde isolé doit identifier 100% des divergences/indéterminations et 0 faux positifs sur témoins entièrement chronométrés; ne jamais autoriser une prescription, préserver entrée et alertes. Pas de nouvelle règle de progression ni de réécriture automatique.
 
## Cas déterminés avant essais
Éprouver le vrai mergeWindowIntoPlan, le vrai repairCoachLoadCeilings et validateCoachLoadIssues, completePlanCoverageIssues, puis nolioStructureForSession / parsePrescription / prescriptionSeconds et boundary check planDeliveryIssues (aucun appel Nolio). Reconstituer uniquement la frontière locale S1/S2, seconde fenêtre locale S1, quota global 2 (cap nominal 300, +10% natif configuré, référence coach et minima omis pour isoler). Première semaine une séance de la durée p, ancre load; seconde trois séances mêmes sport/durées, jour Lun/Mer/Sam ordre conservé, titres neutres, détails exacts `N min Z2` sauf indications. Aucun événement, aucune donnée catalogue; fixtures dites custom. Les cases 11/12 testent limites de vérification, pas des erreurs de dosage affirmées.
| ID | sport | p | S2 durées | type S2 | variation |
|---|---|---:|---|---|---|
| A | run | 180 | 100,70,50 | load | simple |
| B | bike | 180 | 90,70,60 | load | simple |
| C | swim | 160 | 90,60,50 | load | simple |
| D | run | 200 | 70,50,40 | recovery | simple |
| E | bike | 200 | 80,50,50 | recovery | réparation limitée |
| F | run | 160 | 90,60,50 | load | toutes clés |
| G | bike | 180 | 90,60,45 | load | témoin sous plafond |
| H | run | 180 | 100,60,50 | load | faible dépassement |
| I | run | 180 | 100,70,50 | load | cap quota S2 absent |
| J | bike | 180 | 100,70,50 | load | texte par séance 10 min Z1 + (N-20) min Z2 + 10 min Z1, explicitation des blocs |
| K | swim | 180 | 100,70,50 | load | 2e séance texte 1500 m Z2, pas de temps absolu |
| L | run | 180 | 100,70,50 | load | 2e séance texte absent, aucun fallback de bibliothèque |
 
Mesurer par cas: résultat individuel fenêtre avant merge, couverture, réparations, volumes S2 initial/final scalaire/compilé, nombre de discordances/indéterminations, alertes charge natif sur scalaire et contrefactuel entièrement compilé, alertes projection, préservation invariants. Pour dose indéterminée, ne jamais substituer le scalaire en contrefactuel. Réexécuter 2 fois, SHA256 stdout, vérifier blobs Git locaux et refus altération. Aucun changement de code consommé, plans, zones, envoi ou de critères scientifiques. Les cas synthétiques ne démontrent ni efficacité coaching ni prévalence. La trace du hook doit vérifier le vrai ordre après assemblage; UI, React, catalogue et génération externe non exécutés. Rapport et registre après exécution.