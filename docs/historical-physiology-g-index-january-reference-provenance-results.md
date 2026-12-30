# G-Index — retour aux référentiels originaux TFCL de janvier 2026

**Résultat de provenance, non validation physiologique.** [Gel préalable](historical-physiology-g-index-january-reference-provenance-protocol.md) `e742cd09` · [runner agrégé](../research/historical-physiology/gIndexJanuaryReferenceProvenance.mjs) `5275d3d1`. Reprise `1de2bb88`, stable de référence `6921987f`, 26 décembre 2026 (Bruxelles). L'enquête vérifie directement les trois fichiers du commit [18 janvier 2026, fd8ab2a](https://github.com/Vinch11/tfclab/commit/fd8ab2a147185113e0a1cc8fbf8d54984e19cfc8), mentionné comme calibration V2. Pas de nouvelle formule, pas de réexécution des grilles d'autres étapes.

## 1. Les fichiers d'origine sont retrouvés : 120 entrées, pas 120 mesures attestées

| Discipline du fichier | Entrées | Blob Git | Paires natives attestées | Paires objectif/performance attestées |
|---|---:|---|---:|---:|
| Vélo | 40 | e577d23c0566103fe271d88d08d3ebd5ec01c673 | 0 | 0 |
| CAP | 40 | d50f0fb2a4185d309f54351eecedf0c44bb89ee0 | 0 | 0 |
| Triathlon | 40 | 8f14ba456dca0781a97bf081072171fd46efd565 | 0 | 0 |
| Total (lignes, pas personnes uniques) | 120 | | 0 | 0 |

Le vélo est le **même blob** que celui déjà examiné dans l'audit Mader N44 ; les deux autres fichiers et la chaîne historique des catégories sont la pièce nouvelle. Les 3 enveloppes déclarent « Two For Coaching Lab Internal Dataset », `lastUpdated: 2024-12-01`. Pour **120/120** entrées, schéma complet : id, type, sexe, masse, VO₂max, VLamax. Absence de champ supplémentaire qui atteste date/version de test, protocole, source primaire, licence, provenance de VLamax (mesurée/estimée), sprints/ancres natives distinctes, chrono réservé, ambition déclarée, partition de développement/test. Pas de preuve de personnes uniques ou adultes appariés par protocole. Les trois fichiers ne fournissent donc aucune paire traçable pour évaluer la formule actuelle. Le seul libellé de source ne permet pas de trancher si les lignes sont observations réelles, archétypes ou données imputées ; ne pas affirmer qu'elles sont fictives. Aucune valeur physiologique ligne à ligne ni ID consultés pour un fit ou exportés dans ce travail. 

## 2. Deux mécanismes différents se présentaient comme étalonnage (preuve de code)

**18 janvier — V2 référentiel.** `referenceLoader.ts` charge les trois tables. `referenceStats.ts` groupe la colonne VLamax par type et sexe (repli tous sexes, seuil de 3 lignes pour préférer sexe spécifique) et calcule P10/25/50/75/90. `referenceCalibration.ts` interpole puis définit P25–P75 comme plage centrale ; être dans la plage accorde +0,10 dans sa fonction d'ajustement de confiance, être atypique −0,15. Une plage contenant 50% centraux d'un référentiel n'est **ni** une plage souhaitable ni un intervalle individuel de prédiction. Il manque un lien indépendant avec les résultats ou les décisions.

**18–19 janvier — distinction ambition.** Dans [e94eace](https://github.com/Vinch11/tfclab/commit/e94eacefcc0a9cdc99301c4c61ef4a3f71b322f6), `tfclV2Core.ts` calcule le rang/zone depuis `mapping.primaryCluster`, non le cluster sélectionné selon niveau, tout en réutilisant le libellé de ce dernier. Huit objectifs routés sur seulement six couples sport/cluster : Ironman et 70.3 partagent exactement le même primaire ; marathon et semi aussi (à sexe et table identiques, donc mêmes percentiles). Le sélecteur peut lui-même utiliser la VLamax à comparer en vélo : dépendance de référence, non preuve indépendante. Les marges affichées ±0,03/0,05/0,08 sont constantes dérivées du score déclaratif, pas d'erreurs observées dans ces pièces.

**Suivi de la chaîne consommateur du 19 janvier** (extension de vérification structurelle après inventaire, sans accéder à de nouvelles valeurs physiologiques) : [cb3ba6e](https://github.com/Vinch11/tfclab/commit/cb3ba6eff45a7d94ce813b333894c9e324318e09) ajoute explicitement l'ambition au sélecteur, mais le core garde le même blob et le moteur vélo V2 Enhanced appelle le sélecteur sans ambition ni chrono cible. Celui-ci utilise en parallèle **15 clusters × 5 percentiles = 75 constantes littérales** `CLUSTER_VLAMAX_STATS` (pas une lecture des 3 distributions dans cette fonction), dont les valeurs sont présentées dans `VLamaxExplainedCard.tsx`. La carte applique séparément quatre plages littérales par ambition `AMBITION_TARGETS`, indépendantes de la distance dès lors que la cible externe n'est pas fournie. Ces quatre plages changent bien la comparaison de la carte, mais n'établissent ni effet de l'ambition sur la physiologie ni zone souhaitable validée. Ne pas supposer que le stable utilise ces chemins historiques ; **ne pas les réactiver**. Ce résultat explique précisément pourquoi un simple changement de libellé ne transmettrait pas une validation.

## 3. Reproduction

Le runner ne lit que les clés des entrées JSON et le code ; il refuse toute empreinte différente. Récupérer localement en lecture seule les blobs du manifeste incorporé, avec les noms de fichier correspondants, en conservant les octets exacts et sans pousser ces fichiers. Pour les trois JSON et `referenceStats.ts`, `referenceCalibration.ts`, `referenceLoader.ts` utiliser fd8ab2a ; pour `tfclV2Core.ts` et `clusterSelector.ts` utiliser e94eace ; pour les quatre noms `jan19-*` utiliser cb3ba6e (préfixer uniquement le nom local). Puis :

```sh
node research/historical-physiology/gIndexJanuaryReferenceProvenance.mjs /chemin/prive/hors-git
```

Évaluation réelle : données lues via connecteur GitHub aux SHA annoncées ; exécution de la fonction d'audit sur les 12 contenus exacts retournés (pas sur des fixtures), deux résultats identiques, 11/11 assertions structurelles initiales + 6/6 assertions de chaîne au 19 janvier. Rejet du SHA de métadonnée altéré. CLI Node 24 : syntaxe vérifiée et fichier altéré rejeté par hash Git Blob ; pas d'exécution end-to-end CLI sur les fichiers privés localement (la fonction a été exécutée dans le contexte du connecteur). Aucun nouveau fit ; erreur individuelle, couverture, stabilité biologique et utilité coach **non évaluables avec ces pièces**.

## 4. Conséquence pratique et prochaine action

La demande du coach de garder la forme à cinq catégories et une comparaison distance/ambition est cohérente avec l'architecture historique récupérée. **Ni la catégorie ni la zone ne sont admises** : les données primaires appariées, le test réservé et la validation d'un écart orienté à une zone (et non à une moyenne de groupe) demeurent manquants. Garder le noyau natif dans le replay local expérimental, abstention si ambigu, pas de zone ambition ni nouvelle marge. La pièce qui changerait ce verdict est le manifeste primaire licite des 120 entrées (ou nouvelle cohorte indépendante admissible), incluant le protocole de référence et le lien aux entrées natives strictement antérieures, puis un résultat ultérieur par ambition documentée et une revue indépendante. Pas de nouvelle demande à Vince : il a déjà précisé ne pas disposer de ces pièces. Ne pas recribler les archives sans nouvel élément officiel. Aucune modification du stable, classement, séance, zone, plan, Nolio, intégration, fusion, activation, envoi IA externe ni déploiement.
