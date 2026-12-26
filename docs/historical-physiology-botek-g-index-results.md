# G-Index — Botek 2022 : sprint, VO₂max indépendant et lactatémie lors d'une seconde visite (21/12/2026)

**Deuxième essai nouveau de cette passe, résultat négatif et circonscrit.** Ici les trois familles de données sont effectivement appariées, mais la combinaison mécanique + aérobie + déclin n'améliore pas le comparateur simple, et l'incertitude individuelle est excessive.

## Source, provenance, gel et admissibilité
Botek M, Khanna D, Krejčí J, Valenta M, McKune A, Sládečková B, Klimešová I. *Molecular Hydrogen Mitigates Performance Decrement during Repeated Sprints in Professional Soccer Players*. Nutrients 14(3):508 (2022), [DOI](https://doi.org/10.3390/nu14030508), [PMC8838970](https://pmc.ncbi.nlm.nih.gov/articles/PMC8838970/), CC BY 4.0 confirmé via XML Europe PMC. Cohorte de 16 footballeurs professionnels masculins à Olomouc (17–21 ans) ; première visite laboratoire avec mesure directe des échanges gazeux lors d'une rampe tapis ; puis deux visites terrain espacées d'une semaine, ordre HRW/placebo randomisé et inversé à la visite 2. Sprint 15 × 30 m sur piste intérieure, 20 s récupération, photocellules, lactate capillaire immédiatement après la dernière répétition. Aucun conseil de supplémentation extrapolé.
- [Protocole avant acquisition](../research/historical-physiology/hydrogen_soccer_temporal_lactate_protocol.md) commit `ecfd84d33c45e3d4a8b47cc9b13d1a0fc1264c04`.
- [S1 ZIP officiel PMC OA Cloud](https://pmc-oa-opendata.s3.amazonaws.com/PMC8838970.1/nutrients-14-00508-s001.zip) (21 489 octets ; MD5/ETag et taille confirmés, SHA256 `3b2200d51edb3b7a3e8bb32e7b8a80d3a2837b3aadc760ed60586c2e7b412730`), fichier unique XLSX `nutrients-1517140-supplementary.xlsx`, 24 318 octets, SHA256 `0cfc767c6905774251f0b7d1b7bf74cc1b8f35fd268fb3e1fc864fd0baae5153`. Acquisition autorisée, stockage privé hors Git.
- 16 clés distinctes feuille 1 ; âge, VO2max en mL/kg/min et deux lactatémies associées sur chaque ligne, premier traitement indiqué ; feuille 2 : 240 lignes en 16 blocs explicitement étiquetés, clé indiquée à la répétition 1, numérotation 1–15 sans interruption. Vérification des limites de bloc et jointure par clé explicite, **aucune jointure par ordre des lignes interfeuilles**. Exclus 2 sportifs non admissibles selon l'âge adulte fixé ; **14/16 adultes complets**. 7 par ordre de traitement ; aucune donnée personnelle individuelle publiée.
- [Runner figé avant scores](../research/historical-physiology/hydrogen_soccer_temporal_lactate.py) commit `e7d4728a922a1aac13d0da5aa1a381183df4b690` ; utilise évaluateur Chen figé (SHA contrôlé). Entrées : vitesse moyenne 30 m premier sprint de la première visite, VO₂max laboratoire antérieur, et pour M1 déclin sur 15 temps à cette première visite (100 × [somme/(15×meilleur) −1]). La vitesse 30 m n'est pas MSS, VO₂max n'est pas VMA, **aucun calcul ASR réel**. Cible seconde visite : concentration lactate immédiate après sprints, pas delta, pas débit glycolytique, pas VLamax. LAB = concentration de la visite antérieure. Pas de relance ou réglage après lecture des scores.

## Résultats
LOAO, 14 sujets réservés tour à tour. MAE, RMSE, biais (prédit − observé) et largeur en mmol/L. Couverture empirique des bandes à cible nominale 90 %, IC binomial exact 95 % descriptif (plis corrélés ; pas de garantie formelle conformale).

| Modèle | MAE | RMSE | Biais | ±1 | Couverture (IC 95 %) | Largeur |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 2.014 | 2.503 | 0.371 | 5/14 | 13/14 (66.1–99.8 %) | 10.393 |
| B1 | 1.923 | 2.463 | -0.081 | 4/14 | 13/14 (66.1–99.8 %) | 10.154 |
| B2 | 1.949 | 2.438 | 0.072 | 5/14 | 12/14 (57.2–98.2 %) | 9.340 |
| B3 | 2.037 | 2.488 | -0.011 | 3/14 | 14/14 (76.8–100.0 %) | 9.321 |
| LAB | 1.736 | 2.146 | 0.650 | 5/14 | 13/14 (66.1–99.8 %) | 8.243 |
| M1 | 2.153 | 2.750 | -0.012 | 3/14 | 12/14 (57.2–98.2 %) | 11.041 |

B0 médiane ; B1 vitesse 30 m ; B2 VO₂max ; B3 vitesse + VO₂max ; M1 B3 + déclin ; tous coefficients ridge alpha=1 fixés avant scores. M1 dégrade MAE de **11,96 %** vs B1, 8/14 améliorations individuelles, 3/14 à ±1, 12/14 couverts, largeur 11,041 mmol/L, **2/7** critères exploratoires (seuls biais et couverture passent). LAB 1,736, mais nécessite lactate non disponible dans le cadre terrain. L'ajout d'une ancre aérobie ou du déclin ne surpasse donc pas ici la vitesse seule. Transferts par ordre non évaluables (7/7 <8/8 requis), différence lactate entre visites absolue médiane 1,6 mmol/L, pas de test-retest à conditions identiques. Ne pas élargir la population ou relâcher les seuils après résultat.

## Conséquences
- Cet essai réduit le manque de données appariées en fournissant des preuves individuelles avec temporalité, sprint vérifié et **VO₂max mesuré indépendant**, dans une population intermittente spécifique. Mais aucune preuve de profil glycolytique utile au coaching, pas de CAP d'endurance, pas d'ASR/MSS/VMA valide, pas de validation externe par centre, pas de décision indépendante. La concentration lactatée est un marqueur de réponse intégrée, non un flux.
- Ces résultats, comme Chen, sont négatifs uniquement pour les combinaisons et protocoles testés. Ne pas attribuer une conclusion universelle au G-Index ni imposer du lactate aux clients. Une étude d'endurance CAP/vélo réellement appariée avec ancre mécanique aérobie qualifiée et référence énergétique indépendante reste prioritaire.
- G-Index exclusivement remplacement potentiel de la fonction diagnostique VLamax ; aucune admission, aucun score ou norme ; autres facteurs TFCL 2.1 intacts et VLamax documentée distincte. Aucun effet sur classement, plans, IA/DET, zones, Nolio, stable, aucun transfert externe, contact, fusion, activation ou déploiement.

## Reproduction
```bash
# ZIP officiel, extraire le XLSX dans un dossier privé hors Git.
python -m py_compile research/historical-physiology/hydrogen_soccer_temporal_lactate.py
python research/historical-physiology/hydrogen_soccer_temporal_lactate.py /private/nutrients-1517140-supplementary.xlsx
```
Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Deux exécutions identiques, SHA256 sortie agrégée `9808f63ee3bb17b934485c4c75927406775baeb5e650a38480efd09b3494a3b0`; runner SHA256 `5205379193abd93024dd7eaea3d12b00526b24b66a2cac445a6cae6d155ad281`, compilation réussie, mauvais hash rejeté. Aucun score individuel, aucune fixture assimilée à preuve.
