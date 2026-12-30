# R41 — Qualité du TTE de référence transmis aux moteurs (30/12/2026)

**P1 : source et discipline perdues en aval du diagnostic, avec effet numérique sur la cible vélo et sur la décision synthétique DET.** Le Brief natif est préservé. Suite ciblée de R40 C, sans refaire R13/R15/R31 ni l'étude physiologique TTE.

- [Protocole gelé avant essais](tfcl21-a2z-r41-tte-source-sport-protocol.md) : `687c726ffad7749bd95d48c64f13cb24dc229811`.
- Stable `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, départ brouillon `58e8e64adcdf9753e95f4aa734cfec29acea431b`. [Runner](../research/historical-physiology/tfcl21TteSourceSportAudit.mjs) `8d010493ba645d5ef6fa39048d2afbe9ccab521a`.
- 13 fixtures anonymes intégralement synthétiques, aucune personne/historique. 125 blobs Git vérifiés (63 stable/62 brouillon); Node 24.24.0. Fonctions TypeScript natives et extraits stricts aux bords UI/diagnostic/hook, imports locaux adaptés et type-only supprimé pour Node; aucun endpoint. Les sorties JSON des deux stable et du brouillon **identiques** SHA256 `372bd122ac4b1c8ea95f689a95b3d7442006a4b295cc4644082c0b4873d9f75e` hors worker. Altération d'un blob refusée (exit 1). 13/13 non-mutations.

## Chaîne réelle vérifiée

1. `src/lib/diagnostic/athleteDiagnosticInput.ts` : sélection sportFocus selon objectif CAP **ou** sport_main run même avec objectif triathlon. `dashboardAnalysis.ts` sélectionne bike si objectif non CAP, et utilise le proxy chrono CAP et une projection CAP distincte.
2. `src/engines/diagnostic/computeDiagnostic.ts` : `computeTTEFromInput` sélectionne l'observation du sport, utilise source adaptée et confiance; `unifiedLimiterDetection.ts` garde utile : TTE non observé = non applicable, impact pondéré 0 (si estimation/proxy). Un TTE = durée à référence/conditions stipulées; ne pas assimiler à durabilité réelle de compétition.
3. `src/engines/plan/planConfigBuilder.ts` `buildPlanAthleteDataFromDiagnostic` ne garde que `tte` (minutes), sans discipline, source, période ni intensité de référence. `buildAdaptationProjections` remplit aussi `tte_observed_min` depuis effectif; point structurel, métrique filtrée dans prompt final de projection, aucune action démontrée par cette seule affectation.
4. `src/hooks/useAITrainingPlan.ts` appelle `buildTargetTable` avec `tteMinBike: athleteData.tte`. `src/lib/plan/targetTable.ts` utilise modèle vélo natif. `supabase/functions/ai-training-plan/promptHelpers.ts` donne `data.tte` à `raceBikeCap` dans `buildUserPrompt` et dans `buildCanonicalRaceCard` (valeur non négociable), malgré le contrat de `raceBikePower.ts` qui attend TTE vélo observée. Les deux modes natifs JSON et Markdown ont été exécutés localement. `src/engines/plan/computePlan.ts` `buildRaceStageHints` utilise aussi TTE générique côté vélo (lecture statique seulement).
5. Worker DET natif, archives gzip et hash de manifest contrôlés, quatre essais hors production (voir ci-dessous). Pas d'appel au moteur IA génératif.

## Résultats gelés

| Cas | TTE sélectionné Plan (min, source) | Diagnostic TTE | W race table | Contrefactuel TTE vélo observé seul* |
|---|---|---|---:|---:|
| B1 vélo25 CAP60 | 25 obs vélo | limiting | 186 | 186 |
| B2 sport_main CAP | 60 obs CAP | optimal | 195 | 186 |
| B3 CAP90 | 90 obs CAP | optimal | 199 | 186 |
| B4 CAP manquante/TSS800 | 60 estimé CAP | unknown, non applicable | 195 | 186 |
| B5 vélo60 | 60 obs vélo | optimal | 195 | 195 |
| B6 vélo absent/TSS800 | 60 estimé vélo | unknown, non applicable | 195 | 204 |
| B7 vélo absent sans TSS | 38 estimé vélo | unknown, non applicable | 190 | 204 |
| B8 vélo38 | 38 obs vélo | limiting | 190 | 190 |
| B9 FTP/TTE absents | 0 inconnu | unknown | — | — |
| B10 CAP absent, vélo25 | 0 inconnu CAP | unknown | 204 | 186 |

*Contrefactuel de dépendance logicielle, **jamais** autorisation de changer la puissance, ni preuve validité physiologique. Valeur arrondie carte vs centre table : B1 ~185/186 W, B3 ~198/199 W, etc. Les limites effectives existent et doivent être préservées jusqu'à arbitrage. Aucun nouveau seuil.

**H1 échoue :** à mêmes FTP et TTE vélo 25, sport_main seul B1→B2 +9 W, 74→78% FTP; CAP seule B2→B3 +4 W, 78→79%; B1→B10 +18 W (74→82%) quand CAP inconnue malgré vraie observation vélo conservée. B4 +9 W vs contrôle vélo. B1, B2, B3 et B10 ne présentent pas la même hiérarchie: priorité primaire spécifique endurance disparaît côté Plan B2/B3/B10, Dashboard la conserve. CAP R1–R3 ne reçoit pas de bloc race vélo (3/3), mais le targetTable générique contient racePowerW 225 W en contrôle CAP; pas de preuve prescription vélo CAP. B9 n'a aucun watt mais la carte affiche néanmoins 83% FTP, indication générique sans ancre; à revoir avant usage.

**H2 échoue :** 10/10 TTE strictement positives projetées sans source ni sport. B5/B6 et B7/B8 ont chacun corps athlète **identique octet à octet** et même carte malgré sources et applicabilité distinctes. TTE jugée non applicable par diagnostic B4/B6/B7 : trois effets numériques sur cible vs TTE absente (−9 à −14 W, uniquement différence logicielle; B4/B6 195 vs 204; B7 190 vs 204). La carte et prompt JSON/Markdown ont le même mécanisme. Préserver garde-fou côté diagnostic, ne pas supprimer une limitation sans revue.

**H3 :** R2 CAP proxy chrono60 conf .65 au Dashboard, Plan inconnu; R3 même proxy mais Plan 50 estimé conf .70 via TSS global et diagnostic non applicable. F24 Markdown seul (0/13 JSON, 10/13 Markdown) compare TTE à la durée objectif moins marge, pour B1–B8 durée **totale** triathlon 300−15=285 min : 8/8 diagnostics catégoriques de carence malgré sources différentes, voire TTE CAP, dont B5 optimal au détecteur. R3 émet « Durabilité OK » malgré estimation non applicable. Ce n'est pas une preuve de tenue à intensité de course. R1 observation CAP25 : bloc limite. Pas de preuve d'une interprétation IA effective.

**H4 :** 13/13 non-mutation; garde-fous diagnostics B4/B6/B7/R3 non applicables et impact0, contrôle B9 aucune puissance absolue. Candidate **descriptive seulement** : 13/13 fiches distinctes (observations vélo/CAP, valeurs, références, période stipulée, source effective et sport, proxy chrono séparé, motif de revue), 0/13 permission de prescription. La période exacte/protocole ne sont pas vérifiés dans le pipeline; la fiche reflète les stipulations synthétiques et non une acquisition réelle.

### DET
Exécution stable du worker natif (manifest + SHA256 du contenu décompressé). B1/B5/B6 refus S1 (aucune combinaison couvrant FTP/kg); B2 seul plan 57 créneaux, fingerprint des champs sélectionnés `c3f8759f9b987e5196e44866530e9e7be8a89cde47554056404962d63b325d21`. 1/4 génération locale, 3/4 refus **dans chacun des deux arbres** ; mêmes verdicts, motif et fingerprint stable/brouillon (8 exécutions worker). Le payload synthétique contient diagnostic natif extrait et projection des gaps applicables; pas de reproduction complète UI/coach/catalogue. La différence de verdict B1/B2 démontre une dépendance dans ce montage, pas la qualité du plan ni une causalité exclusive TTE (le changement de sport change d'autres gaps). Refus à conserver; aucune génération réelle, aucun plan sur compte athlète.

## Reproduction et suite
Deux arbres sources aux refs ci-dessus, sous ROOT/stable et ROOT/branch, chemin exact et contrôle SHA git intégré au runner. `node research/historical-physiology/tfcl21TteSourceSportAudit.mjs ROOT stable` et `... ROOT branch`; `--det` option utilise worker local vérifié; logs stderr, JSON stdout. Tests précédents et critères scientifiques gelés non modifiés. Ce test n'établit ni exactitude physiologique du TTE, ni efficacité clinique/coach, ni qualité du moteur IA génératif. Ne pas modifier le Brief. Priorité utile suivante : vérifier le contrat **référence et protocole propres au seuil/CS/FTP effectivement associé au TTE observé, notamment après changement de référence** et la continuité jusqu'aux zones/annotations R20, sans répéter R13/R15 lorsque couvert; sinon restitution contrôlée R34/DET. Toute intégration exige accord explicite. Aucun Nolio/Garmin, DB, historique personnel, appel IA externe, publication, activation, modification stable/Brief ni fusion.
