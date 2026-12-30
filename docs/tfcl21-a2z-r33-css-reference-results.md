# R33 — CSS natation : calcul correct, preuve et contrôle de la référence à renforcer
29/12/2026. [Protocole avant évaluation](tfcl21-a2z-r33-css-reference-protocol.md) 9699d127da0f2e25a86369e0178b67c4875ffe61 ; [runner isolé](../research/historical-physiology/tfcl21CssReferenceAudit.mjs) a99ea9f9639812065ef1858d734c6307c3e9a3a0. Stable ad01e92b6ba3635c85a87af1ceb7eef97c4941e7, départ recherche c2a7543f9c69448af73eb50c80fa84f07877849c. R21 et R25/R25b non réexécutés. 24 scénarios synthétiques, zéro personne.
 
## Décision pour le coach
**À préserver :** la CSS du Pool Day est bien la pente vitesse du modèle distance–temps (T400−T200)/2 en secondes/100 m, et les cibles se recalculent dans les bonnes unités. Les tests de cohérence ne démontrent ni maximalité des efforts, ni reproductibilité humaine, ni équivalence CSS/MLSS/LT. Le protocole natif cite Wakayoshi et al. 1992 et Dekerle 2005 ; ces citations ne suffisent pas à certifier le seuil lactique individuel. Ne pas revalider la CSS à partir de zéro ni exiger de nouveaux tests quand une référence coach documentée suffit.
**P1 qualité d'entrée :** contrôler cohérence du couple et domaine sur toutes les sources, y compris le fallback profil. Conserver chronos et source; si la cohérence ou le protocole est indéterminé, revue avant cibles chiffrées. Une CSS déclarée peut être utilisée après confirmation documentée du coach; ne pas la nommer mesurée automatiquement.
**P1 date/provenance :** ajouter metadata css et date du Pool Day dans le contrat des bilans multi-sport, propager date réelle ; ne pas assimiler date de la fiche et date du test. La CSS peut être calculée correctement mais mal référencée. 
**P2 présentation** : un temps proche de la minute suivante est affiché 1:60 dans la page au lieu de 2:00 ; la valeur brute reste correcte.
 
## H1, 12 couples
12/12 formules conformes à l'oracle exact (tolérance 1e-8 s), dont deux absences calculables comme 0 dans code (A8/A9, pas de CSS, bouton désactivé). Bouton natif 10/12 actifs, domaine de schéma préexistant 50–200 : 8/12 (arithmétique/range seulement). 3/8 couples dans le domaine avec réserve négative ou nulle ; 2 autres hors domaine mais bouton actif, le schéma statique les rejetterait (pas d'exécution Zod). La vérification stricte de signe est une contrainte du modèle, pas d'estimation clinique : si T400 < 2T200, la pente implique D′ négative et CSS plus rapide que les moyennes des deux efforts ; égalité donne réserve nulle et demande revue, pas une preuve d'invalidité biologique.

| Cas | T400/T200 (s) | CSS native (s/100m) | Revue |
|---|---|---|---|
| A1/A2 | 340/160 ; 320/148 | 90 ; 86 | pente cohérente |
| A3 | 460,4/221 | 119,7 ; rendu 1:60 | arrondi total → 2:00, valeur inchangée |
| A4/A12 | 380/180 ; 520/240 | 100 ; 140 | pente cohérente |
| A5/A6 | 300/160 ; 230/120 | 70 ; 55 | CSS plus rapide que les deux moyennes |
| A7 | 320/160 | 80 | pente à réserve nulle |
| A8/A9 | 200/210 ; 340/0 | absent | calcul rejeté natif |
| A10/A11 | 240/220 ; 680/230 | 10 ; 225 | hors domaine déjà défini |
 
Candidat 12/12 dispositions conformes : 5 pentes cohérentes dans domaine (référence pour revue, pas admission automatique), 7 à examiner/absentes ; 5/5 affichages valides contre 4/5 natifs. Aucun nouveau seuil ou poids.
 
## H2, 12 cas de sélection / sauvegarde / date
Exécution native saveDaySnapshot avec callbacks mémoire (pas de sauvegarde réelle), resolve getEffectiveRefs, testDateOf, transport PlanAthleteData, buildTargetTable et deriveTrainingZones, bloc natation de buildCanonicalRaceCard (IM). 
| Cas | CSS effective native | Date native / date attendue du test | Observation |
|---|---:|---|---|
| B1 premier Pool 29/12 | 90 | 29/12 / 29/12 | calcul valable |
| B2 complète Bike 20/12 | 90 | 20/12 / 29/12 | date vieillie de 9 j |
| B3 reprend Pool 20/12 dans Bike 29/12 | 90 | 29/12 / 20/12 | date rajeunie de 9 j |
| B4 même avec date explicite 19/12 | 90 | 19/12 / 19/12 | provenance préexistante conservée |
| B5 remplace Pool 20/12 par Pool 29/12 | 100 | 20/12 / 29/12 | date vieillie de 9 j |
| B6 Bike après fenêtre 42j depuis 01/11 | absente | n/a | pas de reprise hors fenêtre |
| B7 déclaration manuelle 95 vs profil 105 | 95 | date de fiche seulement | la priorité active fonctionne, preuve distincte |
| B8 bilan vide, profil 105 | 105 | inconnue | fallback explicite à documenter |
| B9 profil 15 seul | 15 | inconnue | hors domaine, pourtant plan 19 s/100m |
| B10 bilan 45 + profil 105 | 105 | inconnue pour 105 | diagnostic brut dashboard 45 vs effective 105 |
| B11 bilan du 02/01/2027, lecture 29/12 | 90 | futur | sélection sans borne |
| B12 CSS saisie 100 après Pool 90 | 100 | date fiche seulement | chronos 340/160 conservés, contradiction non signalée |

5 tests à date de preuve connue : 2/5 concordantes nativement (B1/B4), 3/5 erronées, 5/5 avec metadata dans projection candidat. B6 absence correcte. 3/12 divergences entre projection brute dashboard et effectiveRefs (B8/B9/B10), vérification de champs exacts, pas de rendu complet. 6/7 autres cas (B7–B12) donnent zones et cibles absolues non revues; B6 seul absent. 11/12 cartes natation positives portent « CSS mesuré », dont six sans preuve comparable admissible ou en conflit dans le scénario. La valeur de test elle-même est calculée, pas directement mesurée comme seuil. La candidate n'altère pas pipeline/prompt existants; elle sépare les dispositions, résout référence de cinq tests documentés dans la projection et n'envoie aucune cible chiffrée pour sept autres cas (12/12). Les données brutes et les autres champs sont conservés (FTP 250 W dans les quatre cas de Bike pertinents), aucune suppression réelle et aucune exigence de nouveau test. Les références manuelles validées ultérieurement doivent être traitées comme telles.
 
### Implication plan
La table génère l'intervalle de CSS_race = CSS±2 s, le bloc canonique IM fixe CSS+4 s. Dans les 5 tests cohérents, 4 × CSS90 (1:28–1:32 vs 1:34/100m), 1 × CSS100 (1:38–1:42 vs 1:44). Les conventions ne sont pas unifiées : le second repère est une allure IM explicite, le premier une bande CSS_race générique ; ne pas affirmer qu'ils sont le même objet ni que le plan effectif les confond sans exécution. Même chose pour grilles % vitesse CSS et offsets absolus : cohérence interne des calculs testés, aucune validité des zones démontrée. Cas extrême B9 : 15 s CSS → bande 13–17 s/100m, IM 19 s/100m, grille absolue produite ; c'est un défaut de contrôle de qualité, pas le niveau déclaré d'un nageur réel. DET : trace du transport statique et limites R25/R25b, pas de nouveau run du worker.
 
## Traçabilité, limites et reproduction
SwimPoolDayPage.tsx : num, calc, canCreate, payload critical_metrics.poolDay ; aucun metadata css dédié. daySnapshot.ts : CSS dans DAY_CARRIED_FIELDS mais pas TEST_DATED_FIELDS, testDateOf retombe sur date du bilan. effectiveRefs.ts valide bornes du snapshot mais ne les applique pas au profil; referenceSnapshot sans date de coupure. SnapshotManager modifie CSS indépendamment de la paire mémorisée (extraits natifs parseNum + withLabExtras + criticalEnvelope pour B12). athleteDiagnosticInput utilise refs.css, dashboardAnalysis raw et effective distincts, planConfigBuilder transmet scalaire, targetTable et prompt consomment ce nombre positif. Branch/stable concordants sur les chemins examinés; les différences de fichiers environnants non pertinentes ne sont pas couvertes. 
53 blobs Git SHA1 stricts (37 stable, 16 brouillon). Node 24.24.0, runner avec deux dossiers stable/ et branch/ aux refs initiales, `node research/historical-physiology/tfcl21CssReferenceAudit.mjs /chemin/aux-sources`. Deux sorties identiques SHA256 36ebac68e8b3bf6889c64c703ee2cb89d3a2bfa3000af1da7e0373280a3363dc; altération refusée exit 1. Tests du code exact/extraits, locale et dates de fixtures, pas de navigateur, Zod, DB, LLM, moteur DET complet ni plan généré. Aucun historique réel, donnée personnelle, accès Nolio/Garmin, écriture/activation réelle, changement Brief/stable/zones/plans/classements, fusion ou déploiement. Critères d'admission scientifique inchangés.

Prochaine action : vérifier cohérence de la provenance des références manuelles/importées CPF/CS/FTP/PMA/VMA ou zones en cas de conflits restants, en partant du registre. En natation la réparation des données de référence est séparable de R25 transport DET; l'arbitrage CSS_race vs allure IM et provenance de test dans prompt sont ouverts. Ne pas réexécuter la grille R33 sans hypothèse nouvelle.