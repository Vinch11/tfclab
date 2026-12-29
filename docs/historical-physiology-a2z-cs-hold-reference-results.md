# R-A2Z-13 — Actualisation de la CS, tenue au seuil et cohérence dashboard/plan

29/12/2026 — **qualité opérationnelle, risque élevé conditionnel**. Pas de validation physiologique ni de preuve d'efficacité coach.

## Version et protocole

PR #595 ouverte, brouillon, non fusionnée, head initial `b2e0644c55275c2619cb84c3616b3c1053dead49`. Comparaisons API : branche de recherche identique au head initial, main identique à `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7` (base_sha PR différent). Registre, résultats aérobie/GoldenCheetah, critères beta, contrat d'acceptation et revue coach relus, aucune modification des gates. [Protocole avant évaluation](tfcl-a2z-13-cs-hold-reference-protocol.md) `e0afdbb2d5b2d290c783041d306245012ac9b976`. [Runner](../research/historical-physiology/tfclA2ZCsHoldReferenceAudit.mjs) `990a5d3f5c82a1288dd09a4e5dc0cd18761d41af`, amendement import seul `1e4fcc4fbc0ad26179c7cb94a907e814236a7f52`. Premier lancement arrêté avant toute évaluation (dépendance transitive runningEconomyModel manquante) ; ajout du blob exact local, aucun cas/critère modifié, commit de cet amendement après premier lancement réussi, reproductibilité ensuite vérifiée. 24 blobs SHA Git contrôlés, dont runner R12 à son SHA de recherche.

## Trajet code effectivement vérifié

- `TrackDayPage.tsx:326,364–397` utilise `assessTrack` et construit l'enveloppe running + trackDay ainsi que le seuil dérivé arrondi. `trackAssessment.ts` → `trackDayEfforts` → `reviewCriticalSpeed` → `fitCriticalEfforts` + `toStoredCritical`. 
- `CriticalSpeedTestPanel.tsx:47–58` chemin distinct : fusion `mergeRunningTest`, écriture de **critical_metrics uniquement**, relecture. Le seuil scalaire stocké peut donc rester ancien, même si CS actualisée. Exécution de la fusion/projections pures sans requête ou écriture.
- `referencePace` recalcule le seuil dérivé depuis la CS récente confirmée. `dashboardAnalysis.ts:42–44` ne recalcule pas quand la référence est valide mais différente : il ne fait que la remettre à null si non exploitable. `athleteDiagnosticInput.ts:47` remplace toujours le seuil par `referencePace`. `fieldHoldBounds` réclame l'égalité stricte de référence; l'amont n'est donc pas cohérent. Les deux entrées passent `tte_observed_min_run` sans vérifier sa référence; `tteEffectif.ts:98–114` reconnaît l'observation CAP si valeur positive (lecture statique).
- `daySnapshot.ts:76–157` protection du seuil indépendant contre estimate, fusion de l'enveloppe, puis contrôle de tenue héritée à ±5% (convention existante, pas norme scientifique). Contrôle actuel lit le seuil du Day **avant rejet**, au lieu du seuil retenu. `completeInPlace` réutilise la même fusion. `anchoredRunGrid` exécutée réellement; grille d'affichage/préparation, pas preuve de prescription active.
- Extraits exacts des constructions dashboard/plan (clock fixée, contexte CAP synthétique), fonctions pures natives exécutées, pas runtime React/DB, diagnostic complet/IA/DET ni contrôle d'efficacité sportive.

## Résultat logiciel

13 lignes de replay : 6 scénarios directs + contrôle Nouvelle borne + 3 campagnes × 2 modes (nouveau bilan, compléter en place). Données entièrement synthétiques, aucune population réelle. Résultats agrégés :

| Vérification | Main natif | Candidat isolé |
|---|---:|---:|
| Ensemble des assertions | 117/135 | 135/135 |
| Seuil effectif dashboard cohérent | 10/13 | 13/13 |
| Seuil effectif plan cohérent | 13/13 | 13/13 |
| Borne fieldHold dashboard cohérente | 10/13 | 13/13 |
| Borne fieldHold plan cohérente | 13/13 | 13/13 |
| TTE CAP entrée dashboard/plan conforme | 9/13 chacun | 13/13 chacun |
| Grille ancrée à la CS effectivement retenue | 13/13 | 13/13 |
| Préservation TTE si seuil indépendant conservé (2 modes) | 0/2 | 2/2 |

Trois problèmes distincts :

1. **Référence divergente** : après CS confirmée 4→4,4 m/s, allure seuil dérivée 253→230 s/km (4:13→3:50), dashboard continue 253, plan lit 230. La borne fieldHold de 25 min à 253 est sélectionnée par dashboard, écartée côté plan ou remplacée par une preuve synthétique à la référence nouvelle lorsqu'elle existe. Même divergence sur petit changement 253→246 (la stricte égalité fieldHold prévaut indépendamment de la règle 5% du scalaire).
2. **TTE scalaire attachée à la mauvaise allure** : après changement fort direct, 45 min à 253 restent transmises aux deux entrées alors que le seuil effectif est 230. L'entrée ne doit pas interpréter la même durée comme observée au nouveau seuil selon la politique existante. Candidat suspend la réutilisation, sans effacer la preuve stockée. Changement faible : maintien conformément à la politique existante, sans équivalence physiologique démontrée.
3. **Perte injustifiée d'une observation** : si seuil indépendant 250 est protégé contre l'estimation Track Day 230, les deux modes gardent correctement 250 mais suppriment la TTE 45 et l'archivent à tort. La comparaison native utilise la valeur refusée. Le candidat compare celle réellement retenue et préserve 45 dans les deux modes. À l'inverse, retrait approprié lorsqu'ancien seuil dérivé change fortement, conservé dans les deux variantes.

Estimation non approuvée, test confirmé plus ancien, seuil indépendant en saisie dédiée, et valeur inchangée : tous les contrôles correspondants sont conformes nativement. Les 18 échecs sont répétitions d'invariants sur cas ciblés, pas 18 incidents ni taux réel.

### Qualification séparée de la protection R12

Les **4 séries actuelles Track Day** (court, intermédiaire, standard, long) produisent un dossier confirmé qui passe le garde-fou R12 exact après JSON, conserve la CS et la grille et le statut des propositions. Le témoin natif [680,322,200] conserve sa CS mais suspend la proposition fondée sur D′ instable. **25/25 contrôles**, 5/5 dossiers CS admis; aucune demande de retest de ces témoins. C'est une non-régression utile, pas preuve que toutes les anciennes versions, saisies arrondies ou protocoles historiques sont compatibles.

## Reproduction et portée

Node 24.24.0, arbre source main épinglé + fichier runner R12 recherche vérifié, aucun accès service ; `node --check research/historical-physiology/tfclA2ZCsHoldReferenceAudit.mjs`, puis `node research/historical-physiology/tfclA2ZCsHoldReferenceAudit.mjs /chemin/arbre-avec-blobs-pinnés`. 2 sorties identiques SHA256 `8cec6fbbd845b637f6c14a719f9dff350069370e5c2db272105b0a7013a38efc`. Blob altéré refusé exit 1 stdout vide, original restauré. Imports remappés/TS dépouillé; constant HR extrait exact, reviewCriticalSpeed extrait exact, autres fonctions pures exécutées. Candidat en mémoire, limité au CAP et aux métadonnées TTE explicites, garde R12 évaluée séparément. Pas de démonstration de migration, absence de ref legacy à traiter distinctement, et témoin nouvelle borne construit pour la sélection logicielle uniquement (non une épreuve physique). Le 5% est une politique existante à confirmer, non validée physiologiquement ; aucun nouveau seuil opérationnel introduit.

**Revue coach :** après un test CS actualisé, contrôler explicitement que l'allure seuil, la tenue et la base du plan font référence au même bilan. Si la référence change, l'ancien test tient toujours lieu d'observation à l'ancienne intensité, pas automatiquement d'observation au nouveau seuil. Ne pas imposer de retest si pièce existante suffit ; examiner TTE distincte de durabilité. Si un seuil indépendant est conservé, ne pas perdre un test de tenue pertinent. Stable inchangé. Aucun accès Nolio/Garmin, écriture, intégration, fusion, activation ou déploiement. Suite : qualifier les autres consommateurs de seuil et métadonnées de tenue (notamment vélo) et contrôler le parcours CAP Signature main modifié (hypothèse nouvelle uniquement).
