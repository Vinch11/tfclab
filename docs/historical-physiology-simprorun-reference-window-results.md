# G-Index CAP — transport d'une référence lactatée tronquée à 3 min
26/12/2026, Bruxelles. **Non admis.** Question nouvelle, distincte du fit sur pic complet, des délais alactiques Harnish et du contraste de chronos : la référence sanguine recueillie tôt après sprint peut-elle servir de cible de calibration puis être transportée vers la référence sérielle complète ? Résultat d'un biais de protocole et de son effet sur la prédiction, pas une validation du G-Index.

## Données, version et gel
- SimProRun Cologne, DOI [10.3389/fphys.2026.1912310](https://doi.org/10.3389/fphys.2026.1912310), fichiers auteurs CC BY 4.0 à d113606e, déjà disponibles localement. Pas de nouvelle cohorte. `spr.xlsx` SHA256 825b602cb255aca8c9248173b194b2de99a47b626873d6e58c1a1a6ac254bdb4 ; `alldata.xlsx` 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135 ; `dict.pdf` 8cd80b1b668d892ae405037e4a7a9c9d80a19221f782cf463d77e285668d2eab. 25/29 hommes entraînés (19 endurance/6 sprint; âge individuel non attesté), 0 doublon, 3 ancres invalides/manquantes, 1 clé sprint absente; mêmes cas que l'essai raw sprint, pas de n indépendant supplémentaire ni de sélection sur l'erreur. 
- [Protocole avant évaluation](../research/historical-physiology/simprorun_reference_window_protocol.md) commit 9850581f8361aedb1e1a879af5ffb674dea187f4, [runner](../research/historical-physiology/simprorun_reference_window.py) 181d1b5610c48a66fe8f854f4c0f194d46ce1f80. Réutilise dataset/QC, régression LOAO et adapter du runner [raw sprint](../research/historical-physiology/simprorun_native_raw_sprint.py). Contrôle égalité cohortes avant calcul; le moteur appelle les modèles déjà définis mais seules sorties préspécifiées B0/B2/B3/M2 utilisées. Mathématique native inchangée 6921987f (4 blobs vérifiés). G2 = ratio+économie, MLSS expérimentale vers allure seuil non validée. 
- Après sprint rectiligne 100 m: Y10 = max(0…10 min)−pré; Y3 = max(0…3 min)−pré, Ysingle=La3−pré. Aucune reconstruction d'un pic réel entre prélèvements, aucun délai alactique, aucune mesure de flux ou équivalence à VLamax de bilan. Rampe et MLSS après le sprint : **pas historique strictement antérieur** et pas d'étude de prescription.
- Transport : pour chaque athlète réservé apprendre seulement Y3 des autres, prédire Y10 du sujet réservé; intervalles internes 80% calculés sur résidus Y3. Aucun apprentissage Y10 et aucun réglage après résultat. B0 médiane, B2 VMA+ratio MLSS/VMA, B3 ajoute économie, M2 ajoute calcul G2 aux mêmes entrées. L'ablation est d'une transformation déterministe; aucune preuve indépendante additionnelle. Les sept gates raw sprint incluent absence d'abstention; la borne positive de l'IC bootstrap du gain est un contrôle exploratoire supplémentaire préfixé (8 au total).

## Référence: sous-estimation individuelle malgré tri ponctuel favorable
| Référence écourtée contre Y10 | n | MAE | Biais | RMSE | ±1 mmol/L | >1 sous-estimé | Max absolu |
|---|---:|---:|---:|---:|---:|---:|---:|
| max 0–3 min | 25 | 0,582 | −0,582 | 0,762 | 21/25 | 4/25 | 1,98 |
| 3 min seul | 25 | 0,582 | −0,582 | 0,762 | 21/25 | 4/25 | 1,98 |

Les deux séries étaient identiques ici. **24/25 premiers maxima échantillonnés après 3 min**, aucun à 10 min. 21/25 dans ±1 (84%, IC95 Wilson 65,3–93,6%), aucun écart >2 : le tri ponctuel gelé de substitution passe pour les deux, sans preuve suffisante d'équivalence individuelle; IC large et 30 discordances/298 paires comparables (10,1%) sur 300 paires possibles, deux égalités dans Y10. Ne pas adopter 3 min comme protocole de référence ni imposer d'échantillonnage aux clients.

## Transport des modèles vers la référence complète, mêmes 25
| Méthode, entraînée sur Y3 seulement | MAE mmol/L | RMSE | Biais | ±1 | Couverture | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 1,220 | 1,479 | −0,766 | 11/25 | 18/25 | 3,020 |
| B2 | 1,047 | 1,288 | −0,613 | 13/25 | 17/25 | 2,730 |
| B3 | 1,045 | 1,322 | −0,593 | 13/25 | 20/25 | 3,296 |
| M2 + G2 | 1,031 | 1,318 | −0,535 | 14/25 | 21/25 | 3,330 |

M2 vs B3 meilleur standard : gain relatif **1,28 %**, 14/25 mieux (56%), IC95 bootstrap gain absolu −0,0747 à +0,0957 mmol/L; erreur max 3,730 mmol/L. Couverture 84% (IC95 Wilson 65,3–93,6%), largeur excède le seuil 2. Seulement 2/7 gates historiques (couverture et absence d'abstention), IC bootstrap supplémentaire échoue, soit 2/8. Pas d'intervalle admis ni de catégorie validée. Cette expérience ne prétend pas tester une correction optimale ni gain causal; aucune comparaison post hoc à une nouvelle fenêtre, ni recalibrage sur cette cohorte.

## Reproduction et isolation
```sh
python -m py_compile research/historical-physiology/simprorun_reference_window.py
python research/historical-physiology/simprorun_reference_window.py /prive/simprorun /prive/stable-6921987f > /prive/window1.json
python research/historical-physiology/simprorun_reference_window.py /prive/simprorun /prive/stable-6921987f > /prive/window2.json
cmp /prive/window1.json /prive/window2.json
sha256sum /prive/window1.json
```
Deux exécutions identiques, SHA256 0f1661fccf85838a7c7402fe06469ad47821ad88e7da09339bc77fe089a6c049 ; compilation et refus source/blob natif modifiés sans sortie réussis. Pas de données ou prédictions individuelles dans Git. Ce sont des contrôles techniques. 
Pistes nouvelles de la passe : Rappelt et al. S1440244025000933 annexes Word de modèles agrégés seulement; étude Finlande PMC11262642 DOI données 10.17011/jyx/dataset/94492 contrat tiers, pas d'accès/contact; Wei 2025 10.1371/journal.pone.0327561 lactate du test incrémental, pas de référence glycolytique distincte du sprint. Pas de nouvelle pièce appariable acquise. Ne pas répéter ces exclusions sans changement. 
**Action suivante conditionnelle** : nouvelle source ouverte, sprint lactate série complète compatible et répété, entrées natives exactes strictement antérieures; évaluation par personne/temps/centre, zone d'objectif/ambition et décision indépendante sur jeu distinct. Aucun changement de seuil, catégorie, adéquation, plan, stable, Nolio, classement, intégration, contact, transfert, fusion, activation ni déploiement.