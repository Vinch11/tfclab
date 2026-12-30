# R-A2Z-12 — Intégrité de la VC confirmée, du stockage au plan

**29/12/2026 — audit de qualité produit, risque élevé conditionnel, pas de validation physiologique.**

## Reprise et protocole

- PR #595 brouillon : head initial `1df1cea7004cf2c3e36856c2bf4bd8f63e72d548`. Branche main courante vérifiée `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, distincte du base_sha exposé par la PR. Les sources de cette version main ont été lues, non modifiées. 14 blobs exacts vérifiés SHA Git, 7 identiques et 7 différents du brouillon initial (voir manifest). Le runner exige donc un arbre de sources **main épinglé** plutôt que prétendre que le brouillon contient tous les changements main.
- [Protocole gelé avant exécution](tfcl-a2z-12-cs-confirmation-integrity-protocol.md), commit `1b7df81e451063517612a23c4e885089ae204c3d`.
- [Runner isolé](../research/historical-physiology/tfclA2ZCsConfirmationIntegrityAudit.mjs), commit `c0c3d94c0793d94733543c620d3a042a3860fb18` avant évaluation. Cibles VC course, fraction VC/VMA, seuil dérivé de VC et propositions : 17 cas synthétiques, contexte adulte CAP, date 29/12/2026 ; aucun athlète ni historique individuel. R02 vérifiait la provenance de la VMA ; ici on conserve cette ancre et on teste la cohérence du statut du calcul VC lui-même.
- Oracle : contrat natif de `criticalMetrics.ts` (confirmed = fit éligible + approbation); seuils de forme du `fitCriticalEfforts` natif, pas une nouvelle norme physiologique. Aucun recalibrage de l'intervalle de référence, aucune modification des gates scientifiques.

## Résultat logiciel

Le code d'écriture/fit est solide sur les 3 contrôles générés par les fonctions natives : 3/3 admis, même si avis texte séparé absent (l'approbation est stockée par status). Estimation non approuvée et rejet coach : 2/2 correctement écartés. **La relecture native, en revanche, fait confiance au status confirmed même si son dossier d'efforts ne justifie plus cette valeur.** Sur 12 mutations isolées, toutes passent les 9 surfaces d'admission ci-dessous ; la 10e garde (absence de comparaison directionnelle Compass) échoue également sur 12/12. Ce n'est pas leur fréquence dans le produit.

| Contrôle | Native conforme /17 | Candidat conforme /17 |
|---|---:|---:|
| recentRunningSpeed | 5 | 17 |
| readRunningCriticalSpeed.usable | 5 | 17 |
| criticalSpeedDiagnosticFields | 5 | 17 |
| ligne VC dans bloc classement natif (CAP adulte) | 5 | 17 |
| zone + conversions Compass | 5 | 17 |
| absence d'orientation si confirmed corrompu | 5 | 17 |
| texte Brief autorise % VC seulement si admissible | 5 | 17 |
| runningCsRatio transport PlanConfig | 5 | 17 |
| referencePace dérivée | 5 | 17 |
| criticalForSessions (propositions) | 5 | 17 |
| seuil indépendant préservé | 17 | 17 |
| **Total** | **67/187** | **187/187** |

Tous les défauts prédéfinis sont concernés : absence/liste vide/2 efforts, effort non confirmé, ID/durée dupliquée, sports ou conditions mélangés, durée hors politique, date individuelle future, pente modifiée à efforts inchangés, dernier jour incompatible. Le natif autorise 12/12 de ces cas même jusqu'au transport PlanConfig, seuil dérivé et proposition de réserve. Le candidat les bloque 12/12 partout, garde 3/3 témoins admissibles et 17/17 seuils indépendants. Observation conservée si disponible ; estimation ordinaire non approuvée peut rester descriptive/provisoire sans prescrire.

Exemple purement arithmétique : 3 efforts synthétiques avec pente 4 m/s, réserve 150 m, VMA 18 km/h donnent 14,4 km/h, fraction 80 %. Une pente stockée +5 % à preuves inchangées donne 15,12 km/h et fraction 84 % ; la convention native 1,01/CS passe de ~253 à ~240 s/km, une cible environ 13 s/km plus rapide sans modification des preuves. Ce n'est pas une prédiction d'effet réel sur un client.

## Trajet code réellement isolé

1. `criticalEfforts.ts:46–86` fit, `criticalMetrics.ts:23–36` production du statut, :46–65 parse/relecture, :82–110 seuil et propositions. Le parseur normalise même les efforts manquants à [] ; `recentRunningSpeed` ne refait pas fit et ne vérifie pas les efforts suffisants.
2. `criticalSpeedVma.ts:39–68` lecteur et nouveau helper partagé ; attesté par empreinte et assertion d'appel exact dans `dashboardAnalysis.ts:122` et `athleteDiagnosticInput.ts:137`. Ce partage est un progrès de cohérence mais propage la même omission.
3. `criticalSpeedFraction.ts` ligne Compass complète ; `unifiedLimiterDetection.ts:778–793` extrait classement dans contexte adulte CAP fixe (pas l'intégralité du diagnostic).
4. `aiBrief.ts:327–344` génération texte locale native ; `planBrief.ts:61–71` transport natif. Aucun appel de modèle externe, aucune séance générée/écrite, aucun agenda.
5. Candidat temporaire injecté en copie mémoire uniquement : contrôle forme/dates, refit natif, revalidation du stored slope/reserve et dernière date ; même garde pour seuil/reader/propositions, suppression de l'orientation provisoire sur confirmed non intègre. Tolérance relative 1e-8, pour égalité numérique avec le même fit et non pour erreur de mesure. Aucun code applicatif modifié.

## Tests et reproduction

Depuis un dossier contenant les sources main au SHA épinglé (ou tout dossier reproduisant les 14 blobs du manifest), exécuter avec Node 24 :

```sh
node --check /chemin/recherche/tfclA2ZCsConfirmationIntegrityAudit.mjs
node /chemin/recherche/tfclA2ZCsConfirmationIntegrityAudit.mjs /chemin/sources-main
```

Deux exécutions locales identiques, SHA256 stdout `6a1b3598816e157d580a5b46fb11516f8633ede5872884365ac1f54c52dd3a0c`. Altération d'un blob par ajout de newline : exit 1, stdout 0 octet avant calcul ; original restauré et SHA Git vérifié. 187 vérifications par variante ; syntaxe OK, aucune mutation source. Seuls imports runtime remappés, types TypeScript retirés ; horloge helper fixée ; frontières extraites documentées. Les 3 contrôles positifs, 2 abstentions et 12 mutants sont exclusivement synthétiques.

## Revue coach et limite

**Solide :** politique de fit existante, séparation mesure/estimation, rejet explicite, seuil indépendant conservé, helper partagé dans main. **À corriger en priorité :** en présence d'un dossier confirmé incohérent/incomplet, ne pas considérer la VC comme ancre automatique du plan. Si un doute apparaît, vérifier le protocole et les efforts déjà disponibles ; ne pas présumer un nouveau test ni invalider les athlètes historiques sans examen. Le scénario de corruption est conditionnel ; ni effet en production, ni fréquence, ni besoin systématique de migration démontrés. Le candidat strict peut écarter des bilans légitimes anciens, arrondis ou produits par un autre protocole/algorithme ; avant toute intégration, vérifier en tests synthétiques les chemins réels Track Day/édition/migration et les versions de sérialisation, distinguer « non documenté » de « invalide ». Le protocole ne modifie pas le traitement d'un avis réserve, hors périmètre.

Ce résultat ne fait pas une preuve d'exactitude individuelle, de validité de CS/VMA, de valeur prédictive ni d'efficacité coach. Les résultats R02 et antérieurs gardent leur portée au SHA testé : ne pas les transférer automatiquement aux modules modifiés. Le stable, classifications, plans, zones, séances et services restent intacts ; aucun accès Nolio/Garmin, aucune donnée personnelle, envoi, intégration, fusion ou déploiement. Suite : vérifier les autres consommateurs natifs de références de zone et actualiser la voie Signature CAP sur les blobs main modifiés, en priorisant un risque nouveau démontrable.
