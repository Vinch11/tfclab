# R20 — Une allure de seuil annoncée à l'IA n'est pas nécessairement celle de la Z5 rendue

**29/12/2026, audit qualité produit (P1 : incohérence d'intensité CAP).** PR #595 brouillon. Main de référence `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, head d'entrée `01f0b9dd9e99da8b1ce384519d65e250d3c2edd6`. [Protocole avant évaluation](tfcl21-a2z-r20-z5-threshold-protocol.md), commit `8005d7a720f3a24c41f46d46f2700dc0b67b55ca` ; [runner isolé](../research/historical-physiology/tfclA2ZRunZ5AnchorAudit.mjs), commit `8b23b178234bc2ca62687ff5d28afb1890927017`. Population humaine = 0, sport CAP, 81 scénarios synthétiques gelés. Pas d'estimation depuis des historiques.

## Ce qui est solide, ce qui diverge

La table native et son rendu sont généralement cohérents. L'assemblage du prompt ne respecte pas cette source unique dans le bloc seuil :
- `src/lib/diagnostic/athleteDiagnosticInput.ts:47,153` utilise `referencePace` : une CS non confirmée/expirée ne fournit pas son seuil dérivé. `computeDiagnostic.ts:401–455` donne un ratio vitesse-seuil/VMA dit « observed » (proxy, pas %VO₂ ni MLSS mesurée), ou la prédiction Modèle C. `runMLSSPredictor.ts` documente un fit N=14 profils + 3 cas limites pondérés, RMSE 2,64 points sur la documentation modèle, pas une couverture d'intervalle de prédiction individu. La formule calcule un %VO₂ puis le prompt le convertit en fraction de VMA : hypothèse supplémentaire non établie.
- `planConfigBuilder.ts:36–63` transmet le scalaire d'allure et la prédiction ; `AITrainingPlanPage.tsx:1237–1241` ajoute la provenance et CS dans gridSnapshot.
- `useAITrainingPlan.ts:836–866` construit la table sans transmettre le ratio MLSS prédit; `targetTable.ts:119–223` utilise par défaut la grille ancrée (CS qualifiée, sinon seuil indépendant sauf montre/calculateur, sinon VMA et palier d'ambition). `anchoredZoneGrid.ts:188–235` protège contre le seuil déduit d'une CS non admise. La vraie Z5 ancrée termine à CS de la grille, convention TFCL, et son terme « MLSS » n'est pas une mesure indépendante.
- `promptHelpers.ts:2121–2139` affirme pourtant que le seuil scalaire est un « test de terrain observé » quel que soit son type et que cette valeur sera affichée, ou prescrit d'utiliser le modèle C comme repère de calibration Z5 ; le bloc générique et `formatTargetTableBlock` exigent par ailleurs de laisser le rendu à la table. `renderIntensities.ts:57–69,166–205` rend la plage de cette dernière, non le modèle C. Ces deux intentions peuvent donc différer. Pas de preuve qu'un LLM suit l'une plutôt que l'autre : test du texte et du rendu, pas du plan généré.

## Résultats du protocole gelé

| Groupe | Cas | Seuil annoncé | Hors Z5 annoncée/rendue | Max distance au bord (s/km) | Faux libellé terrain | Z5 dans table / rendu fidèle |
|---|---:|---:|---:|---:|---:|---:|
| P, modèle C | 27 | 27 | 22 | 68 | 0 | 27/27 |
| O, origines | 42 | 36 | 18 | 53 | 30 | 42/42 |
| C, CS confirmée/estimée | 8 | 6 | 3 | 32 | 6 | 8/8 |
| N, contrôles lacunaires | 4 | 0 | 0 | — | 0 | 3/2 |
| Total | 81 | 69 | 43 | 68 | 36 | 80/79 |

Le dernier rapport « table/rendu » indique des **effectifs**, pas un ratio d'admission. Critère zéro contradiction échoué : 43/69 allures annoncées sont hors intervalle natif Z5, arrondi à la seconde ; 36/42 étiquettes « terrain observé » ne sont pas un test terrain déclaré (dont 10 labo : erreur de description, **pas** disqualification du labo; 6 montre, 6 calculateur, 6 saisie libre, 6 sans origine, 2 dérivées CS). Les 6 tests 20 min déclarés ne constituent pas une mesure MLSS ; 2/6 hors Z5. 8/8 cas track_day_cs non exploitables correctement filtrés à l'entrée ; 2 autres cas track_day_cs confirmée recalculés à 260 s/km au lieu de reprendre l'ancienne valeur. Sur 9 variations VLamax/CE à ambition fixée, la prédiction prend neuf allures distinctes (237–337 s/km), la Z5 une seule plage; 27/27 textes demandent pourtant de calibrer Z5 sur Modèle C. 

| Ambition (VMA constante 16) | Z5 rendue | Plage prédites par Modèle C | Écart max au bord |
|---|---|---|---:|
| finisher | 4:38–4:59/km | 3:57–5:37/km | 41 s/km |
| age_group | 4:25–4:45/km | 3:57–5:37/km | 52 s/km |
| elite | 4:10–4:29/km | 3:57–5:37/km | 68 s/km |

Exemple fictif, ambition elite, VMA 16, VLamax candidate 0,80 et CE 230 : le prompt conseille 5:37/km, mais le rendu natif du texte standardisé « 3 × 8 min Z5 » est « 3 × 8 min Z5 (4:10-4:29/km) ». **68 secondes/km jusqu'au bord le plus proche**, pas une erreur physiologique de 68 secondes. Le coach doit voir ce désaccord, pas arbitrer automatiquement en faveur de la prédiction. Sans VMA mais avec seuil labo 260 s/km, une plage Z5 [257,277] existe et le rendu reste sans allure : le renderer exige VMA, anomalie distincte (1/80 tables). Sans VMA ni seuil, aucune Z5 absolue (comportement prudent).

## Proposition isolée et portée

Projection locale : garder toutes les observations et la trace de provenance (même les seuils conflictuels), séparer texte relatif prescriptif du repère exploratoire; identifier l'ancre utilisée par la table sans l'appeler MLSS mesurée ; revue coach lorsque repère hors plage, plage ou rendu manquant, même si valeur enregistrée ancienne/écartée. Ne pas injecter la prédiction dans la table, ni modifier la formule. 
- 81/81 ancrages reproduits par le module exact, tables/texte de table/rendus/données natifs inchangés ; 81/81 observations conservées, 0/81 fausses étiquettes/calibration dans le fragment proposé. 54/81 revues exigées par ce **garde conservateur de démonstration**, dont les 43 contradictions explicites et 2 cas sans rendu; il inclut les repères archivés exclus, donc peut conduire à des revues redondantes. 27/81 sans conflit détecté ne signifient ni admission scientifique ni autorisation de prescrire. 
- Ne remplace pas le prompt entier, n'empêche pas effectivement la génération/export en production. La propagation dans les autres blocs (ex. nutrition/safety et ton de prescription), le verrou réel de génération/export et la pertinence d'une Z5 estimée restent ouverts. Priorité P1 pour l'incohérence native de texte et l'omission du rendu. Le calcul standard, l'ancrage CS et la protection native de référence ne sont pas remis en cause globalement.

## Reproduction et intégrité

33 blobs Git vérifiés avant exécution (dont les modules complets table, zones, prédicteur et rendu ; fonctions pures exactes découpées de computeDiagnostic, planConfigBuilder, page, hook et prompt ; sélection d'un snapshot synthétique explicite, pas de UI/DB/full diagnostic). Node 24.24.0, date logique fixée. Aucun appel réseau depuis runner, pas d'appel IA. Avec une copie intacte du main de référence (ou répertoire des 33 fichiers du manifeste), exécuter :

```sh
node research/historical-physiology/tfclA2ZRunZ5AnchorAudit.mjs /chemin/source-main
```

Deux runs locaux et le runner relu depuis le commit donnent SHA256 `6acef1b208ee46a256cbe383d07c84e96aed6e5e635dd5814d8b72809143d290`. Altération de targetTable.ts : exit 1 avant les cas. Limite de préenregistrement : la chaîne objectif gelée « semi_marathon » n'est pas une clé reconnue de mapObjectiveToSport (243 avertissements, repli run_route). Sensibilité **post hoc**, sans modifier échantillon ni résultats primaires, même runner avec argument `canonical-sensitivity` (= « Semi-marathon »), zéro avertissement, tous résultats et exemples identiques hors métadonnées; SHA256 `338ac10183749ad25374c7241183da42b8f90916ad033dd5bef211c5708a1e81`. 

Références : code natif et documentation déjà acquise, notamment résultats aérobies, critères bêta, R15 et R19. Pas de nouvelle affirmation de seuil physiologique, pas de calibration/efficacité réelle ou de candidatures. Aucun changement Compass, Brief réel, IA/DET, table native, plan, Nolio/Garmin, stable ou production. Prochain risque utile : vérifier qu'un plan intégral validé côté IA/DET ne peut pas conserver une cible absolue déjà annotée mais contradictoire après changement de référence (contrôle du texte structuré, validateurs et rendu, en s'appuyant sur R04/05/R07/11); ne pas refaire R20.
