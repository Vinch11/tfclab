# R42 — Cycle de vie du TTE : nature de la preuve, sauvegarde et référence utilisée

30/12/2026 • **P1 qualité des informations : une édition sans nouveau test peut ressusciter une estimation legacy ou faire disparaître une vraie observation dans les calculs, et la réédition efface la preuve de date/protocole.** Limite : relecture et changements de stockage simulés, non fréquence réelle ou validation physiologique.

[Protocole avant évaluation](tfcl21-a2z-r42-tte-lifecycle-protocol.md) `f8f7effa671a6a3c1adcd89284f8133accf82fab` · [runner](../research/historical-physiology/tfcl21TteLifecycleAudit.mjs) `cb5be6697111e11f7043cc20e7aae6d9d11e5287`. Stable `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, départ `a5a11e41784f5627f85beac7dea47d3a695a020e`. Suite R41 ; distinct R13–15 (changement numérique CS/CP et garde 5%) : ici références d'intensité constantes sauf contrôle archive, **nature et identité de la preuve** lors de sauvegardes. R20 n'a pas été rejoué.

## Code réellement regardé et exécution

- `src/lib/fieldDayObservations.ts`: masque les estimations anciennes identifiables seulement si `created_at===updated_at` et mode non OBSERVED. CAP : note Track Day + valeur proche de la formule legacy; vélo : présence du marqueur de note. Retour anticipé sur toute modification de timestamp ou mode OBSERVED sans examen de la preuve explicite (testDate/ref/protocole).
- `src/hooks/useCloudData.ts`: appelle cette fonction en lecture initiale et après ajout/mise à jour, puis `enrichSnapshotWithRunEconomy`. Ajout valide/parcourt `snapshotSchema`, mise à jour valide patch partiel et envoie `cleanUpdates`. `validationSchemas.ts` : mode facultatif nullable, minutes 1–120 autorisées; pas de gate conjoint TTE/ancre. Observation avant écriture réelle, aucun Zod/DB/trigger exécuté.
- `src/pages/SwimPoolDayPage.tsx`, `TrackDayPage.tsx`, `BikeTrackDayPage.tsx`: champs métier des Days; Pool et Track n'écrivent pas mode/TTE. `daySnapshot.ts` : `completeDaySnapshot` reprend minutes mais pas `tte_mode`; complète en place (patch) ou crée; date TTE ne fait pas partie des TEST_DATED_FIELDS. Métadonnées explicites sont conservées dans B, sauf perte/actualisation ultérieure du formulaire. `saveDaySnapshot` exécutée avec callbacks locaux en mémoire, relecture de raw + patch et timestamps stipulés, projections synthétiques champs pertinents des Day (pas calcul UI des performances).
- `SnapshotManager.tsx` et `snapshotTestDays.ts` : extraits natifs préchargement TTE/date/ancre/organes, contrôle de formulaire, sérialisation (création/modification partagent `writeTte`); mode OBSERVED si valeur vélo non nulle. `writeTte` supprime les anciennes clés TTE, recrée seulement refW/refPaceSec actifs ou archive datée du bilan. Stable : `withTerrainSources` natif exécuté sans import terrain ni requête. Branche distincte sans ce module. Pas d'exécution React ou appel DB. 
- Exécutés : relecture native `fieldDayObservations` et `enrichSnapshotWithRunEconomy`; projections TTE Dashboard/Plan extraites de `dashboardAnalysis.ts` et `athleteDiagnosticInput.ts`; `computeTTEFromInput`, `detectUnifiedLimiter` avec autres facteurs contrôlés fixes (pas toutes les métrriques/Compass), `buildPlanAthleteDataFromDiagnostic` et table de référence native `buildTargetTable` via appel exact du hook `useAITrainingPlan.ts`. Contrat vélo R41 (`raceBikePower`). Deux passes sport par fixture, objectif CAP 10K ou tri 70.3 avec bike focus, pas de proxy chrono. 50/50 parité minutes/source/confiance et gap sur les projections Dashboard/Plan : divergence induite **en amont**, pas refonte du Brief.

## A — Le masquage legacy ne résiste pas aux transitions

| Cas | Stockage TTE | Relecture | Diagnostic TTE natif |
|---|---|---|---|
| A1 CAP legacy 50 | 50 | null | inconnu, 0 min |
| A2 même, seul updated_at change | 50 | 50 | observé 50, conf. .95, optimal |
| A3 compléter Pool Day sans TTE | 50 (patch ne touche pas TTE) | 50 | observé 50, conf. .95, optimal |
| A4 nouveau Pool Day depuis A1 masqué | absent | absent | inconnu |
| A5 CAP vraie 50, mode OBSERVED | 50 | 50 | observé 50 |
| A6 CAP39 sans preuve, ne coïncide pas avec formule | 39 | 39 | observé 39 (ne prouve pas observation) |
| A7 vélo legacy 40, LOAD | 40 | null | estimé 38 (FTP seule) |
| A8 seul updated_at change | 40 | 40 | encore estimé 38 (garde mode préserve diagnostic) |
| A9 A8, resauvegarde formulaire sans nouveau test | 40, OBSERVED | 40 | observé 40, conf. .95, gap limiting |
| A10 réelle vélo25 | 25, OBSERVED | 25 | observé 25 |

H1 échoue : 2/2 transitions CAP A2/A3 font réapparaître une valeur masquée, puis la qualifier observée sans preuve. 1/1 nouvelle création A4 ne la reprend pas (positif). A3 démontre le mécanisme de couplage avec patch réel de Day + relecture simulée; aucune affirmation que ce changement survient pour chaque mise à jour en production. A7/A8 garde vélo conserve estimation mais A9 promotion via réécriture mode, sans avertissement du formulaire. Priorité unifiée de ce montage A8→A9 : aerobic_engine→specific_endurance; impact TTE 0→15,61 et cible modèle vélo 190→191 W. A2/A3 : statut inconnu→optimal et scalaire moteur 0→50. A6 illustre que non-masquage n'est pas preuve de test. A5/A10 témoins positifs préservés.

## B — Observation vraie reprise d'une campagne

Base : vélo25 min à 250 W (date propre 12/12), CAP50 à 4:10/km (13/12), protocole et source stipulés, date bilan 15/12. Day 20/12 ne comporte pas de nouvelle tenue. 
| Cas | Mode en sortie | TTE effectif vélo | TTE effectif CAP | Puissance vélo modèle* |
|---|---|---|---|---:|
| B1 Pool compléter | OBSERVED (conservé) | 25 obs | 50 obs | 186 W |
| B2 Pool nouveau | absent du payload | 38 estimé | 50 obs | 190 W |
| B3 Track compléter | OBSERVED | 25 obs | 50 obs | 186 W |
| B4 Track nouveau | absent du payload | 38 estimé | inconnu 0 | 190 W |
| B5 Track nouveau CAP39 | absent du payload | 38 estimé | 39 obs | 190 W |
| B6 B4 + mode OBSERVED stipulé | OBSERVED | 25 obs | 50 obs | 186 W |
| B7 B2 + mode null stipulé | null | 38 estimé | 50 obs | 190 W |
| B8 B2 + mode LOAD stipulé | LOAD | 38 estimé | 50 obs | 190 W |

*Comparaison purement logicielle, **pas** conseil de puissance. H2 échoue : 3/3 nouvelles créations B2/B4/B5 reprennent les deux minutes **et** métadonnées (preuve toujours disponible) mais omettent mode; 2/2 complétions conservent mode et observations. Si le nouveau bilan lu a mode absent/null/LOAD (défaut DB non vérifié), 25→38 et limiteur spécifique endurance→aerobic_engine, impact 41,63→0 ; +4 W (186→190). B4 vraie CAP50 est masquée malgré métadonnée de protocole et date si timestamps égaux et nouveau mode non OBSERVED, parce que la durée coïncide avec l'ancienne formule. B5 CAP39 et B6 mode explicite démontrent les deux conditions de cette heuristique. N'est pas une proposition d'assigner OBSERVED systématiquement (cela créerait le défaut inverse A9). 

## C — Réédition, ancre et date de la preuve

- C1/C2 resauvegarde sans nouveau test (date maintenue / date seule repoussée au 30/12) : 4/4 objets de provenance TTE actifs (2 sports × 2 opérations) perdent **source/testDate/protocole**, gardent uniquement refW/refPaceSec. Valeurs et diagnostic inchangés. Le helper testDateOf retombe sur date bilan 15/12 ou 30/12 au lieu des dates propres 12 et 13/12. Ce helper n'est pas actuellement un gate TTE dans les callers audités; la conséquence constatée est perte traçabilité, pas un effet clinique. 
- C3 ref tenue vélo absente mais FTP250 présente, C4 ref tenue CAP absente mais allure seuil250 présente : **0 avertissement** aux deux contrôles formulaire, durées admises observées 25/50 conf .95. C5 allure tenue connue mais seuil absent : 1 avertissement non bloquant, CAP50 encore qualifiée observée/optimal. Trois scénarios sans paire ancre complète, 0/3 abstentions natives. Observation de durée distincte de TTE au seuil, aucune preuve d'invalidité réelle du test absent.
- C6/C7 tenue vélo25 à 210W pour FTP250 : garde natif 5% fonctionne 2/2, archive conservée hors calculs, pas de réintégration (le natif estime 38 parce que FTP existe). C7, archive datée 12/12 avant resauvegarde, devient 30/12 et perd protocole sans nouveau test. Préserver la preuve, ne pas supprimer un garde ni fixer un nouveau seuil de conformité.

## Revue descriptive et tests vérifiables

La fonction locale `reviewTransition` compare objets raw/relecture avant-après et signale réapparition/masquage, mode perdu, paire ancre incomplète, perte de source/date/protocole, modification date archive. Ne classe pas les athlètes, ne décide pas qu'une mesure est réelle grâce à la note/timestamp et ne change aucun diagnostic. 19/25 cas portent au moins un motif, 6/25 sans motif sur ce contrat (pas validation), 25/25 preuves originelles TTE conservées dans le rapport local, 0/25 autorisations, 25/25 entrées intactes. Recommander une provenance explicite par observation (source, sport, intensité, date/protocole, distinction mesuré/estimé/archivé) et préserver cette identité lors des deux modes. Distinguer une note retouchée d'un nouveau test, ne pas réutiliser une heuristique de timestamp comme validation d'observation. Correction et backfill éventuel nécessiteraient audit séparé avant intégration; aucune migration exécutée.

119 blobs Git exacts (61 stable/58 brouillon), Node 24.24.0, trois exécutions identiques (deux stable, une branche), SHA256 `8c380f35aeb5f6efc035a04a86bffffae11800fba3c2c80edd463ebb1eb959a5`; altération de fieldDayObservations refusée exit 1, stdout vide. Runner committé relu identique. Pour reproduire: arbres de fichiers aux refs ci-dessus dans ROOT/stable et ROOT/branch, chemin et hashes dans manifest du runner. `node research/historical-physiology/tfcl21TteLifecycleAudit.mjs ROOT stable` et `... ROOT branch`; stdout JSON, stderr logs. 
Limites : 25 fixtures, population humaine zéro, pas de test DOM/DB, modèle IA externe, worker DET, plan livré, classement réel ou preuve de validité TTE/protocole/efficacité. Pas d'accès Nolio/Garmin, histoire d'athlète, écriture réelle, activation, fusion ou déploiement. Brief et stable inchangés; gate scientifique préexistant inchangé. 
**Suite :** quitter le crible TTE (R13–15, R31, R40–42 documentés) et vérifier le trajet FC spécifique au sport de R34 dans le worker DET puis restitution, en examinant les annotations absolues en parallèle si dépendance directe. Si déjà couvert, établir synthèse des références à risques/repères utilisables et priorisation des corrections isolées, pas de recalibration physiologique supplémentaire. 
