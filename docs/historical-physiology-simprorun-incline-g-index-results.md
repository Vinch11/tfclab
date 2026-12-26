# G-Index — SimProRun (Cologne) et Berlin EP093393 : acquisition et contrôle de transfert lactaté

21/12/2026. Reprise du registre après Chen/Botek, HEAD c2373cff. Deux nouvelles acquisitions effectives (pas de réanalyse Archacki/Zagatto/Sousa), avec périmètres et critères gelés avant lecture des résultats. Aucune admission scientifique du G-Index, aucun remplacement des autres facteurs de TFCL 2.1.

## Cologne — SimProRun, CAP linéaire entraînée

[Schwarz et al. 2026](https://doi.org/10.3389/fphys.2026.1912310) : 25 hommes entraînés avec tests labo, 20 chronos complets; GXT préalable, 100 m chronométré puis rampe à une heure de récupération. Le dépôt déjà identifié à l'étape 71 pour VLamax longitudinale n'avait pas été acquis. La cible actuelle est **La_RT de la rampe distincte**, et non la VLamax du sprint; le GXT pré-sprint fournit une ancre submaximale de calorimétrie indirecte (v_fatmax), pas une VMA. Les chronos 1–3 km, le MLSS, le VO₂max/vVO₂max mesurés dans la rampe cible, les lactates et l'asr calculé sur vitesse moyenne 100m ne sont pas des entrées admissibles. L'article rapporte notamment un maximum post-rampe entre immédiat/3/6 min, mais le dépôt publié ne l'atteste pas individuellement.

[Protocole gelé](../research/historical-physiology/simprorun_ramp_lactate_protocol.md) commit 5d809e78. Dépôt source [SimProRun](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142) au commit d113606e8b93412146da068b8c435ea7081f6142, README licence CC BY 4.0, dictionnaire des données lu, sans consulter les rapports individuels; archive article [PMC OA](https://pmc.ncbi.nlm.nih.gov/articles/PMC13735571/) licence CC BY confirmée par métadonnées officielles. 

| Fichier acquis | Octets | SHA256 |
|---|---:|---|
| data/alldata.xlsx | 20619 | 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135 |
| data/participants.xlsx | 10035 | 9d2c3e28fd123a3192e89f03c214a19074674bb56e1337490bac5c48b11ba259 |
| data/time/spr.xlsx | 9557 | a5008d89e2d5cbde658df5daf9361712699a2b41cecea04e8d68622bc6308abb |
| data/lactate/rt.xlsx | 9808 | b6bff745631d8f92b80f817b238ce85e9e122d9a788a865e9cea51d2825aee77 |
| PMC SupplementaryFile1.xlsx | 18376 | 110b4aa30c5c44a2fa8fca53c041c516f074cb54a0114d701dcd8907fe67f425 |
| PMC Table1.xlsx | 41154 | 2828b11180ff36ccb2bef4b8736480aec6c698b84f2531d55945a4caf5f7cfef |

Quatre fichiers officiels GitHub concordent en taille et hash Git blob source; fichiers PMC MD5 dee28f6ef0b135efeb3740db0ee67900 et 83cdcd6ec772910cdb7884c3a5d11f38. 29 lignes alldata/participants, 28 sprint/rampe, **28 clés communes explicites**. Le fichier participants ne contient pas l'âge, le supplément individuel publié non plus; la déclaration d'âge moyen ne prouve pas l'inclusion adulte de chaque personne. Le fichier rampe porte uniquement R/WU/POST, aucune des trois mesures documentées individuellement ni champ publié La_RT dans le supplément, et deux chronos laser/montre sans segments. Le second supplément XLSX contient des tableaux d'associations, pas une table de données individuelles de La_RT. **0 paire admissible** selon le gel, aucun fit, erreurs et couverture non évaluables. Ne pas remplacer le pic par POST ni VMA par v_fatmax. Prochaine pièce : fichier adulte anonymisé, pic La_RT explicitement relié au sprint et à un ancrage aérobie indépendant; pas de demande aux auteurs sans autorisation. Ne pas réacquérir fichiers identiques.

## Berlin — 36 adultes récréatifs CAP tapis incliné

[Article](https://doi.org/10.1113/EP093393), [PMC13327302](https://pmc.ncbi.nlm.nih.gov/articles/PMC13327302/). 36 adultes (18 F/18 H), crossover deux visites >=48h, trois efforts à pente croissante jusqu'à épuisement. Les tables S1–S5 sont explicitement publiées comme données brutes, aucune autre donnée sur demande acquise; licence CC BY du manifest PMC OA. [Gel mécanique](../research/historical-physiology/incline_sprint_lactate_protocol.md) 39bc1afc avant acquisition; [gel distinct labo→labo](../research/historical-physiology/incline_lactate_reference_transfer_protocol.md) 4df68c93 avant scores après constat de schéma non appariable mécaniquement.

| Fichier PMC OA (PMC13327302.1) | Octets | MD5 | SHA256 |
|---|---:|---|---|
| EPH-111-3412-s001.xlsx | 46016 | f48011f07876c4db5edca06436ec931f | afbe53afd966ba83dbf3464908910327dcf327c06e2d1cf23dad07e68808eeb6 |
| EPH-111-3412-s002.docx | 15641 | 29819f0a4f36748860c8315b1aa22193 | 65542b11f626b3c93ab04a5f4cb3681b03d8306346dd5b601eebf8ce84b4d6ee |

Contrôle des 5 feuilles et légendes : 36 clés mécaniques, 36 clés démographiques, toutes concordantes entre elles; 36 clés BGA dans chaque condition (36 communes entre elles), **0 correspondance littérale BGA↔mécanique/âge**. Aucun crosswalk publié dans ces pièces; pas de rapprochement à partir de l'ordre ou d'une transformation supposée. 0 paire pour la cible G-Index, aucun modèle mécanique. Les concentrations après le 3e effort restent appariables strictement entre BGA. 24/36 adultes de l'étude avec deux endpoints uniques : 10 manquent au moins une mesure après l'effort 3; 2 ont une clé dupliquée dans un bras (les deux cas exclus intégralement). Âge individuel non raccordable aux clés BGA, mais inclusion exclusivement adulte attestée par l'article; ni âge ni sexe utilisé dans le modèle de référence. Ordre individuel des visites non attesté. Ce n'est pas une prédiction temporelle, ni une répétabilité à condition identique.

### Transfert individuel d'une concentration lactatée entre conditions (analyse LAB, pas indice)

B0 = médiane de la concentration cible parmi les autres sujets (LOAO), LAB = report direct de la concentration mesurée dans la condition source; même jeu de 24 sujets dans chaque direction. Bandes approx. 90% par résidus nichés, non garantie conformelle. Les sept critères préfixés n'ont pas changé (MAE<=1 mmol/L, gain>=15%, >=2/3 sujets améliorés, |biais|<=0,5, >=80% dans ±1, couverture >=80%, largeur médiane<=4 avec bandes finies).

| Direction / modèle | MAE mmol/L | RMSE | Biais | ±1 mmol/L | Couverts | Largeur médiane mmol/L |
|---|---:|---:|---:|---:|---:|---:|
| N→H B0 | 3,878 | 5,546 | -0,614 | 5/24 | 22/24 | 23,28 |
| N→H LAB | 4,651 | 7,391 | -0,745 | 4/24 | 22/24 | 30,32 |
| H→N B0 | 2,739 | 4,567 | +0,141 | 9/24 | 22/24 | 21,015 |
| H→N LAB | 4,651 | 7,391 | +0,745 | 4/24 | 22/24 | 30,32 |

LAB: médiane d'écart absolu 2,740 mmol/L, N→H **MAE +19,94%** par rapport au standard, 12/24 améliorés; H→N **MAE +69,79%**, 8/24 améliorés. Couverture 22/24 =91,67% (IC binomial exact 95% 73,00–98,97%) pour les deux modèles dans chaque direction, obtenue au prix de bandes extrêmement larges. **1/7 critères** pour LAB dans chaque direction, seul critère de couverture satisfait. Aucune suppression post hoc, aucune adaptation au test. Contrôle descriptif additionnel de format : 31 lectures de sprint 3 par bras au fichier, toutes chaînes numériques à point décimal; aucune >30 mmol/L, sans exclure sur ce seuil non préspécifié.

Ce résultat négatif circonscrit la transférabilité d'une lactatémie directe entre **deux conditions distinctes de ce protocole**; ne pas généraliser à lactate à effort identique, taux glycolytique, fraction énergétique ni profils d'endurance. Ce n'est pas la preuve que toute estimation est impossible, ni un plafond théorique, ni une recommandation de ventilation. Le modèle G-Index, ASR/APR, ancre maximale indépendante et historique libre n'ont pas été évalués. Il confirme l'importance de considérer le contexte et de ne pas traiter le lactate comme un label physiologique universel.

## Reproduction et protection

[Runner](../research/historical-physiology/simprorun_incline_qc.py) commit initial e2baaee8. Première exécution s'est arrêtée sur un doublon de clé/(probe 3); correction 72db6f42 **exclut** les deux sujets selon le gel, sans choisir une mesure. Seconde exécution QC : 0 paires, car toutes les valeurs numériques étaient encodées comme texte; correction 6caf46c7 avant le premier score, conversion stricte décimale à point sans imputation. Aucun changement de cible, de seuil ou de population fondé sur un score. Reproduction:
```bash
python -m py_compile research/historical-physiology/simprorun_incline_qc.py
python research/historical-physiology/simprorun_incline_qc.py /private/simprorun /private/incline > result.json
```
Deux exécutions identiques octet pour octet, SHA256 d96ff515b645f47c897d2d4583dbc0f7159121f2b348b1bf036160b0fc68c54a. Test de mauvais hash rejeté, parseur décimal strict vérifié (chaîne numérique positive acceptée, virgule et NA rejetés). Fichiers privés, aucune donnée ou clé individuelle dans Git. Aucun contact, aucune donnée client, aucune acquisition Nolio.

## Portée et prochaine étape
Bertuzzi 2015 Figshare 7899590 CC BY 4.0 ne contient que JPG (9 sujets, pas de données individuelles); Yilmaz 2025 400m Figshare 28783613 sans licence de données affichée, pas de fichier ouvert; Meixner 2024, Dunst 2023, hypoxie 2022 (10.3389/fphys.2022.1010086), étude polonaise 2024 Wingate, Leuven 2026 camp altitude : données individuelles sur demande/non démontrées librement. Pas d'accès ni de contact. 
G-Index exclusivement candidat au rôle diagnostique de VLamax, non admis, **pas de score ajouté**. Rechercher une cohorte CAP/vélo adulte avec identifiants pseudonymes communs, référence lactate/énergétique distincte, ancre aérobie maximale indépendante, antériorité vérifiable, comparaison aux métriques standard; avis coach indépendant toujours manquant. Aucune modification du stable, CP/CS/PMA/VMA, VO₂max, W′/D′, ratios, LT1/LT2/MLSS, CSS, économie, TTE/durabilité, DQI, candidature, classement, IA/DET, zones, plans, Nolio, affichage, fusion, activation ou déploiement. 
