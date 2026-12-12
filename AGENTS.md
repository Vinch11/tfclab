# Architecture rules

- New coach-facing features follow the Bevel visual language. Use a labelled chart, gauge or visual sequence that answers a coaching question, show units and uncertainty in text, and check the reading at phone width.

- AI session export compiles the current occurrence through `_shared/nolioPrescription`; catalogue ID caches cannot replace its dose. Preserve distance steps and explicit recoveries, split named multisport segments, and report ambiguous prescriptions before calendar writes. Why: stored recipes and lossy text parsing changed what the athlete received.

- Plan contracts: see `src/engines/plan/AGENTS.md`.

- The AI brief (`/planning/ai-brief`, `lib/aiBrief`) is a read-only projection for an external AI connected to Nolio: TFCL values (reference snapshot, anchored grid, race card, diagnostic limiters) prefill it, coach entries in `athletes.refs.aiBrief` always override them, missing data stays « À compléter », and it never writes snapshots, limiters or plans. Its diagnostic input comes from `lib/diagnostic/athleteDiagnosticInput`, shared with the AI plan page. Why: the brief must state exactly what the plan engine sees, and coach-known values (e.g. an unrecorded test) must win over computed ones.
- The brief's « Situation actuelle » is read from Nolio v2 through `nolio-v2-oauth` action `training_history` (coach-chosen athlete, ≤400 days, only date / sport family / duration / distance / load, competition names cleaned) and summarised by `lib/aiBrief/nolioHistory` into counted facts (weekly volumes, last session per sport, gaps ≥7 days, biggest week, races); activities outside swim/bike/run/strength are reported apart, never counted. The reading is stored in `athletes.refs.aiBrief.nolio`; a coach text replaces it. Why: the plan must start from what the athlete actually did, without inventing fitness estimates.
- The brief carries the coach's bike/swim maintenance choice for a 100 % running cycle (`crossTrainingFor`, stored in `athletes.refs.aiBrief.crossTraining`), with the AI plan page defaults: bike on, swim on only when the running cycle precedes a triathlon. Why: Marathon → Ironman athletes must keep training the other sports when the coach decides so.
- It also requires a total duration on every swim session (Nolio templates do not turn distance steps into time) and a start time on every session of a multi-session day (bike before its brick run). Why: swims showed as 2–6 min and brick runs before the bike.
- The brief's default rules require variety (no identical quality session more than twice per block or two weeks running), a key-session dose that progresses block to block, weekly strides, phased strength, and reference sessions from Norwegian, Kenyan and (triathlon) Lorang methods (`referenceSessions`), always written in doctrine domains/zones, never % VMA. Why: a plan repeated the same threshold, tempo and strength sessions unchanged for 28 weeks.
- The brief gives each ranked limiter the phase where it is best trained (general / specific / continuous, `limiterPhase`) and a consequence sentence from the same sprint rule as the AI plan engine (`resolveSprintPolicy` in `planConfigBuilder`, shared with `buildProhibitions`): sprint ban, short-distance sprints allowed, or no ban (Finisher / acceptable range). Its rules organise limiters in 3–4-week dominant blocks with weekly maintenance of the others, a recall within 4 weeks (2–3 for glycolytic qualities) and an end-of-block test that decides the next block; the output format asks for a block table with chosen levers justified by mechanism, and the self-check verifies coverage, consequences and tests. No lever matrix is imposed: the AI chooses sessions and justifies them. Why: the identified limiters must drive the plan, without contradicting the engine.
- Every session the brief asks an AI to send to Nolio (template or calendar) uses watch-readable targets: bike % FTP; run % VMA, % FCMAX or a Nolio zone matching the TFCL grid (% VITESSECRITIQUERUNNING from tempo to VMA when the athlete has a usable critical speed), never a pace written only in text; swim % VITESSECRITIQUENATATION (CSS), RPE only when justified (drills, open water, all-out tests); strength duration + RPE. Why: targets written in text are not sent to the watch.
- Plans written by an external AI from the brief are saved as Nolio plan templates (library), never on the athlete's calendar by TFCL. `/planning/nolio-plan` re-reads the coach-chosen template on every opening (`nolio-v2-oauth` actions `plan_templates`/`plan_template`, scope `library:read`), converts it with `lib/nolioPlan/templateToPlan` into a display-only `ParsedPlan` (session text kept verbatim, followed by a « Déroulé : » section built from the summary Nolio computes for each structured session, read one by one, 6 at a time; no invented duration; bike sessions placed on the anchored grid from their % FTP only to colour the timeline, and the timeline ignores the « Déroulé » section) and reuses `PlanPhysioTimeline` and `exportAIPlanToPDF`, opened on the reports' illustrated cover (`templateCover` + `editionCover` folio). Only the template id and week-1 Monday are stored (`athletes.refs.externalPlan`); it never enters `plan_versions` or the engine validators. Why: the coach applies the template in Nolio himself, and TFCL must show exactly what the athlete will receive.
- The Nolio plan page's overview (`lib/nolioPlan/planOverview`, `components/nolioPlan/NolioPlanOverview`) places every structured step (`parts`: time or distance per Nolio target, repeats unfolded) on the athlete's anchored grid (first threshold / critical threshold → moderate / heavy / severe), keeps the timeline's text classification only for sessions without a usable structure, and leaves the rest « non classé »; load is session RPE × minutes (Foster). Blocks are the Nolio cycles (their text is the chantier). Limiters are the brief's (`aiBrief/briefLimiters`, shared with the Brief IA page), each counted by an explicit displayed rule (`LIMITER_RULES`). It is drawn as one board (`lib/nolioPlan/planBoard`; in a portrait PDF its page is turned a quarter turn with CSS, because Safari ignores named landscape pages, one column per week: phases + chantier, load bars and RPE × min curve, key sessions, markers, one row per limiter), shared by the page (theme colours) and the PDF page after the cover (fixed colours), with block and limiter detail behind a toggle. Display only. Why: the coach must see the whole preparation at a glance — intensity, load and limiter coverage as the athlete will receive them — without a second classification model.

- Running critical speed as % of VMA has one reader, `lib/criticalSpeedVma` (`readRunningCriticalSpeed`): any stored running CS not rejected by the coach, tested or estimated from Nolio records (coach decision 11/12/2026), usable only with a plausible ratio (70–98 %) and VMA/CS tested ≤ 42 days apart. When usable, `athleteDiagnosticInput` passes it to `detectUnifiedLimiter` as the metric « Vitesse critique » (target = bottom of Billat 1998's 86,1 ± 1,5 % reading zone, weight = the objective's TTE weight, category metabolic_endurance with TTE, impact only below target, an estimate keeps a note), so the AI plan engine, the Brief IA and the Nolio plan overview rank it; the plan prompt maps it to the « TTE faible » key-session row and `extractLimiterKeywords` (client and both edge copies) gives it threshold/CS keywords. The Brief IA adds the CS to its references and, when usable, asks for run targets from tempo to VMA in % of the Nolio metric « VITESSECRITIQUERUNNING » (100 % = CS pace, footings in % FC max or zone), with the % VMA → % CS table and a self-check; the Nolio overview places those targets with the stored CS. Athletes without a usable CS keep the previous ranking and targets. Why: athletes with a CS test must get plans and sessions built on it, without other athletes' plans changing.

- Compass sport diagnostics use `engines/diagnostic/{running,cycling}CompassDiagnostic`, sport-specific observations and existing targets without feeding plan rankings; shared VO₂max and load-derived TTE cannot rank priorities. Why: parallel diagnoses must not transfer measurements across sports or change prescription.

- Staff factual evidence uses `coachingCompass/staffEvidence` with athlete-scoped stored inputs, raw tests and critical efforts; missing sensor/protocol metadata stays unknown and records never imply certified measurements. Why: report models must remain separate from the observations supporting them.

- Athlete reports use `reportKit/story` for personal markers and compact print flow; durability requires ≥2 stored sessions, never feeding plans. Why: no invented series.
- Reports use `coachingCompass/reportPresentation` for values and `reportReading` for shared pedagogy; never infer targets or transfer bike measures into running. Why: reports share one projection without changing plans.

- Dashboard inventories/curves use `coachingCompass/{completeProfile,profileCurves,testCurves,curveReview}`; references use `diagnosticMetricPresentation`, progress uses `dashboardConsistency`; `PhysiologicalLandmarkGuide` is display-only. Why: display must not change plans.

- Store Nolio running-power CP/W′ under `critical_metrics.runningPower`, never under running CS/D′ or cycling CP/W′; records remain estimates and cannot feed plan prescriptions. Why: sensor-derived running watts are not distances or interchangeable cycling watts.

- Compass presentation is a read-only projection of diagnostic outputs; TTE labels, provenance and missing-data states must never mutate limiter rankings or IA/DET contracts (the CS/VMA limiter reaches the engine through `athleteDiagnosticInput`, never from the Compass row). Why: clearer displays must not silently change future plans.
- Resolve display-only sport and critical references through `coachingCompass/sportPresentation`; never radar-score W′/D′ or convert cycling thresholds into running thresholds. Why: complementary sensor-specific reserves and sport-specific measures must not imply cross-sport weaknesses.

- Export AI plan cycles through Nolio v2 as one non-overlapping banner per existing phase, with parallel ranked workstreams in its text; resolve the stored athlete link server-side, preview before confirmation, preserve foreign/edited cycles and verify created cycles by readback. Why: calendar phases must not duplicate sessions, overwrite coach work or target a guessed athlete.

- Critical metrics (CP/W′, CS/D′) are stored per snapshot with status estimate|confirmed, separate from the legacy CP/VLamax model; only coach-confirmed recent values produce plan interval proposals, applied only when the coach accepts each one. Why: record fits must not silently become measurements or rewrite sessions.

- Audited demanding-family definitions and ID safety policies live in `supabase/functions/_shared`, re-exported by the client and checked independently by JSON catalogue contracts. Why: coach approval must not waive verified level, hours or permanent exclusions.

- Nolio v2 period imports prefill only empty observed snapshot fields after coach selection; never infer thresholds or confirmed protocols from records. Why: best efforts are not laboratory measurements.
- Nolio test review distinguishes quick records from coach-confirmed protocols; the period finder lists every candidate with a confidence badge (test found / to check / information) and fills only coach-ticked, empty fields; FTP may only be proposed "to check" from a 20-min test lap, and VLamax or CSS are never written. Why: records cannot certify a test, but hiding uncertain values made the tool unusable.
- Nolio multi-sport reads query each selected variant independently and retain its base sport; suspend prefill if any response is incomplete or fails. Why: indoor/outdoor variants must aggregate without mixing running and cycling measurements or hiding missing reads.
- A project-level Nolio personal token is usable only when the verified app email matches the Nolio owner profile email; tokens and owner identity stay server-side. Why: authentication alone does not authorize another coach to use a shared key.

- Keep controlled prescription gated until complete sport-specific and race-stage contracts pass validation; never activate it by globally blocking legacy generation. Explicit reviewed physiology and catalogue contracts own prescription fields; AI commentary cannot alter them. Why: partial catalogue coverage is not a complete planner, and preview and production share functions.

- Intensity domains (LT1 → MLSS → VO₂max) are defined only in `src/lib/zones/tfclDoctrine.ts`; zones, workouts and AI prompts must reference a doctrine domain, never hardcoded % VMA. Why: author-named methods were redefining intensities inconsistently.
- Audited sub-threshold cards use the canonical `sub_threshold` intent; safety prerequisites are shared by catalogue and replacements, and unrepresented qualitative exclusions stay automatically blocked. Why: method names, external power and coach approval cannot prove lactate control or missing safety conditions.
- Dashboard factor ideals live only in `src/lib/coachingCompass/idealReferences.ts`: display-only, every value tagged measured or derived with its sources, never imported by limiter ranking, plans or prescription. Why: derived references must be visible as derived and must not silently change training contracts.

## Itérations de qualité sportive

- Avant une mission : lire `docs/quality/ITERATION_PROTOCOL.md`, son inventaire
  et les audits référencés. Ne pas refaire une validation close sans preuve nouvelle.
- Conserver tests de terrain, modèles, fiabilités, taxonomie et hiérarchie
  existants. Les critères sportifs sont référencés dans
  `docs/quality/SPORT_SCIENCE_CONTRACT.md`, sans nouvelle doctrine.
- Une mission = un défaut documenté, une fixture autorisée, une branche isolée,
  baseline et candidat identifiés par SHA et empreintes. Ne pas mélanger #406,
  déploiement, Nolio et corrections sportives.
- Aucune donnée athlète, migration, génération payante, publication ou fusion.
  Ne pas masquer une régression par un changement de fixture, seuil ou sévérité.
- L'évaluateur scientifique peut rejeter un candidat aux tests verts. Les
  critères incertains restent incertains ; aucun avis modèle ne vaut preuve clinique.
- Appliquer `QUALITY_GATES.md` : arrêt sur régression, plafond atteint ou
  désaccord scientifique majeur. Corriger automatiquement uniquement dans le
  périmètre préautorisé ; escalader les prescriptions/doctrines sensibles.
- Les exemples d'automatisation sous `docs/quality/workflows/` sont **inactifs**.
  Ne pas les installer, créer de secret ou activer de récurrence sans autorisation.
  Terminer par une PR brouillon et les preuves ; ne jamais l'auto-fusionner.

## Pourquoi cette section existe

Carte (audit 2026-10) pour retrouver où vivent les choses sans dépendre
d'une seule personne — pas une doc exhaustive ; à compléter au fil des
audits. Des règles locales vivent dans des `AGENTS.md` de sous-dossiers
(ex. `src/lib/print/`).

## Les trois couches

1. **Frontend** — Vite + React + shadcn/ui, hébergé sur Lovable
   (`https://tfclab.lovable.app`) ; `main` se synchronise avec l'éditeur
   Lovable dans les deux sens.
2. **Backend** — Supabase : Postgres (RLS sur toutes les tables, scopées
   `coach_id`/`user_id = auth.uid()`, cf. PR #301) + Edge Functions (Deno,
   `supabase/functions/*`).
3. **Intégrations** — Nolio (OAuth + sync bidirectionnelle,
   `supabase/functions/nolio-*`), Lovable AI Gateway (`LOVABLE_API_KEY`).

## Concepts clés et où ils vivent

**Objectifs/distances** — `ObjectifType` (`src/types/athlete.ts`). Trois
routages PARALLÈLES avec leur propre normalisation texte → clé canonique :
`normalizeGoal()` (`workoutCatalogBuilder.ts`, catalogue),
`normalizeObjectiveKey()` (`normalizeObjectiveKey.ts`, ratio par sport
dans `planValidator.ts`), `normalizeObjective()` (`physiologicalTargets.ts`,
cibles VLamax/TTE/FTP). `objectiveCoverage.definitionOfDone.test.ts`
(PR #298) casse la compilation si un objectif est oublié.

**Catalogue de séances** — `src/lib/workoutLibrary.ts` agrège les fiches
`enrichedWorkouts*.ts` + Pro Pack ; `buildWorkoutCatalog()`
(`workoutCatalogBuilder.ts`) filtre/score par objectif/phase/limiteur
(logs `[catalog_pipeline]`). `workoutGoalsEnricher.ts` infère
`goals[]`/`phase[]` des fiches historiques — `defaultGoalsForSport()` est
le point sensible.

**Génération de plan IA** — orchestrateur client `src/hooks/useAITrainingPlan.ts` :
config (`engines/plan/planConfigBuilder.ts`), chunks (tri long 5, trail 6,
sinon 4), edge function `ai-training-plan` (`systemPrompt.ts`/
`promptHelpers.ts`, JSON), parse (`lib/aiPlanParser.ts`), fusion
(`lib/plan/mergePlanChunks.ts`), validation (`engines/plan/planValidator.ts`,
règles B1-B12).

**QA de la génération** — `src/lib/plan/qa/` : profils synthétiques
(`syntheticProfiles.ts`) rejoués manuellement depuis `/debug/plan-qa`
(jamais en CI : coût IA réel) ; `checks.ts` applique B1-B14 (B15 est appliqué dans `finalValidation.ts`),
`checkB4For()` = dispatch exhaustif par profil.

**Zones/intensité** — `src/lib/zones/tfclDoctrine.ts` (seule source).
VLamax/métabolisme — `src/lib/v2/` (`vlamaxTargets.ts`,
`maderMetabolicModel.ts`). Cibles par objectif/ambition —
`src/lib/physiologicalTargets.ts`.

**Playwright** — `e2e/`, `playwright.config.ts`. "Mobile Safari" tourne
sous WebKit (seul moteur reproduisant les bugs tactiles Safari). Harnais
dev-only `src/pages/__e2e/` (gardés par `import.meta.env.DEV`).

**CI** (`.github/workflows/ci.yml`) — `vitest` (tsc + suite), `deno-test`
(`supabase/functions/ai-training-plan/` puis les autres `supabase/functions/*/` ayant des `*.test.ts`), `playwright`
(chromium + webkit).

## Pièges connus

- Un nouvel objectif doit être câblé dans les 3 routages + 
  `syntheticProfiles.ts`/`checks.ts`, sinon le test de couverture échoue.
- Une fonction `nolio-*` utilisant la clé service-role DOIT vérifier
  l'appelant (`getClaims`, cf. `nolio-list-athletes`) — `verify_jwt` ne
  suffit pas, la clé anon est elle-même un JWT valide.

## Corrections du générateur — portée sportive

- Quand une cause est partagée, corriger le mécanisme commun plutôt qu'ajouter une exception par objectif. Ne pas généraliser une prescription propre au 10 km.
- Vérifier les impacts sur 5 km, 10 km, semi-marathon, marathon, trail, Half-Ironman et Ironman, avec les fixtures et tests existants, complétés par des non-régressions représentatives.
- Préserver les spécificités physiologiques, quotas, périodisation et récupération de chaque discipline. Une voie dédiée (ex. trail ou LCW) ne doit pas hériter silencieusement des règles d'une autre.
- Le rapport distingue corrections communes, corrections spécifiques, disciplines effectivement testées et comportements restant à vérifier. Un test 10 km vert ne valide jamais le moteur entier ni la qualité sportive d'un plan réel.

- The reference snapshot is chosen only by `pickReferenceSnapshot` (`src/lib/referenceSnapshot.ts`): active snapshot, else date ↓, created_at ↓, id ↓. Why: same-date ties made screens and engines use different snapshots.
- Bike VLamax is locked as measured only with lab provenance or Staff-mode entry; unknown TTE reaches limiter detection as null, never 0; run TTE lives only in `tte_observed_min_run`. Why: estimates and missing data were presented as measurements.
- Snapshot save checks (ranges, power-duration order, threshold pace vs VMA) live only in `checkSnapshotForm` (`src/lib/snapshotTestDays.ts`) and run on both create and edit. Why: create and edit used to validate differently.
- Nolio TTE imports use selected measured timestamps from a dedicated session and a separate prior coach-validated threshold session, explicit units and continuous/exhaustion confirmations; missing streams or capped tests never fill observed TTE as a measurement; the period finder may only propose, "to check", the longest continuous effort ≥95 % of FTP/threshold pace as a minimum. Why: best records, elapsed session time and planned stops cannot measure threshold-to-exhaustion duration.

- The plan page engine selector defaults to IA and only adds DET-ENGINE through the shared `integrations/det/DetCoachPanel` (worker under `public/__det/v1/`); DET refusals are shown and never fall back to IA. Why: the IA path must stay untouched while DET reuses the page's exact configuration and limiter order.

- The race simulation page (`/race`), its athlete export and the predicted/actual comparison read only `lib/raceSimulation/raceCard` (bike = `raceBikePower`, standalone run = critical speed × (duration/40 min)^−k calibrated on Smyth & Muniz-Pumares 2020, run after bike = TFCL fractions of threshold pace, swim = CSS + 2–5 %, carbs from `raceFuel`: Mader carbohydrate burn at the race target (same model as the report fuel curve), +10/30 % margin for measured/estimated VLamax, capped by the duration ceiling (30–60 g/h from 1 h to 2 h 30, ACSM 2016; up to 90 g/h beyond, Jeukendrup 2014; the Academy shows only this rule, never the ambition-table `nutrition_*` values), the athlete's tested tolerance (`refs.carbTolerance`, 75 % of it when running) and floored on long races, then a whole-race glycogen budget); on-course detail from `raceDetail` (bike power by terrain as % of the NP target capped by % FTP per distance, run pace by grade at equal effort with Minetti 2002, passages, hydration via `computeHydrationProtocol`, a 15–20 min feed plan using the athlete's products and sweat test from `refs.raceProducts`/`refs.sweatTest` via `raceNutritionProfile`, type products otherwise; every product saved in a fiche joins the coach's library `productLibrary` in `profiles.layout_preferences.raceProductLibrary`, offered for other athletes); data come from `raceCardData` (effective refs, anchored grids, effective TTE); a missing value is listed with its fiche block, never replaced by a default; no simulation for StartToRun/5K, trail goes to `/simulation/trail`; results live in `athletes.refs.raceResults`. Why: six concurrent intensity models showed up to 50 min apart for the same athlete and unsupported objectives fell back to Ironman.
- Triathlon race-day bike power comes only from `_shared/raceBikePower` (estimated bike duration from FTP/weight or observed time, target bike TSS by distance/ambition, ambition/TTE cap via `capBikeRaceIF`); the target table, plan prompts and triathlon zones, race simulation and time predictor, and reports read it, never a fixed % FTP. Why: the same athlete received 143 W in reports, a TTE-capped value in plans and no watts in the simulation.
- Plan zones keep the Z1–Z7 vocabulary; the corrected grid (`src/lib/zones/anchoredZoneGrid.ts`) anchors every bound on the critical threshold (confirmed CP/CS, else a tested FTP/threshold pace via `field_sources` provenance from `zones/thresholdOrigin`, else the TFCL calculator's VMA %), never on the VO₂max/VLamax model, which only raises alerts. It is switched by `ZONE_GRID_MODE` (`zones/zoneGridConfig.ts`), **active ("anchored") since 24/11/2026**: plans (via `PlanAthleteData.gridSnapshot`), reports (`reportSportZoneSets`, sport-specific HR) and the dashboard zones card (`PlanZonesCard`) read the same grid; Garmin 5-zone mapping in `zones/garminZones.ts`. Why: a watch VO₂max or an estimated threshold must not move every athlete's zones.
- Races (name, distance, date, format) are managed only in the « Courses et objectifs » card of the dashboard's Fiche athlète tab (`AthleteRacesCard`, `updateRaceGoal` with readback); the Profil page keeps the main objective only, and adding an intermediate race never changes it unless the coach ticks « objectif principal ». Why: a race could not be renamed (« Valence » instead of Séville) and adding a B race silently switched the athlete's objective.
- Each upcoming race carries a coach-chosen priority (`lib/races/racePriority`, stored in `athletes.refs.racePriorities` by race id, chosen in the same card): A = season objective (several allowed), B = preparation race (short mini-taper, test or rehearsal), C = training session (no taper or activation, prescribed intensity, never all-out). Without a choice, a race of the main objective's distance is A and every other race stays « à classer » (a required brief field), never guessed. The Brief IA aims the plan at the first upcoming A (`pickMainRace` with refs), lists the other A, B and C races, applies triathlon/long-course rules when any A race needs them, writes the A/B/C handling rule, and asks the AI to save A and B as Nolio competitions with their goal level and C as notes. Why: Emanuela's marathon (A) was sent as B and her training races were run as races with pre-race activation.
