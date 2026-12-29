# R-A2Z-11 — Triathlon et LCW : identité des étapes et compilation locale avant livraison
29/12/2026 — contrôle produit, pas validation physiologique. [Protocole avant évaluation](../research/historical-physiology/tfcl_a2z_ia_multistage_protocol.md) `4f47e06ccce6468d991983bfcd8231e705049664`. Main courant (endpoint branche) `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, PR #595 brouillon ouvert, head initial `07a0298a328765bc2ab4e35bc543c936e1aa8086`. La réponse PR mentionne base_sha 6921987f (ancienne référence, 27 commits derrière main courant selon compare), donc les blobs ont été comparés sur **HEAD main réel** et head brouillon, pas sur ce champ. 30/30 blobs du manifest runner identiques aux deux arbres et SHA1 locaux vérifiés. Aucun changement de code d'application.

## Vue coach / décision concrète
| Priorité | Contrat | Résultat et conséquence |
|---|---|---|
| Solide sur ce périmètre | Ancrage LCW seul, date de fin dimanche | 3/3 étapes correctes (natation vendredi, vélo samedi, CAP dimanche), sans fallback d'un sport vers l'autre. |
| Élevée | LCW B semaine 1 + triathlon continu A semaine 2, aucune course initialement | 0/4 occurrences attendues à la bonne date et discipline **après anchorRaceDays exercé seul**. Les trois étapes B du 8–10/01 sont transférées les 15–17/01 à la place du tri A du 17/01. Aucun A ajouté. |
| Élevée | Vérification du calendrier LCW final, cas synthétiques | 0/6 contradictions signalées par validateRaceCalendar, garde client (0 toasts) et garde serveur pure. Les deux témoins sont sans alerte spécifique. |
| Solide : garde d'intégrité | Compilation locale de textes natifs de compétition | 7/7 refus clairs (6 étapes LCW, 1 tri générique), **aucune dose parasite produite**. Mais aucune de ces occurrences n'est directement compilable en workout à partir du texte généré testé. Le serveur refuse le lot entier si une prescription échoue (branche du code, pas invocation). |
| Solide : structure explicite | Témoins vélo et triathlon explicitement segmenté | 2/2 compilations fidèles : 20 min vélo, puis 1900 m nat / 90000 m vélo / 21100 m CAP en trois segments. Durée distance inconnue en l'absence de cible vitesse, non fabriquée. |
| Solution isolée | Revue calendrier date/sport et nombre | 8/8 décisions attendues : 2 preview_only, 6 review_required. Aucun droit de prescription, aucune mutation. |

**Pour Vince :** dans un plan LCW, comparer les trois étapes aux dates réelles, et vérifier notamment qu'un LCW intermédiaire ne remplace pas l'épreuve A. Ne pas traiter une description d'épreuve comme une séance guidée : contrôler sa représentation et si nécessaire prévoir sa saisie manuelle selon le workflow coach existant. Ne pas forcer le parseur ni modifier les prescriptions pour contourner le refus. Ni intervention sur le stable ni envoi réel. Ces scénarios ciblés ne donnent pas un taux d'incident chez les athlètes.

## A — Contrôles finaux préenregistrés
Start lundi 04/01/2027, deux semaines, objectif synthétique LCW 703 fin dimanche 17/01. Toutes les valeurs/épreuves fictives. Les règles évaluées sont des faits de calendrier, non des seuils d'entraînement.

| Cas | Client validateRaceCalendar + delivery | Serveur planExportSafetyProblems | Prototype |
|---|---|---|---|
| 1 Trois étapes correctes | aucun signal | aucun signal | preview_only |
| 2 Aucune étape | aucun signal | aucun signal | review_required |
| 3 Vélo absent | aucun signal | aucun signal | review_required |
| 4 Natation/vélo intervertis | aucun signal | aucun signal | review_required |
| 5 Vélo doublé | aucun signal | aucun signal | review_required |
| 6 Entraînement vélo supplémentaire vendredi | aucun signal | aucun signal | review_required |
| 7 Ancre export +7 jours, date de course conservée | aucun signal | aucun signal | review_required |
| 8 Témoin tri continu un événement brick | aucun signal | aucun signal | preview_only |

Cause précise : `raceCalendarProtection.ts:15–22` exclut les formats non continuous de `datedRaceGoals`. Pour LCW seuls, 0 goal visible des deux validateurs de calendrier et aucune protection de jour d'étape. L'exclusion est intentionnelle (contrats multi-jours dédiés), mais cette frontière ne contrôle donc pas ces six contradictions; ne pas en conclure que tout l'app n'a aucun contrôle LCW. `ensureRaceDaySession` et les vérifications de fiches signature/présence semaine sont des contrôles séparés (ceux hors périmètre non exécutés), qui ne remplacent pas la vérification finale des trois dates/sports. Témoin continu : 1 goal visible, dimanche protégé race, vendredi/samedi taper. La revue compare la distribution date+sport et cardinalité des trois étapes (pas identité générale nom/id pour plusieurs events). Les warnings natifs sont préservés séparément, aucune interdiction globale ajoutée. Pas de modification d'un plan.

## B — Ancrage et compilation
`AITrainingPlanPage.tsx:1713` appelle `postProcessParsedPlan` → `computePlan.ts:493–494` anchor puis dedup. Exécution de l'extrait exact anchorRaceDays + helpers/deriveTriathlonZones/deriveRaceTargets/ambition, pas postProcessParsedPlan entier ni React. LCW seul : 15/01 swim, 16/01 bike, 17/01 run; 3/3. Mixte LCW B le 10/01 + 703 A le 17/01 : après insertion LCW en S1, branche continue voit S2 vide puis traite toutes les courses de la semaine voisine comme des candidates à déplacer (L285–317). Résultat S1 zéro, S2 trois événements étiquetés B ; 0/4 aux date/sport attendus; A non inséré. Dédoublonnage par jour suivant ne constitue pas un appariement par identité; il n'a pas été exécuté ici. Hypothèse nouvelle R11 : le déplacement peut porter sur un bloc complet multi-étapes, et pas seulement sur une course mono-sport comme R08.

`ensureRaceDaySession` (extrait exact de planReconciler.ts, dernier segment) génère trois étapes LCW ou un brick tri générique. Ce filet comporte des durées et consignes types : non attestées pour l'individu, aucune validation de l'intensité ou de la nutrition. `buildRaceStageHints` client reçoit objectif/ambition/ancres, pas raceFormat dans deriveTriathlonZones : différence LCW/continu des cibles non démontrée ici, ne pas déduire équivalence d'un transfert mécanique.

| Texte exercé | Sortie compile locale |
|---|---|
| Client LCW 1/2/3 (titre et notes synthétiques ancrés) | 3/3 refus : repère Jour J/date numérique n'est pas une dose précise |
| Filet LCW natation | refus : début descriptif dépourvu de dose exécutable |
| Filet LCW vélo | refus : début descriptif, pas de distance/durée précise dans la prescription |
| Filet LCW CAP | refus : format ambigu |
| Filet tri continu | refus : les segments Natation/Vélo/Course doivent être explicités |
| Témoin vélo 20 min | 1 segment, 1200 s, sport 14 |
| Témoin tri continu (3 distances explicites) | 3 segments, sports 19/14/2, 1900 / 90000 / 21100 m, aucune durée totale fabriquée |

Compiler : nolioStructureForSession (texte actuel, pas catalogue) → prepareCurrentSession → canonicalizeStructuredShape → normalizeStructuredWorkoutForNolio → summarizeStructuredWorkout. `AIPlanViewer.tsx:1380–1436` et `NolioSessionButton.tsx:105–137` câblent le même structurant et envoi. `nolio-send-plan/index.ts:1681–1688` compile le lot avant boucles d'écriture; en présence d'erreurs retourne sent:0. Aucune exécution route edge, credentials, accès données, API ou export. Le refus protège d'une prescription ambiguë mais crée une friction opérationnelle si un lot inclut une course descriptive. Solution à étudier : contrat séparé d'événement/description et entraînement structuré, revue coach expresse; surtout ne pas forcer conversion de note vers workout ni activer noStructuredWorkout sans politique de livraison autorisée. 

## Reproduction et limites
`TZ=Europe/Brussels node research/historical-physiology/tfclA2ZIAMultistageAudit.mjs /chemin/checkout-reference`. [Runner](../research/historical-physiology/tfclA2ZIAMultistageAudit.mjs) avant exécution `b035bc736558553ea10ef492a72e1f0332137c58`; correction uniquement du remapping import bare TS `852065bdbf64d77da9ebd64ae3166c8c02ca3925` (premier lancement bloqué import racePowerCap avant aucun résultat). Node 24.24.0, deux sorties identiques SHA256 `37e270a33f9c566f1a7edaaa9f85663fb914f2bc9776eade2d1aafe025260f07`, git blob runner `3fe18bb82095a6fc21c0e1e0acbdde64c1fdcfc0`, exit 0. 8/8 plans finaux et 9/9 occurrences compilation inchangés ; anchor natif opère sur copies synthétiques dédiées. Bibliothèque vide et appel catalogue interdit sur cas custom, toast capturé, corps natifs extraits, pas UI complète ni réconciliateur complet, aucune validation de performance ou preuve d'efficacité coach indépendante. Aucun contact, aucune donnée réelle Nolio/Garmin, aucune écriture ou activation.

**Suite R-A2Z-12 :** reprendre changements main entre 6921987f et ad01e92b (27 commits), en priorité `criticalSpeedFraction.ts` (76 lignes changées) et `athleteDiagnosticInput.ts` (11) / `factorStates.ts` / `compassFlow.ts` : vérifier les chemins réellement impliqués dans classement / Brief / ancrages zones, confusion de références et conséquences sur intensités. Puis versions VLamax CAP touchées (estimator, enhanced) sans réexécuter grilles C0/C1 déjà réalisées. Dossier A→Z ouvert; critères scientifiques inchangés.
