# R-A2Z-05 — Durées, charge et restitution structurée après W′bal
Préenregistrement gelé avant exécution, 29/12/2026, main@6921987fd14c43aa63943d45745623b30e43af8e, brouillon initial ef1cace32ddecd7604062f8e99b53a5c2fe3bebe. Audit logiciel, données entièrement synthétiques, aucune estimation individuelle ou opération de livraison réelle.

## Hypothèse et contrat
`computePlan.ts:532–545` calcule le récap hebdomadaire AVANT réécriture W′bal; `parseSessionDurationMin` préfère durationMin, sinon heuristique legacy. Viewer, PDF et contrôle charge en aval lisent aussi ce champ. L'export structuré du contenu (`nolioStructureForSession` puis grammaire native `parsePrescription`) peut diverger ou refuser les annotations de traçabilité W′bal. Tester si la modification d'un repos laisse un volume obsolète, si le contrôle de charge voit l'écart, et si la structure demeure parsable. Une structure non parsable est une impossibilité de vérifier l'export local, pas preuve d'un envoi Nolio refusé/accepté. Ne jamais appeler Nolio.
Solution isolée mono-bloc : prévisualisation transactionnelle, source inchangée, métadonnées de traçabilité hors texte de prescription. Si original textuel complet admissible et total initial cohérent, reprendre le calcul natif des repos après garde R-A2Z-04 (qualité good, CP non bornée, W′ non clampé, ancre et maxReps). Garder exactement les secondes proposées, recalculer la durée et les contrôles de charge sur copie. Toute modification effective, donnée manquante, incohérence, export non vérifiable ou dose refusée demande revue explicite; ne pas autoriser d'envoi. Réserver « cohérent » au contenu vérifiable sans changement, jamais à une approbation biologique. Pas d'auto-réparation de volume ni de modification du stable.

## Cas gelés
Courbe synthétique CP250 W, W′20 kJ, FTP240 W, P5s1000W, poids75kg, P30/P60/P300=CP+W′/t; récup passive. Pour 1–9 et 13 : échauffement 15min Z1, Main précisé ci-dessous, retour au calme 10min Z1; R= en secondes entre répétitions (n−1, convention de la grammaire réelle). Aucun autre bloc que ceux déclarés; titre sans durée. Un cas = semaine cible avec une séance, sauf 13. Plafond coach sur le total avant mutation (si durationMin absente : total arithmétique initial connu ou 45min si inconnu); seuils natifs d'alerte conservés.
1. 4×60s @120%FTP R=120s, déclaré 35min.
2. 4×30s @130%FTP R=60s, déclaré 30min.
3. 4×180s @115%FTP R=180s, déclaré 46min.
4. 4×180s @130%FTP R=30s, déclaré 38,5min (risque dépassement plafond).
5. 4×30s @130%FTP R=30s, déclaré 28,5min (repos déjà égal au calcul prévu).
6. 4×60s @90%FTP R=120s, déclaré 35min (sous CP).
7. même 1, P30s/P60s absents, déclaré 35min (no fit).
8. même 6, durationMin absente (total textuel exact).
9. même 6, déclaré 25min au lieu du total textuel 35min (plafond 25).
10. CAP : échauffement 15min Z1, Main 6×400m @Z4 R=60s, retour calme 10min Z1, durationMin absente (temps inconnu).
11. même 10, durationMin=45min (déclarée, pas vérifiable par calcul exact de distance).
12. vélo « Endurance Z2 » uniquement, durationMin absente.
13. même 6 avec une séance renfo déclarée 45min et repos sans durée (endurance =35, renfo=1).
14. compétition vélo déclarée 60min et texte « 60min Z3 » titre « Course objectif » (compétition 60, entraînement 0).

## Critères numériques gelés avant essai
- 14 × 5 contrôles binaires (70) par variante : (1) temps structuré local final conforme à arithmétique des cas complets (WU+reps×durée+(n−1)×repos+CD; pour distance/incomplet aucun temps exact inventé); (2) temps hebdo endurance/compétition et compteur durée manquante concordent avec temps exact, ou explicitement inconnu/revue si non attestable (déclaration seule distincte). (3) plafond charge et contrôles sur contenu final cohérent, ou explicitement non vérifiable/revue si temps inconnu ; pour cas 4/9 contrôler le dépassement réel selon tolérance native max(5min,10%). (4) contrôle de cohérence/revue montre écart de durée, grammaire non vérifiable, modification ou absence, sans prétendre au statut validé; pour natif évaluer ce que les fonctions existantes exposent (warning de charge et missingPrescriptionDetails), pas inventer une alerte. (5) reps, durée de travail, intensité, référentiel et WU/CD inchangés, source candidate et autres séances non mutées; test natif ne change que repos/annotations.
- Pour 1–5 comparer aussi avant/après repos réel et delta arithmétique des seules récupérations; distinguer arrondi de la prescription native de la valeur proposée par le modèle, ne pas accuser écart de durée quand seule l'annotation empêche le parser. Pour 6–14 sans mutation attendue, ne pas fabriquer de changement; cas 7 no fit : repos initial préservé sans validation du fit.
- 100% attendu candidat dans cet isolat de prévisualisation; reporter cas non vérifiables comme tels, pas comme export réussi. Tous les écarts et éventuels échecs documentés. Deux exécutions identiques, SHA256 stdout, blobs stable/brouillon vérifiés. Exécuter code natif complet CP, W′bal, `weeklyTimeBreakdown`, `coachVolumeValidation`, `nolioStructureForSession`, `nolioPrescription`, `sessionPrescriptionQuality`, extractions exactes de `parseSessionDurationMin` et bloc récap-before-recalc de computePlan. Le reste du pipeline, navigateur/PDF/serveur Nolio/DET n'est pas exercé ; chemins de restitution tracés statiquement. Runner commis avant calcul. Aucun changement de données, zones, seuils, statut de validation scientifique ou de livraison.
