# R28 — IA : provenance du catalogue et remontée des alertes après assemblage
29/12/2026, audit A→Z, suite distincte de R27. Main exact `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, head d'entrée `f98c2439be257eb9a7056f07f6816d86caa56dc0`. [Protocole avant évaluation](tfcl21-a2z-r28-window-provenance-protocol.md) commit `b4089c7205a1119a1f2bef76397b3fe7012d1180`. [Runner](../research/historical-physiology/tfcl21WindowProvenanceAudit.mjs) `f0478d082ee8de3f1d03203d8dda28abafb97ef9`, blob `04db2bb851552d7717c07b34cca2726b2ba68638`. Population humaine 0, CAP, objectif Marathon/Trail, 12 plans de test de 6 semaines, trois fenêtres minimales. Aucun historique, LLM, réseau de livraison ni donnée personnelle.

## Résultat quantifié — risque élevé pour la revue coach
B5 doit comparer une occurrence au catalogue autorisé pour **sa fenêtre** (union des chunks du run), pas à toutes les fenêtres ni à la dernière seule. Oracle indépendant, insensible à la casse. 72 occurrences : 55 admises par leur liste, 4 non admises, 4 sans liste documentée, 9 exemptées par la règle B5 native (custom/sans ID).

| Contrôle | Détections exactes/4 conflits | Faux signalements/55 admissions locales | Conflits manqués/4 | Occurrences sans liste signalées comme hors catalogue/4 |
|---|---:|---:|---:|---:|
| Natif fenêtre par fenêtre (relocalisé) | 4 | 0 | 0 | 0 |
| Champ B5 du plan assemblé, destiné au viewer | 1 | 0 | 3 | 0 |
| B5 sur plan complet avec dernière liste (chemin save/edit) | 3 | 29 | 1 | 2 |
| Comparaison naïve à union de toutes les listes | 1 | 0 | 3 | 4 |
| Prototype isolé, scope de chaque fenêtre | 4 | 0 | 0 | 0 |

Les quatre occurrences sans liste sont explicitement non vérifiées dans le candidat; le B5 natif local renvoie pass/warning avec détail skip d'observabilité sur les deux fenêtres G/H, mais son convertisseur ne produit pas d'issue. **Un manque de preuve n'est ni admission ni hors-catalogue démontré.** Aucun faux signalement d'une occurrence custom/exempte dans les cinq variantes.

- A : toutes les fiches admises dans leur propre bloc. Après assemblage, les 4 fiches S1–4 sont hors de la dernière liste et B5 de sauvegarde les classe erronément comme hors catalogue. La comparaison à la dernière liste est un défaut de provenance, pas de qualité des fiches elles-mêmes.
- C : fiche C en S3 absente de la liste de W2, mais dans la liste de W3; alerte B5 existante en W2 perdue dans le champ assemblé et dans le check save utilisant W3, tout comme avec une union globale. E/F, une fiche admise ailleurs, sont également masquées par l'union. D seule (fiche D jamais admise) reste visible avec l'union.
- G (liste W2 absente) : 2 occurrences inconnues, le dernier catalogue les étiquette hors liste. H (dernière liste vide) : le check save B5 complet skip, sans vérifier les autres blocs. La fusion globale ne résout pas la provenance.
- **Sport ↔ objectif** (le contrôle natif ne traite ici que les marqueurs trail) : 4/4 contaminations dans les fenêtres locales, seulement 1/4 dans le champ assemblé du viewer. Cas I (S3) perdu; J (S1/S3/S5) seul S1 conservé; K objectif Trail 0, contrôle négatif. Aucune affirmation que le contenu trail est médicalement risqué ou que tous les autres contrôles seraient muets.
- Points solides à conserver : 12/12 couverture, 72/72 sessions, durée/texte/ID et ordre préservés, 12/12 sentinelles de quota transportées aux bonnes semaines S2/S4/S6 (36/36 marqueurs, **transport seulement**, pas validation de quota ni charge). 4/4 B5 et 4/4 sport/objectif détectés par les fonctions natives localement. Le défaut se situe après cette vérification.
- Candidat de revue : 12/12 cas selon oracle, 4/4 conflits B5, 4/4 absences de provenance, 4/4 contaminations sport/objectif, 55/55 admissions locales sans faux positif, 9/9 exemptions intactes; 8/12 cas à revoir pour ce sous-ensemble, 4/12 sans nouvelle alerte. 12/12 archives/entrées préservées, aucune prescription permise. Ne pas fusionner simplement les IDs ni écraser les résultats d'une fenêtre avec ceux de la suivante.

## Cas individuels
Les numéros sont globaux S1–6 (champs hook dernière fenêtre locaux conservés en JSON du runner).
| Cas | B5 oracle | B5 assemblé | B5 save liste dernière | B5 union | Provenance absente | Sport oracle / assemblé |
|---|---|---|---|---|---|---|
| A | — | — | 1,2,3,4 | — | — | — |
| B | — | — | — | — | — | — |
| C | 3 | — | 1,2,4 | — | — | — |
| D | 4 | — | 1,2,3,4 | 4 | — | — |
| E | 2 | 2 | 1,2,3,4 | — | — | — |
| F | 5 | — | 1,2,3,4,5 | — | — | — |
| G | — | — | 1,2,3,4 | 3,4 | 3,4 | — |
| H | — | — | — (skip) | 5,6 | 5,6 | — |
| I | — | — | 1,2,4 | — | — | 3 / — |
| J | — | — | 2,4 | — | — | 1,3,5 / 1 |
| K | — | — | 2,4 | — | — | — (Trail) |
| L | — | — | 1,2,4 | — | — | — |

## Trajet code effectivement vérifié
- `prepareGenerationContracts.ts` 365–378 : union des dumps phase/chunk, **avec ajout de allCatalogEntries en fallback** ; audit porte sur allowlist fournie à B5, pas preuve réseau que chaque ID a été vu du LLM. Ce fallback mérite validation séparée sur artefacts synthétiques.
- `useAITrainingPlan.ts` 794 : chaque préparation remplace `lastAllowedCatalogIdsRef.current`. 1333–1400 : `validateSportObjective` et B5 réellement appelés, issues dans parsed/hook; B5 précis retire la trace finale redondante `catalog_id_no_safe_neighbor`. Runner exécute la déduplication exacte sur traces duplicatives synthétiques (pas de réconciliateur exécuté). `windowRepairIssues` exact ne récupère pas les champs B5/sport séparés.
- `planWindowRegen.ts::mergeWindowIntoPlan` propage les quotas et renumérote semaines/séances/weeklyQuotaIssues, mais spread currentPlan laisse les champs B5/sport de la première fenêtre. `generatePlanWindowed` 1797–1857 ne resynchronise que le hook quotas (B5/sport hook dernier bloc, numéros locaux, vérifié statiquement). `computeFinalValidationIssues` ne recalcule ni B5 ni validateSportObjective. Le fait que finalValidation réexécute d'autres contrôles ne prouve pas qu'ils remettent la bonne provenance.
- `AIPlanViewer.tsx` 1628–1682 affiche ces champs B5/sport, sans recomparaison avec le contexte d'injection; autres checks catalogue/charge existent. `AITrainingPlanPage.tsx` 2339, 2531–2534 et 4704 : B5 recalculé sur plan complet avec ref du dernier catalogue lors sauvegarde/édition. Le runner exécute la fonction de ce check, pas les dialogues, le save, la base ni le rendu React; aucune prédiction de refus effectif ou de contournement de toutes les alertes.
- `qa/checks.ts` B5 + convertisseur et `mergePlanChunks.ts::validateSportObjective` exacts (extraits), `jsonPlanToParsedPlan` et `completePlanCoverageIssues` exacts, mergeWindow exact. Les 304 cartes du tableau de base natif sont extraites sans enrichissement ; les quatre IDs sont présents. Attribution catalogue map vide (sans génération, diagnostic des exclusions seulement). Classification des raisons d'exclusion dépend de ces métadonnées partielles; **aucune conclusion sur la compatibilité des cartes avec ces doses/objectif, le catalogue final enrichi, B13–B15 ou le processus réel de réconciliation**. Même fiche compatible structurellement ne prouve pas qu'elle figurait dans la bonne liste. Aucun test de qualité de plan complet.

## Reproduction, décision et suite
Exporter les 13 blobs Git exacts figurant dans le manifeste du runner à main épinglé (SHA1 vérifiés avant chargement), Node 24.24.0 : `node research/historical-physiology/tfcl21WindowProvenanceAudit.mjs /chemin/source-main > result.json`. Deux exécutions exit 0 stdout identique SHA256 `92fa79efad3ccb18fe076a69fc1c55b1a941e4ec37dc2927a7f2d1173b79fda4`. Re-fetch runner identique au local; altération checks.ts refusée exit 1 stdout vide. 
**Proposition isolée** : conserver liste/révision/objectif et bornes de chaque génération (ainsi que provenance effectivement sérialisée à vérifier), revalider une copie de chaque scope après assemblage/édition, remonter les alertes locales en numéros globaux, ne jamais réutiliser une liste d'un autre bloc; en cas de révi­sion partielle, préserver scopes intactes et traiter explicitement les preuves manquantes. La projection ne modifie rien et n'autorise rien. Priorité suivante : audit de remplacement partiel et réouverture legacy (provenance des fenêtres pas persistée/validée), puis correction isolée intégrale dose/contrats et évaluation réservée. Ne pas réexécuter la même grille sans nouvelle hypothèse. Aucun accès Nolio/Garmin, écriture, stable, DET, Brief, plan, intégration, fusion, activation ni déploiement. Aucun critère scientifique passé, pas de validation physiologique ou d'efficacité coach.
