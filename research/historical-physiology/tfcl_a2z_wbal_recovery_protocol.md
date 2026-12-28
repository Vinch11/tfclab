# R-A2Z-04 — W′bal, passages du diagnostic aux récupérations vélo
Préenregistrement gelé avant exécution, 29/12/2026, main@6921987fd14c43aa63943d45745623b30e43af8e, brouillon initial 3ee33fbf6272f9eb19fdf643651c32d540f7189f. Audit logiciel sur données entièrement synthétiques, aucune estimation individuelle réelle, ni plan enregistré.

## Hypothèse
Le rang W′ est protégé (R-A2Z-03) mais le post-traitement IA `applyWbalRecoveryRecalc` (computePlan.ts:540–545) et la bibliothèque `recalcWorkoutRest` peuvent ajuster un repos malgré CP/W′ signalé suspect, borné, non fini ou sans ancre FTP. Ils peuvent aussi afficher un repos optimal alors que le nombre de répétitions demandé dépasse le maximum de leur propre simulation. `toFiche` peut omettre l'avertissement de la bibliothèque et arrondir le chiffre. Tester les fonctions natives exactes, pas une reconstruction du modèle. La branche candidate d'audit uniquement doit laisser le repos initial inchangé, signaler une revue (pas une approbation de la séance initiale) si le modèle refuse ou contredit la dose, et conserver le calcul natif quand admissible. Aucune nouvelle norme physiologique : réutiliser les avertissements/qualité, limites natives et cohérence mathématique; good n'est pas preuve scientifique. Le candidat conservateur refuse l'automatisation si qualité != good, cpBounded ou W′ clampé; les valeurs finies brutes restent disponibles pour examen du coach. Une contre-indication ici est au recalcul automatique seulement.

## Matrice gelée
CP=250 W, W′=20 kJ par défaut : efforts 30/60/300 s à CP+W′/t, P5s=1000 W; FTP=240 W, poids=75 kg. Format identique en texte et en bloc catalogue, récupération passive, repos original noté en secondes. Pas d'athlète réel.
1. 4×60s @120%FTP R=120s.
2. 4×30s @130%FTP R=60s.
3. 4×180s @115%FTP R=180s.
4. 3×240s @160%FTP R=180s (coût première répétition > W′).
5. 12×180s @130%FTP R=180s (coût unitaire < W′ mais dose répétée à vérifier avec maxReps).
6. FTP=225 W (CP bornée), 4×60s @130%FTP R=120s.
7. FTP=280 W, même bloc (écart critique).
8. W′=4 kJ, 4×60s @130%FTP R=120s.
9. W′=9 kJ, même bloc (plancher).
10. W′=40 kJ, même bloc (plafond).
11. FTP absente, 4×60s @130%FTP R=120s (interdire substitut CP pour %FTP).
12. FTP absente, 4×60s @115%CP R=120s (ancre CP explicite, contrôle positif).
13. P30s/P60s absents, bloc n°1 (pas assez de points).
14. P30s=Infinity, bloc n°1 (hors JSON, défense mémoire, pas fréquence clinique).
15. 4×60s @90%FTP R=120s (sous CP).
16. Discipline course uniquement, bloc n°1 syntactiquement vélo, fiche/profile sport run (mauvais rattachement).
17. 2×180s @130%FTP R=180s (test d'affichage secondes), vérifier modèle, pas supposer son résultat.
18. P30s absent (2 points), bloc n°1 (qualité suspect au modèle natif).

## Critères numériques (prédéfinis, pas critères cliniques)
18 × 2 surfaces × 4 assertions = 144 par variante. Oracle: sur sport bike uniquement et résultat fini (CP, CP effective, W′, R²), qualité good, non borné/non clampé, référence FTP réellement présente si %FTP, puissance arrondie selon native; si supra-CP consulter prescribeIntervalRecovery natif avec 0W; autoriser seulement si récupération finie positive, maxReps ≥ reps demandées et coût de chaque rep < W′ effectif. C'est l'autoconcordance du modèle, pas la faisabilité biologique. Si aucun fit, sous CP ou hors sport : no-op, sans exiger d'alerte; si fit rejeté, FTP absente, dose contradictoire: revue explicite.
(1) décision mutation / abstention conforme à oracle; (2) repos livré (texte ré-parsé pour IA, valeur et résumé fiche pour catalogue) est le nombre exact de secondes natif proposé si autorisé, sinon le repos original; (3) si refus pour qualité/ancre/dose, avertissement explicite de revue sans annotation de personnalisation; (4) reps, puissance relative, durée de travail et référentiel intacts; second appel IA ne modifie pas une séance déjà traitée, entrée catalogue non mutée. Pour le rendu fiche vérifier réinterprétation du repos dans le résumé natif. Aucun format nouveau de séance : affichage secondes entier ou minutes exactes. Tout échec est rapporté; 144/144 requis candidat pour l'isolat, ne pas adapter les cas après résultats. Rapporter séparément divergences repos et dose, gains/pertes en secondes, maxReps vs reps, notifications visibles. Les annotations candidates signalent revue et ne prétendent pas au caractère sûr du repos initial. 
- Exécuter code natif complet CP, Wbal postprocessor et bibliothèque, extrait exact toFiche (sans initialisation catalogue), références de type vérifiées, sous Node 24, blobs SHA1 du stable et brouillon. Runner commit avant calcul. Deux runs identiques, SHA256 stdout. Aucun appel IA externe/DET, DB, plan réel. Les callsites computePlan/AITrainingPlanPage/usePlanAdaptation, toFiche et DET worker sont tracés statiquement; ne pas prétendre avoir testé les deux moteurs complets ni tous les exports. Les interactions avec les comptes de volume, puissance de récupération explicite et chaînes multi-blocs restent ouvertes. Aucune modification du stable.
