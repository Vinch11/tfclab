# Étape 78 — résultat du transfert affine CAP sur le jeu externe réservé
20/12/2026, Bruxelles. **Recherche isolée : NO-GO pour estimer un profil individuel, classer les limiteurs, prescrire ou déployer.** Le blocage d'acquisition de l'étape 76 est levé, permettant enfin le test prévu, sans changer l'échantillon, le modèle, ou les critères.

## Protocole déjà gelé avant l'ouverture du jeu test
[Protocole étape 76](historical-physiology-external-ramp-transfer-protocol.md), commit `0cfde6dd026fe8c03818557d5e829e4b806f51a8`. [Runner](../research/historical-physiology/external_ramp_transfer.py), commit `e1b6303e6d1484175f30795e12e282bb781cadbd`. Aucun critère ajouté ni seuil révisé. Le résultat affine était non évalué à l'étape 76. Cette passe exécute la comparaison primaire préenregistrée, pas une nouvelle sélection sur le test. Le comparateur fixe est rejoué uniquement pour comparaison directe. Le code de l'étape 4 (révision `93d0388676c224f7b546feafd8c110b214dfd9c4`, blob `6c798844bcfa277bf33ba7066f6db3ea138d48b0`) est byte-identique à celui de la branche au début de la passe (`9014e9220ac68d1a197fd2b6e13fafeefe2b10d3`). Blob du runner étape 76 : `983291d44458466a012869e57492c73c98d57476`.

## Acquisition et reproduction du modèle antérieur
Donne et al. (2024), Trinity College Dublin : [DOI](https://doi.org/10.5281/zenodo.10841412), CC BY 4.0, usage scientifique/éducatif. Le lien du fichier donné par l'[API officielle du dépôt](https://zenodo.org/api/records/10841412) a répondu HTTP 200 cette fois : [archive](https://zenodo.org/api/records/10841412/files/data_v2.zip/content), 6 736 548 octets, SHA256 exact `4a1f1f0aa22f3561c43f88a1826e0715cffb27b60e90f9f580c0c3c2dff31904`. Aucun autre fichier substitué. Le chargeur original vérifie cette empreinte. Les groupes et splits CAP primaires de Trinity sont reproduits (141/88 apprentissage, 54/34 calibration, 48/28 test interne, tests/groupes de DOB; ce n'est pas un décompte garanti d'athlètes distincts). Le MAE interne 3,304, biais +2,826, rayon 9,931, et la couverture interne 100 % reproduisent l'étape 4. Coefficients issus exclusivement de l'apprentissage original : intercept 9,2679605538 et pente 2,9531714271 par km/h de dernière vitesse positive. Rayon nominal 90 % issu de la calibration seule : 9,9313890967 mL/kg/min. Aucune valeur du jeu externe n'a participé à l'ajustement ou au rayon.

Nolte, Rein & Quittmann (2023), [DOI](https://doi.org/10.1007/s40279-023-01903-3), [données CC BY 4.0](https://github.com/smnnlt/vo2max-processing/tree/4ac52e608e131f7da3c6d0f40ac7abd17ef458b4). Les mêmes 74 fichiers publics d'origine (72 rampes et 2 tables) ont été à nouveau chargés hors Git pour l'exécution manquante; 74/74 champs taille et SHA1 blob de l'arbre source concordants. Manifeste identique à l'étape 76 : `6e9cb9034253fab08e16bec7a60c4223e3255bfd242ec9d1bea6d45cda7743f8`. 72/72 tests recevables et 69 personnes (3 répétitions). **Ce n'est pas une nouvelle cohorte en plus des 72 de l'étape 76.** Population de coureurs expérimentés, Cologne 2019/2021, tapis 1 %, rampe +0,15 m/s chaque 30 s après début à 2,8 m/s; dernier niveau actif vs VO2peak gazeux max de moyenne mobile 30 s. La référence n'est pas le vrai VO2max indépendamment vérifié et la dernière vitesse n'est pas nécessairement un palier fini ni une VMA. Trinity : tapis à plat et paliers de trois minutes. Le transfert est intercentre et interprotocole, sans correction de pente ni de durée de palier. On n'attribue pas causalement le biais à la pente ou à la rampe et on ne le transpose pas au terrain.

## Résultat externe individuel — critères inchangés
| Métrique | Comparateur mécanique ACSM à plat (étape 76) | Pilote affine CAP gelé (étape 4) | Critère gelé du pilote |
|---|---:|---:|---|
| MAE, mL/kg/min | 7,377 | 5,667 | ≤3 — ÉCHEC |
| RMSE, mL/kg/min | 8,227 | 6,645 | descriptif |
| Biais estimation − référence | +7,367 | +5,545 | abs. ≤1 — ÉCHEC |
| Bornes d'accord descriptives moyenne ±1,96 SD | [0,137 ; 14,596] | [−1,683 ; 12,773] | descriptif |
| Erreur individuelle dans ±5 | 19/72 (26,4 %) | 36/72 (50,0 %) | ≥90 % — ÉCHEC |
| Erreur individuelle hors ±5 | 53/72 | 36/72 | descriptif |
| Personnes dont tous les tests sont dans ±5 | 17/69 | 33/69 (47,8 %) | descriptif |
| Gain de MAE vs comparateur | — | 1,710 mL/kg/min (23,2 %) | amélioration — RÉUSSI |
| Couverture du rayon nominal 90 % | non applicable | 60/72 (83,3 %) ; 57/69 personnes entièrement couvertes (82,6 %) | ≥90 % — ÉCHEC |
| Demi-largeur du rayon | non applicable | 9,931 mL/kg/min (largeur 19,863) | ≤5 — ÉCHEC |

**Un seul des six critères exploratoires passe (gain relatif de MAE), cinq échouent.** Aucun groupe de test n'a été écarté ou changé. Même un intervalle déjà trop large manque 12/72 tests. Les limites d'accord observées ne sont pas des intervalles de prédiction et la proportion dans ±5 n'est pas une couverture probabiliste. Aucun IC supposant 72 sujets indépendants : les trois répétitions sont prises en compte par le décompte par personne. L'étude n'établit pas l'indépendance de ces participants par rapport aux autres études de Cologne. Ce n'est pas un essai du moteur stable, de VO2peak à partir de sorties libres, ni un critère d'admission VMA/CS, CP/PMA ou LT1/LT2/MLSS.

## Reproduction et contrôle
Python 3.12, NumPy 2.3.5, openpyxl 3.1.5. Avec les deux sources exactes, suivant le [rapport étape 76](historical-physiology-external-ramp-transfer-results.md) :
```sh
python research/historical-physiology/external_ramp_transfer.py /chemin/nolte --trinity /chemin/data_v2.zip > aggregate.json
python research/historical-physiology/external_ramp_transfer.py /chemin/nolte --trinity /chemin/data_v2.zip > replay.json
cmp aggregate.json replay.json
sha256sum aggregate.json
python -m py_compile research/historical-physiology/external_ramp_transfer.py research/historical-physiology/external_aerobic_pilot.py
```
Deux exécutions réelles identiques, SHA256 du JSON agrégé `cb049c4ad15e4d27d1859a0e696abf7676be37b23f030a3c9a66bbaf42446b21`; compilation OK. Avertissement de lecture d'extension XLSX non prise en charge par openpyxl, pas d'écriture du classeur, aucune erreur d'admission nouvelle et résultat interne reproduit. Aucun nouveau test fictif. Aucun résultat individuel dans Git, uniquement données agrégées. Pas de nouvel accès Nolio/GoldenCheetah, de transfert de données, ni de modification de code stable ou des moteurs IA/DET. Aucun déploiement.

## Conséquence coach
Le gain apparent ne justifie **aucun chiffre VO2peak issu de ces conversions** dans le Brief expérimental en tant que mesure ni aucun rang. Continuer d'afficher exclusivement les observations avec protocole et sources distincts. Aucune modification du lecteur/Compass ne serait justifiée par cet échec, et aucun testing nouveau imposé. La démonstration historique libre nécessite un jeu externe avec un effort antérieur au test de gaz (ou au sprint/lactate pour VLamax) et des dates/identifiants appariables ; poursuivre sur de nouvelles données primaires, ne pas réutiliser ces 72 pour un ajustement qui serait ensuite prétendu externe. Les deux avis humains indépendants du parcours coach (0/40) restent nécessaires. Le verrou bêta reste fermé. L'original de Trinity n'est plus un blocage de ce test, aucun besoin de le télécharger à nouveau pour reproduire des résultats déjà obtenus.
