# R-A2Z-09 — jours de repos, disponibilité et plafond journalier dans le moteur IA JSON
29/12/2026 — audit de qualité logicielle de TFCL 2.1 ; aucune validation physiologique, d'efficacité coach ou admission clinique.
**Décision de revue : anomalie opérationnelle élevée**, limitée au rééquilibrage des séances IA et à la représentation des jours de repos. Ne pas modifier le produit ni interpréter le nombre de cas fabriqués comme une fréquence réelle. 

## Référence et protocole
Main `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, brouillon de départ `adc78941713456d1e09e9b7286d511259683909e`, PR #595 ouverte et draft. 11 blobs du runner vérifiés par Git SHA-1 et identiques sur les deux versions. Protocole [gelé](../research/historical-physiology/tfcl_a2z_ia_server_rest_protocol.md) commits `4db1441c78f4ffff1f6f81eadb4f7baa23d65bfe` puis addendum client **avant évaluation** `d8371d0be2f08b2b4a3b80175984b738fc4fb3c1`. Runner [reproductible](../research/historical-physiology/tfclA2ZIAServerRestAudit.mjs), commit `4c0130c28f2e1d12a4370d8985b74ab774889800`.

## Trajet constaté au code
- Serveur `supabase/functions/ai-training-plan/jsonPlanHandler.ts:939-1415`: `applyReconciler` (appel ligne 2390) traite les quotas hors semaine race. `countEmptyDays` ignore sport rest, mais `findTargetDay` (~867–928) compte toutes les lignes, y compris les placeholders de repos. Le compteur de rebalance compte aussi rest; le déplacement n'enlève pas le placeholder de destination. La même disponibilité physique devient donc indisponible lorsque le planning est représenté avec sept jours. Le repli sans plancher est documenté et peut émettre `rest_floor_breached`. Les jours du layout explicitement repos sont protégés par le serveur. 
- Serveur ensuite LCW, plancher élite, value-check, merge, stream `chunk-json` et `plan-complete` (lignes 2417–2599). Le merge réel exécuté ici normalise `isRest` sans arbitrer repos/activité concurrente. Le miroir serveur ne contient pas la réparation des identités calendrier client étudiée en R08 ; ses protections de quotas ne constituent pas une preuve de bonne identité événement.
- Client `src/hooks/useAITrainingPlan.ts:1184–1241` appelle `runReconciler` sauf prescription controlled, transmet notamment constraints, plafond explicite et raceCalendar. `src/lib/plan/planReconciler.ts:2575–2580` : `enforceAthleteConstraints` puis `enforceMaxSessionsPerDay` puis garde calendrier; le filet de densité (~1963–2053) ne reçoit ni plancher de repos ni layout/contraintes; il retire le placeholder destination lorsqu'il déplace mais peut déplacer une clé si toutes les séances sont clés. Une contradiction préexistante repos/activité n'est pas traitée si le déplacement n'est pas sur ce jour. La validation finale/affichage est ultérieure (voir hook 1299+), pas exécutée dans cet essai. **Il ne s'agit pas d'une preuve qu'un plan réellement livré échappe à tout avertissement.**
- Nolio, objet événement exportable et LCW/tri multi-jours non exécutés dans cette passe ; aucune assimilation entre un événement et une dose de travail.

## Résultats gelés
12 scénarios sans personne, une semaine synthétique CAP, cinq réparables, deux conformes, cinq à revue. Aucun catalogue (minima sport 0, catalogue vide) ; extraction pure serveur + merge et filet journalier client natifs, pas le stack global/React/edge. Les plafonds et repos sont des contraintes hypothétiques explicites, **pas des normes physiologiques**.

| Cas | Règle prévue | Serveur seul | Après filet client ciblé | Candidat local |
|---|---|---|---|---|
| 1 | max1, deux faciles | excédent non déplacé | conforme | preview |
| 2 | max1, course + facile | excédent non déplacé, course préservée | conforme | preview |
| 3 | deux clés intouchables | excédent, trace seulement | clé déplacée | revue |
| 4 | max2, trois séances | déplacement mais repos + activité destination | conflit conservé | preview |
| 5 | #4, repos min6 | repos + activité ; 5 repos, warning | conflit conservé | revue |
| 6 | max2, min5, mardi actif | déplacement licite | conforme | preview |
| 7 | tous jours sauf lundi repos protégés | excédent, trace seulement | activité déplacée vers mardi interdit | revue |
| 8 | max1 déjà conforme | inchangé | inchangé | preview |
| 9 | max1, mardi protégé | excédent, trace seulement | activité déplacée vers mardi interdit | preview |
| 10 | semaine race, concurrence locale | semaine ignorée | facile déplacée (pas la course) ; pas une correction autorisée au protocole | revue |
| 11 | conflit repos + deux séances initial | excédent et conflit | densité corrigée mais repos + activité subsistent | revue |
| 12 | semaine race, course unique | inchangé | inchangé | preview |

- **C1** : serveur 1/5 réparations complètement conformes, filet client 3/5 ; un plafond numérique seul est insuffisant. Serveur 7/12 cas en excédent, 3/12 jours incohérents (cas, non nombre de personnes). Filet client supprime les 7 excédents mais subsistent 3 cas avec repos + activité, 2 cas atteignant un jour de repos explicitement protégé (#7 et #9), 1 plancher enfreint (#5), 1 clé déplacée (#3) ; catégories peuvent se recouper.
- **C2** : 2/2 conformes inchangés (serveur et filet client). Toutes séances actives gardent leur contenu hors jour.
- **C3** : serveur émet au moins une trace pour 5/5 cas à revue, mais un warning structuré de repair dans 1/5 (#5) ; les quatre autres traces ne sont pas un contrôle bloquant. Client #10 choisit une correction dans semaine race contrairement au périmètre conservateur gelé (pas une assertion que ce déplacement est intrinsèquement mauvais). Ne pas traiter les diagnostics actuels comme inexistants : d'autres contrôles de la chaîne sont hors essai.
- Contrôle métamorphique : en retirant seulement les placeholders sur copie **non livrable**, 5/5 réparables respectent les contraintes actives, dont 3 changent de nombre de déplacements (#1,2,9). #4 peut désormais recevoir une couverture propre ; preuve causale du rôle de la représentation et de son incohérence avec le compteur de repos.
- Le candidat gelé sur copie conserve les traces natives; présentabilité seulement si contraintes cohérentes, couverture et contenu inchangés. **12/12** tests : 5 réparations conformes + 2 cas inchangés `preview_only`, 5 `review_required`, 0 prescription ; entrée non mutée 12/12. Pas de modification des règles physiologiques/entraînement ni des contraintes coach; il s'agit d'une proposition d'harmonisation, non d'une correction déployée. Pour #5 le natif sur copie peut franchir le plancher : aucune proposition présentable n'est renvoyée.

## Reproduction et limites
```sh
node research/historical-physiology/tfclA2ZIAServerRestAudit.mjs <racine-des-sources-versionnées>
```
Node v24.24.0, `stripTypeScriptTypes`; 11 hashes intégrés. Extraire les fonctions exactes et les constantes uniquement ; aucune approximation du moteur ni appel aux services. Le schéma serveur entier (Zod Deno) et SSE ne sont pas lancés : fixtures types simples du contrat, merge réel effectué 12/12. Premier essai bloqué sur délimiteur d'extraction de normalizeDayLabel avant tout cas ; correction du harness uniquement. Deux exécutions exit 0 stdout identique SHA256 `6881685537f17ebe0db956319514c4c443e3d433e524147c149883c0bd629f8e`. Aucune donnée humaine, aucun Nolio/Garmin, aucune IA externe, aucune modification stable, plan, classement, séance, zone ou déploiement.
**Pour le coach :** avant livraison, vérifier qu'un déplacement n'a pas consommé un repos explicitement bloqué, franchi le nombre de repos, déplacé une séance clé, ou laissé simultanément repos et activité. Un calendrier sous le plafond journalier peut encore violer une contrainte fondamentale. 
**Prochaine action** : relier le même type de conflit aux avertissements réellement affichés et à la preview d'export sans écriture (quota/rest/contraintes), puis examiner les conflits d'identité tri/LCW et compilation événement, ainsi que l'évolution main des modules diagnostic (preuves affectées seulement). Aucun seuil scientifique antérieur modifié, revue indépendante de dose et des choix de plan toujours ouverte.
