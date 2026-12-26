# G-Index vélo C1 — audit de conservation des preuves d'entrée
27/12/2026 — recherche isolée, **non validée physiologiquement**. [Protocole avant évaluation](../research/historical-physiology/g_index_native_evidence_retention_protocol.md), addendum gelé `e0e7b4d6`, [runner corrigé](../research/historical-physiology/gIndexLocalCoachReplay.mjs) `4d5c2f78`. Départ `ebd7b9e8`, stable natif `6921987f`, 18 blobs et lecteur historique vérifiés. Population humaine n=0 ; ni erreur individuelle réelle, ni couverture statistique, ni validité des classes ou décisions n'ont été estimées.

## Résultat qui change la revue
Lorsque le modèle vélo historique élimine un ratio ou désactive P30/P60, le lecteur acceptait encore son point, sa marge et parfois sa classe. La mention native `implausible` désigne la règle de cohérence de la régression CP interne, pas la qualité prouvée du cycliste ou l'invalidité physiologique de son effort. Le nouveau garde-fou refuse seulement la **sortie C1 dans ces conditions**, conserve les entrées, n'impose aucun test, ne modifie aucun calcul ni seuil et n'affiche aucun verdict par objectif. Un ratio présent ne suffit pas lorsqu'il a un poids de zéro.

| Cas gelé, watts (FTP 240) | CP calculée W / W' kJ, état natif | Ancienne sortie : point [marge], classe | Nouveau lecteur |
|---|---|---|---|
| A, P5 360 | 346 / 4,1, implausible | 0,71 [0,64–0,78], indéterminé | efforts courts neutralisés |
| A, P5 361 | 290 / 6,6, implausible ; rfm absent | 0,50 [0,43–0,57], indéterminé | preuve obligatoire écartée |
| B, P5s 960 | 290 / 6,1, implausible | 0,60 [0,53–0,67], indéterminé | efforts courts neutralisés |
| B, P5s 961 | 290 / 6,1, implausible ; r_pmax absent | 0,60 [0,53–0,67], indéterminé | sprint déclaré écarté |
| C, focus antérieur | 275 / 1,3, implausible | 0,27 [0,20–0,34], « Profil très aérobie » | efforts courts neutralisés |
| D, nominal | 290 / 6,1, implausible | 0,55 [0,48–0,62], indéterminé | efforts courts neutralisés |
| D, P5s absent | 290 / 6,1, implausible | 0,60 [0,53–0,67], indéterminé | efforts courts neutralisés |
| E, CP algébrique, avec P5s | 250 / 12, good | 0,61 [0,54–0,68], indéterminé | identique |
| E, CP algébrique, sans P5s | 250 / 12, good | 0,65 [0,58–0,72], « Profil glycolytique » | identique |

L'écart 0,21 pour +1 W sur A provient de la discontinuité de calcul, non d'une réponse biologique. Pour B, le sprint est retiré à 961 W malgré point identique ; CP est déjà jugée incohérente. **7/7 anciennes sorties avec pertes avérées de preuve passent à une abstention complète** (5 suppression P30/P60, 1 MAP écartée, 1 P5s écartée selon priorité gelée). Zéro classe ou comparaison rendue pour ces sept cas. Les deux contrôles vélo E et le témoin CAP reproduisent exactement l'ancien JSON. Dans E l'omission du P5s change la classe arithmétique malgré CP good : autre illustration de la non-interchangeabilité des entrées, pas un motif pour retirer un sprint ni une preuve de fréquence. La classe « Profil très aérobie » du cas C, autrefois présentée, est maintenant refusée ; le résultat de composition original reste vérifiable en exécutant le lecteur antérieur. Ces cas ont été choisis pour déclencher un risque, et les fractions ne sont pas des taux de terrain.

Le garde-fou s'appuie sur le résultat de la fonction native, et non uniquement sur les indications de provenance ou une plausibilité déclarée : r30/r60/rfm positifs, r_pmax si P5s fourni, CP non explicitement `implausible`. Aucun droit d'usage supplémentaire si CP good/suspect/null, aucun seuil 1,50/4,0 ou seuil CP validé, pas de régression indépendante par des efforts appropriés (P30/P60/P5 ≠ test CP validé). La CP estimée interne ne devient pas une ancre aérobie indépendante, et P5 n'est pas PMA. Les plages sont heuristiques, jamais des IC calibrés.

## Reproduction et tests
Node 24.24.0, arbre source épinglé, aucune requête ni écriture de données. Le premier self-test après insertion de protection échouait (ancienne assertion de sortie vélo nominale) ; diagnostic ci-dessus, correction des assertions à l'abstention sans masquer l'ancien test.
```sh
git show ebd7b9e86e1045b731e59fb06013642d2f8363d9:research/historical-physiology/gIndexLocalCoachReplay.mjs > /tmp/old-retention.mjs
node --check research/historical-physiology/gIndexLocalCoachReplay.mjs
node research/historical-physiology/gIndexLocalCoachReplay.mjs . --retention-audit /tmp/old-retention.mjs
node research/historical-physiology/gIndexLocalCoachReplay.mjs . --self-test
```
Audit : 83 assertions, 9 cas vélo dont 7 pertes, 1 CAP inchangé, ancien self-test 103 assertions rejoué avec succès ; nouveau self-test 93 assertions dont 16 entrées déjà rejetées. Deux audits identiques octet pour octet : SHA256 `82ad13aaf344eee4a7616877955bb9b7eb3c2e4aa11bdda0c76c0431373a2487`. Self-test SHA256 `b66cf20fbd28d74524f0875a8b9a5235b7c96fd9ba9d336fcda2e6081cacefb5`. Altération temporaire du blob natif vélo provoque exit 1 / stdout vide, puis restauration du SHA. Le blob du runner commité correspond au fichier testé `1516ffb67a4bc0522968c59dbcedf842799a2841`.

## Pièce nouvelle explorée (auxiliaire, hors évaluation)
Gjerløw et al., [DOI 10.1007/s00421-025-06049-w](https://doi.org/10.1007/s00421-025-06049-w), [PMC13236797](https://pmc.ncbi.nlm.nih.gov/articles/PMC13236797/) : annexe DOCX officielle PMC sous CC BY 4.0 (XML licence vérifié), empreinte SHA256 `fd51befcc564fd17b437ba5e36c012c371327bc026c70c29e977707fa19775fc`. Vérification structurelle : 7 médias, zéro fichier incorporé, une table de 21 lignes (corrélations entre cinq distances) et figures de gaz, pas de paires primaires individuelles admissibles. Pas de calcul sur agrégats, pas de contact. Odriozola et al. [DOI 10.3390/jfmk10040472](https://doi.org/10.3390/jfmk10040472) : Wingate 30 s, P5 et FTP20, lactate après FTP ; tableaux agrégés et heatmap ne fournissent pas une référence sprint/lactate indépendante avec P60 et entrées natives exactes. Pas de reconstruction de valeurs. Aucun nouveau n admissible.

## Suite réellement nécessaire
Ne pas répéter ces cas ni recalibrer les anciennes cohortes. La preuve attendue reste une source ouverte, avec mêmes sujets adultes et dates, P30/P60/P5 et FTP compatibles, P5s si disponible (ou VMA/seuil/sprint 15 s CAP), référence glycolytique distincte et répétée, puis validation temporelle/externe, erreur individuelle et couverture/largeur, classes ordinales, ambition/zone souhaitable et appréciation coach indépendante. Si nouvelle source historique autorisée, criblage de l'impact mécanique de cette suppression sans appeler cela validation. Les seuils de validation antérieurs restent intacts. Aucun changement de TFCL stable, Nolio, classement, zones, plans/séances, IA/DET, intégration, fusion, activation ou déploiement.
