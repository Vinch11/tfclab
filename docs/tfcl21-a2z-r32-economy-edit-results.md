# R32 — Une estimation devient « mesurée » en rééditant le bilan CAP
29/12/2026. QA de la référence de planification, priorité Vince. [Protocole avant évaluation](tfcl21-a2z-r32-economy-edit-protocol.md) 6e2b00a09d1aa7dc5f1f38df1f9387959d1de8ec ; [runner isolé](../research/historical-physiology/tfcl21EconomyEditAudit.mjs) 6531b88342107f17a71ada0dcd5a340c6616f5d6. Stable ad01e92b6ba3635c85a87af1ceb7eef97c4941e7, départ recherche d4db0e82184a36d5235c9b9344fa4d29d2cfe9ea. L'erreur arithmétique explicitement corrigée dans le protocole avant évaluation A6 donne 45.

## Décision de qualité
**P1 provenance/complétude** : un bilan incomplet peut garder une ancienne valeur d'économie, ou enregistrer une estimation qui n'était pas présente en DB. Le prochain chargement lui attribue la source "measured". Ce n'est pas une mesure d'économie en oxygène, ni nécessairement une observation de footing. Impact réel des fonctions natives : score global interne de potentiel/readiness, confiance, complétude, catégorie ; transport score brut IA. Ne pas traiter la catégorie "Fiable" comme preuve scientifique. Le classement primaire/secondaire sur ces cas reste inchangé. Pas de prescription ou de plan généré dans cet essai.

**À conserver :** si les deux champs obligatoires de footing sont saisis, la formule courante est correctement recalculée (4/4 témoins), le validateur de formulaire rejette l'allure invalide (1/1). Les options duration/drift/FCmax gardent le comportement natif, sans prétendre leurs normes validées (R30).
**Correction isolée :** séparer ancienne valeur brute, score descriptif courant et estimation native facultative, sans les confondre avec CE ou avec une mesure. Une simple suppression du fallback à l'écriture ne suffit pas : l'enrichissement à la lecture recrée 8 scores sur les 11 sans score courant. Ne pas remplacer un problème de provenance par un autre. Aucun changement du facteur dans le stable, aucune modification du Brief.

## Résultats agrégés
16 scénarios préenregistrés synthétiques, zéro personne; 15 rééditions admissibles, 1 invalide bloquée par checkSnapshotForm. Pour les valeurs admissibles les cinq champs de score/footing respectent les limites numériques statiques du schéma; le validateur Zod et la DB ne sont pas exécutés.
- A1–A4 : 4/4 calculs renvoient null mais le patch natif conserve 70 avec label unknown; après enrichissement 70 source measured. Retrait de l'allure/FC n'efface donc pas le calcul obsolète.
- A5–A8 : 4/4 recalculs (70,45,65,50) exacts au sens de la formule, sans validation physiologique. Source measured donnée par le résolveur malgré caractère dérivé du score.
- B1–B5 : 5/5 colonnes brutes initialement nulles; lecture donne 39,85,65,39,65 (estimated_vma / estimated_pace / blend / estimated_vma / blend). Réédition écrit ces 5 valeurs avec label unknown; lecture suivante measured 5/5. B4 change VMA15→20 : valeur ancienne 39 sauvegardée, estimateur actuel donnerait 43. B5 supprime les deux ancres mais le score 65 reste. B6 sans ancre/score reste null. B7 score historique 65 non documenté reste et est marqué measured (ne pas conclure que la preuve réelle n'existe pas, seulement qu'elle n'est pas établie par ce row).
- C1 : allure "4:99" bloquée 1/1.
- 10/11 cas sans observation courante conservent/transportent un score (sur 15 cas admissibles, 10/15); 14/15 sources measured après lecture, dont 10/15 sans score courant. Les 4/15 à paire actuelle ne sont pas davantage une mesure CE.
- Candidat revue 15/15 : résultat de calcul courant ou absence, archive brute inchangée, modèle natif séparé, pas de qualification measured, zéro autorisation prescriptive. 4/4 témoins présents et 11/11 absences dans le champ courant. Contraste de simple écriture null + **lecture native** : 8/11 absences redeviennent un score. Le candidat doit protéger aussi la lecture/transport. Ne modifie pas les objets d'entrée.

## Conséquence diagnostique chiffrée
Même contexte synthétique et mêmes références après réédition, seul runEconomyScore inséré vs retiré quand non issu d'une paire actuelle. Exécution du détecteur unifié, computeReadinessFromInput / computeDecisionTFCL, et transport PlanAthleteData. Les scores sont internes legacy (computeDecisionTFCL version stub-2.1, disponibilité retirée et poids potentiel 1), pas des probabilités, ni une preuve de forme réelle. Le diagnostic synthèse lit readiness.readiness.score : son affichage effectif n'est pas testé.
 
| Cas | Natif stock/relecture | Score synthèse natif→contraste | Complétude natif→contraste | Signal |
|---|---|---|---|---|
| A1/A2/A3 | 70→70 measured | 75→62 | 86%→71% | catégorie solid→in_progress |
| A4 | 70→70 measured | 63→50 | 29%→14% | insuffisance dans les deux |
| A5/A6/A7/A8 | 70/45/65/50 | 75/66/73/68 inchangés | 86% inchangés | témoins |
| B1 | 39→39 measured | 59→58 | 43%→29% | VMA seule |
| B2 | 85→85 measured | 63→50 | 43%→29% | allure seule |
| B3 | 65→65 measured | 68→58 | 57%→43% | native dataIncomplete=false vs vrai flag du contraste |
| B4 | 39→39 measured | 61→60 | 43%→29% | 43 si estimateur recalculé |
| B5 | 65→65 measured | 61→50 | 29%→14% | ancres supprimées |
| B6 | null | 50→50 | 14%→14% | contrôle |
| B7 | 65→65 measured | 68→58 | 43%→29% | provenance non établie |
 
10/15 divergences sur score de synthèse (+1 à +13 points nativement), robustesse, complétude et confiance numérique (+14 à +15 points de %) ; 5/15 sur catégorie et label confiance "Fiable" vs "Indicatif", 1/15 sur flag données incomplètes ; 0/15 changement L1/L2. 10/15 divergences sur score transporté dans PlanAthleteData, sans appel de modèle externe. Le risque R30 (score transmis comme CE par une autre fonction) reste ouvert : le présent contraste ne l'évalue pas de nouveau. Pour les 4 témoins avec score de terrain, transport natif inchangé uniquement pour tester non-régression de la valeur, sans autoriser son usage en CE/prescription. Le score de terrain devrait rester descriptif, la synthèse potentielle avec les autres axes reste à auditer. Distinguer flag de complétude interne de la qualité clinique.
 
## Code versionné et reproduction
SnapshotManager.tsx : snapshotFormValues charge bruts, handleUpdate calcule et écrit economyResult.score ?? editingSnapshot.run_economy_score ?? null. CloudDataContext appelle useCloudData; useCloudData enrichit la lecture et la réponse de sauvegarde (fieldDayObservations puis enrichSnapshotWithRunEconomy). runningEconomySimple.ts : source measured pour tout score positif ; pas de distinction preuve de terrain / modèle réécrit. Le résolveur préserve correctement la séparation VLamax vélo/CAP dans son entrée, pas un remède à ce défaut. athleteDiagnosticInput/dashboardAnalysis transmettent la valeur sans l'origine, computeDiagnostic.ts la consomme dans rang/complétude/readiness et PlanAthleteDataFromDiagnostic la transmet. Code exact stable et expressions pertinentes du brouillon vérifiés, pas d'appel DB/React/LLM. Les différences de contrôle de version dans le hook et documentedAnchors du brouillon ne sont pas évaluées.

Node 24.24.0, runner avec 45 blobs Git SHA1 stricts (33 stable, 12 brouillon). Préparer les répertoires stable/ et branch/ aux refs de début et lancer `node research/historical-physiology/tfcl21EconomyEditAudit.mjs /chemin/aux-sources`. Deux sorties identiques SHA256 5a01c74dc7cc5b149c8fd8bf516a81b5f59c3ce37fce2bf458a50920445c0f4d ; blob altéré refus exit 1. Pas de fréquence clinique, donnée personnelle, validation physiologique ni décision de coaching validée. Pas de Nolio/Garmin, DB, Brief, stable, plan, classement, zones, séances, activation, fusion ou déploiement. 

## Suite
Sans refaire R30–R32, appliquer le même audit de conservation/provenance à un autre référentiel déterminant les intensités, prioritairement CSS natation (Pool Day, import/saisie, sélection, unités, zones, transmission IA/DET), en réutilisant les preuves R01–R20. La correction économie doit couvrir stockage ET lecture/transport avant toute intégration, soumise à accord explicite. Aucun nouveau seuil scientifique ni calibration.