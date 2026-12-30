# R-A2Z-19 — le prompt final peut réintroduire un facteur exclu
29/12/2026 — audit de qualité produit TFCL 2.1, **pas validation de physiologie ni de plan**. Main `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, head initial `0957f27172ccc90fe8f9197fb1dcbdea166a2d99`, PR #595 brouillon. [Gel préalable](tfcl-a2z-19-edge-raw-prompt-protocol.md) `e5b7a154efc8f6cfa19cfb49e338b76bea919e8c` ; [runner isolé](../research/historical-physiology/tfclA2ZEdgeRawPromptAudit.mjs) `8e609dc2267e17d9c0cb9e3abe3d071f41ccbfa3`. Aucune donnée humaine, aucune sortie de plan.

## Résultat opérationnel
Même si Compass/Brief/transport de rang exclut le facteur, **la génération IA possède un second chemin qui imprime les valeurs brutes et y attache des directions de travail**. Le modèle VLamax natif ne change pas ; aucun nouveau seuil ou poids. Une estimation CAP peut être titrée VLamax vélo. Sur cycle Marathon→IM l'Edge utilise la cible du dernier objectif, non du cycle. Un chiffre VO₂ non qualifié est imprimé quel que soit son statut.

## Traçabilité exacte
- `src/engines/diagnostic/computeDiagnostic.ts:92–114` transmet provenance VLamax au rang natif ; moteur complet `unifiedLimiterDetection.ts`, garde `unconfirmed`, `rankPrescriptionGaps`. Les sources estimées testées n'ont pas de fieldRange, cas distinct des grilles C0/C1.
- `src/engines/plan/planConfigBuilder.ts:36–63` transmet `effectifs.vlamax.value` avec nom `vlamax`, VLamax CAP brute séparée et VO₂ numérique, sans source/discipline dans ces propriétés. `AITrainingPlanPage.tsx:1225–1244` ajoute notamment gridSnapshot.field_sources et fcMax ; le bloc Edge testé ne les lit pas. `useAITrainingPlan.ts:916` transporte athleteData dans JSON. `supabase/functions/ai-training-plan/index.ts:192/202`, `jsonPlanHandler.ts:1862` appellent buildUserPrompt.
- `promptHelpers.ts:1933–1938` imprime VO₂ sans provenance ; `2013–2033` imprime VLamax, cible min/optimal/max tirée du miroir natif `vlamaxTargets.ts`, compare directement `data.vlamax ?? data.vlamaxRun` et construit direction de travail sans consulter le rang. Les deux blocs exacts sont exécutés avec le constructeur intégral natif, JSON roundtrip, diagnostic natif complet, filtre de rang et table Edge. Les requêtes/serveurs/UI réels ne sont pas exécutés ; pas de LLM appelé. Numéro d'objectif du cycle fourni directement dans fixture, pas test de sa production par toutes les voies de génération.

## Résultats gelés
35 scénarios synthétiques, 5 contextes (10K, Marathon, IM, StartToRun, Marathon→IM), 7 états de provenance/absence par contexte. Sentinelles, pas classification validée.

| Mesure logicielle | Natif | Prototype de projection |
|---|---:|---:|
| Bloc glycolytique donnant une direction de travail | 23/35 | 0/35 |
| Direction lorsque VLamax absente du rang natif | 19/35 | 0/35 |
| Cible min/optimal/max imprimée dans ce bloc | 35/35 | 0/35 |
| Valeur CAP effective titrée vélo (20 cas CAP renseignés) | 20/20 | 0/20 |
| VO₂ imprimée sans provenance (30 valeurs présentes) | 30/30 | 0/30 |
| Mesures compatibles correctement documentées, conservées comme observation dans ce bloc | non qualifiées | 10/10 |
| Autres cas sans valeur assimilée à mesure dans le bloc | — | 25/25 |
| Données sources, transport, autres lignes aérobies et rang natif préservés | référence | 35/35 chacun |

Sur les 23 directions : 13 baisse, 10 hausse ; **19 hors rang**, dont 12/15 cas estimés (5/5 hauts, 5/5 bas, 2/5 intermédiaires), 5/5 mesures basses, 1/5 mesures hautes (StartToRun) et 1/5 autre sport (IM) ; 4 directions sont déjà cohérentes avec un rang présent (mesures hautes autres que StartToRun). StartToRun reçoit 4/7 directions hors rang alors que la matrice des limiteurs est censée être protégée dans ce contexte. Le scénario IM avec seule VLamax CAP brute produit une direction à partir de cette valeur ; dans CAP avec seule valeur vélo, le constructeur testé ne transporte pas la valeur brute vélo opposée. Dans les 7/7 cas de transition, la cible Edge est celle d'IM plutôt que Marathon actuel. Le chiffre de VO₂ est non qualifié dans les 30/30 cas présents, dont 10 mesures documentées ; pas de nouvelle preuve de son effet sur les séances.

## Correction isolée et décision
Séparer **information de bilan** et **direction de prescription**. Dans les deux blocs seulement, garder le nom / unité / sport de la mesure compatible documentée ; pour les autres données, indétermination et preuve préservée dans une revue distincte. Ne pas publier de plage cible ou de consigne additionnelle dans ce bloc. Ce n'est pas une suppression globale des entraînements aérobies/glycolytiques ni une décision de correction de TFCL stable. Le candidat ne change **aucun rang** : 4 rangs VLamax présents restent présents, les autres blocs peuvent donc encore orienter un plan. Aucune classification de Signature, aucun effet sur la mesure VLamax documentée, aucun calcul nouveau. 
Deux exécutions identiques, SHA256 stdout `e4e11bf14effc1c1028bc857496a8fe5f408bb1c98588b71668d5d1c5e4ee6b8`, Node v24.24.0, 29 blobs exacts, mutation promptHelpers refusée avant exécution. Reproduire `node research/historical-physiology/tfclA2ZEdgeRawPromptAudit.mjs /chemin/checkout-main-ad01e92b`. 
**Limites** : qualification source/mode simulée explicitement (ne constitue pas un nouveau mécanisme de provenance réel), blocs isolés, ni prompt total, ni modèle IA, ni DET générateur, ni nutrition/FatMax ni MLSS, ni efficacité coach. L'observation préservée n'autorise aucune mesure de glycolyse estimée. Le code montre aussi un passage séparé de VO₂/VLamax à nutrition/safety et une estimation MLSS CAP présentée comme calibration de Z5 (2121–2161) : ce sont des pistes à vérifier, pas résultats de test R19. L'audit produit reste ouvert. Aucune modification du stable, intégration, fusion, activation, envoi ni déploiement.
