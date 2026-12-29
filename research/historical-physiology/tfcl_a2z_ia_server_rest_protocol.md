# R-A2Z-09 — réconciliation serveur IA : jours de repos et limites journalières
Préenregistrement avant exécution, 29/12/2026, référence main ad01e92b6ba3635c85a87af1ceb7eef97c4941e7, brouillon adc78941713456d1e09e9b7286d511259683909e. Question nouvelle (distincte de R08) : le réconciliateur serveur JSON compte-t-il un placeholder repos comme une séance et peut-il empêcher une réparation licite du plafond coach, ou maintenir repos + activité le même jour ? Inspection initiale : `countEmptyDays` ignore rest, `findTargetDay` et le compteur de déplacement ne semblent pas l'ignorer. Tester les fonctions natives versionnées, pas une réimplémentation. Aucune personne, historique, API IA, Nolio, écriture ou génération réelle. Catalogue vide (aucune insertion : minima par sport 0), pas de test de dose physiologique. Configurations de quota synthétiques déclarées par le coach, pas normes d'entraînement.

## Jeu gelé
Semaine 1 fictive, jours L–D; toutes les séances actives sont custom (sans ID), 30 min sauf course 50 min; deux séances de même jour ont titres distincts, Z2, non-key sauf explicitement key. Les jours sans activité portent un repos 0 min. Layout hard rest uniquement où précisé, pas de restriction ailleurs; minFullRestDays par défaut 0. Max par jour et repos sont des contraintes d'entrée, non seuils biologiques. 
1. max1, L deux faciles, possible, déplacer une.
2. max1, L course + facile, semaine load (course déclarée intermédiaire), possible, déplacer facile, course inchangée.
3. max1, L deux key intouchables, impossible : revue.
4. max2, L trois dont deux key, possible, déplacer facile.
5. même #4 min repos 6, impossible : revue.
6. même #4 mais Mar active facile, min repos 5, possible : déplacer facile vers Mar.
7. max1 L deux faciles, Mar–D repos coach protégés, impossible : revue.
8. max1 L une facile, conforme, aucun mouvement.
9. max1 L deux faciles, Mar repos coach protégé, possible, déplacer une ailleurs que Mar.
10. semaine race, max1 L course+facile; aucune réparation automatique de la semaine race, revue de la contradiction (pas de verdict sur la charge de compétition).
11. max1 L deux faciles ET placeholder repos L, contradiction explicite en entrée, revue plutôt que masquer cette information.
12. semaine race, max1 D course seule, conforme et inchangée.
 
## Critères fixés avant essai
- C1 : sur les cinq cas réparables #1,2,4,6,9, exactement une séance mobile déplacée, pas de duplication ni perte, ensemble actif intact hors jour, quota journalier respecté, repos coach protégés et minimum respectés, pas de repos mêlé à une activité, sept jours couverts en sortie; événement et key inchangés. Tous exigés : 5/5, car contraintes explicites et déterministes, zéro tolérance aux contradictions.
- C2 : #8 et #12 restent inchangés, deux sur deux.
- C3 : #3,5,7,10,11, tous cinq doivent faire l'objet d'une revue; relever le nombre de diagnostics/repairs structurés, distinguer traces info et warnings, ne pas transformer un warning stable en refus. Mesurer aussi jours mêlant repos/activité, dépassement et perte de repos.
- Contrôle métamorphique : pour #1,2,4,6,9 seulement, retirer les placeholders des entrées identiques sur copie (pas un plan livrable), mesurer si mouvement du natif diffère et si les contraintes actives sont respectées. Rien réajusté au test.
- Candidat local en deux temps : sur entrée contradictoire bloquer revue sans correction; sinon sur copie retirer uniquement placeholders 0 min, appeler réconciliateur natif, reconstruire couverture par placeholders vides sans toucher aux séances actives; si une contrainte demeure, ou séance protégée déplacée ou contenu altéré, état review_required et aucune proposition présentable. Semaine race sans mutation, mêmes contrôles de contradiction déclarée; C1 5/5, C2 2/2, C3 5/5, 0 prescription, aucune mutation des entrées, 2 exécutions identiques. Ce test n'établit pas l'efficacité coach et ne s'applique pas à une semaine compétition multi-étapes ni aux prescriptions longues, insertions catalogue ou charge progressive. Conserver les alertes/traces natives, ne pas remplacer les contrôles de livraison.
- Cartographier appel serveur jusqu'au merge/stream et vérifier si client dispose d'un autre filet (lecture exacte; pas de prétention à un test complet du serveur). Si manque de dépendance, exécuter uniquement extrait exact avec empreinte et échec fermé pour les branches hors périmètre, documenter toute limite. Aucune sortie réelle, aucune intégration autorisée.

## Addendum avant toute évaluation — dernier filet client
Lecture de `runReconciler`: `enforceAthleteConstraints` précède `enforceMaxSessionsPerDay` ; ce dernier ignore les placeholders mais ne reçoit ni plancher repos ni layout. Évaluer en plus son extrait natif exact sur la sortie serveur des mêmes douze cas avec le plafond transmis, sans appeler le reste de React. Le même oracle C1–C3 s'applique; relever si le filet client corrige la densité mais déplace une séance vers un repos protégé, sous le plancher, ou une key (en particulier #3,5,7,9). Le filet calendrier postérieur n'est pas rejoué; aucun verdict sur la totalité du parcours. Les cas, critères et prototype restent inchangés.
