# G-Index — Chen 2026: transfert temporel Wingate / réponse lactatée (21/12/2026)

**Résultat négatif nouveau et circonscrit.** Aucun G-Index admis, aucune estimation VLamax, aucune modification du moteur stable. Les puissances et l'indice de fatigue préintervention ne permettent pas ici une prédiction individuelle assez précise de la réponse lactatée une semaine plus tard. Il ne s'agit pas d'une cohorte de cyclistes d'endurance.

## Source et acquisition
Chen R, Li D, Jia B, Ma Y. *Effects of ischemic preconditioning on lower-limb anaerobic performance and neuromuscular adaptations*. PeerJ 14:e21296 (2026), [DOI](https://doi.org/10.7717/peerj.21296), [PMC13256049](https://pmc.ncbi.nlm.nih.gov/articles/PMC13256049/). CC BY 4.0, confirmé dans le XML Europe PMC. Méthodes : 22 femmes pratiquant le Sanda, âge d'inclusion 18–25 ans, deux Wingate maximaux 30 s à 0,075 kg de charge/kg, avant et après intervention de sept jours IPC ou simulacre. Lactate capillaire au repos et immédiatement après, différence publiée (mmol/L). Puissance pic et moyenne en W, fatigue en pourcentage confirmés par figures 3–4. Aucune ancre aérobie indépendante, aucune mesure de débit glycolytique, ni lactate de pic, ni VLamax.
- [Protocole prospectif](../research/historical-physiology/chen2026_lactate_transfer_protocol.md) commit `3b41334e26ddd6c3d003e967cf890b45248c2429`, avant consultation du supplément.
- Accès éditeur DOI suppléments HTTP403 ; endpoints PMC bin n'ont pas livré d'archives valides ; Europe PMC XML acquis mais paquet suppléments expiré. Acquisition réussie par **miroir officiel NCBI PMC Open Access Cloud**, préfixe public [PMC13256049.1](https://pmc-oa-opendata.s3.amazonaws.com/?list-type=2&prefix=PMC13256049.1/), fichiers vérifiés taille et MD5/ETag du listing :
  - [S2 XLSX](https://pmc-oa-opendata.s3.amazonaws.com/PMC13256049.1/peerj-14-21296-s002.xlsx), 17 754 octets, SHA256 `86813154372cc9d9abd818203d92dd707952c789b27924f3ecfe81d1c0eebe49`.
  - [S3 codebook](https://pmc-oa-opendata.s3.amazonaws.com/PMC13256049.1/peerj-14-21296-s003.docx), 14 651 octets, SHA256 `26856a137320971fb10c57a442e6cf0aef82b43d1be53a76e0193bed24bcaa94`.
- Une feuille, 22 lignes distinctes avec données pré/post sur la **même ligne** (aucun rapprochement interfeuilles ni identifiant publié nécessaire). 22/22 valeurs finies pour champs requis, 22/22 deltas concordants à 0,051 mmol/L près ; 1 ligne exclue car âge hors critère d'inclusion publié, sans révéler l'âge. 21 adultes admissibles, IPC 10, sham 11. Codebook group 1 IPC, 2 sham. Aucune donnée individuelle ni source brute dans le dépôt. 
- [Runner figé](../research/historical-physiology/chen2026_lactate_transfer.py) commit `693a0067acd1da88fcc2e1fd7bd71663ea52961b`, avant premier calcul des scores. M1 ridge fixe (alpha=1) pic + moyenne + fatigue, comparé à médiane B0, pic B1, moyenne B2, pic+moyenne B3 ; LAB persistance du delta lactate antérieur, non réalisable sur historique non invasif. Travail total exclu car redondant.
 
## Résultats agrégés
MAE, RMSE, biais (prédit − observé), largeur moyenne de bande en mmol/L. Couverture empirique des bandes à cible nominale 90 %, IC binomial exact 95 % ; quantile des erreurs leave-one-out internes à l'entraînement, sans garantie formelle de couverture conformale et sans indépendance entre plis. Les intervalles binomiaux sont descriptifs. Aucun réglage après résultats.

### LOAO — 21 sujets réservés tour à tour

| Modèle | MAE | RMSE | Biais | ±1 | Couverture (IC 95 %) | Largeur |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 1.695 | 2.033 | 0.114 | 8/21 | 19/21 (69.6–98.8 %) | 7.438 |
| B1 | 1.623 | 2.026 | -0.016 | 9/21 | 19/21 (69.6–98.8 %) | 7.640 |
| B2 | 1.606 | 1.928 | 0.004 | 8/21 | 19/21 (69.6–98.8 %) | 7.238 |
| B3 | 1.674 | 1.999 | 0.011 | 7/21 | 19/21 (69.6–98.8 %) | 7.304 |
| LAB | 1.800 | 2.719 | -0.514 | 10/21 | 19/21 (69.6–98.8 %) | 10.943 |
| M1 | 1.694 | 2.040 | -0.001 | 7/21 | 18/21 (63.7–97.0 %) | 7.522 |

M1 : gain MAE -5.49 % vs meilleur standard B2 (négatif = dégradation), 5/21 améliorations individuelles, **2/7** critères exploratoires. Échecs : `gain_ge_15pct`, `improved_ge_two_thirds`, `mae_le_1`, `width_le_4`, `within_1_ge_80pct`.

### Transfert bras IPC réservé — 10 sujets

| Modèle | MAE | RMSE | Biais | ±1 | Couverture (IC 95 %) | Largeur |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 1.500 | 1.744 | 0.100 | 3/10 | 10/10 (69.2–100.0 %) | 7.900 |
| B1 | 1.805 | 2.487 | -0.536 | 3/10 | 9/10 (55.5–99.7 %) | 8.110 |
| B2 | 1.609 | 2.279 | -0.702 | 5/10 | 9/10 (55.5–99.7 %) | 7.538 |
| B3 | 1.703 | 2.480 | -0.705 | 4/10 | 8/10 (44.4–97.5 %) | 7.784 |
| LAB | 1.610 | 2.345 | -1.050 | 5/10 | 10/10 (69.2–100.0 %) | 16.600 |
| M1 | 1.711 | 2.492 | -0.615 | 4/10 | 8/10 (44.4–97.5 %) | 7.804 |

M1 : gain MAE -14.07 % vs meilleur standard B0 (négatif = dégradation), 5/10 améliorations individuelles, **1/7** critères exploratoires. Échecs : `abs_bias_le_half`, `gain_ge_15pct`, `improved_ge_two_thirds`, `mae_le_1`, `width_le_4`, `within_1_ge_80pct`.

### Transfert bras sham réservé — 11 sujets

| Modèle | MAE | RMSE | Biais | ±1 | Couverture (IC 95 %) | Largeur |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 1.614 | 2.063 | 0.277 | 5/11 | 10/11 (58.7–99.8 %) | 7.200 |
| B1 | 1.577 | 1.963 | 0.099 | 5/11 | 11/11 (71.5–100.0 %) | 8.614 |
| B2 | 1.555 | 1.898 | 0.195 | 4/11 | 11/11 (71.5–100.0 %) | 8.061 |
| B3 | 1.552 | 1.906 | 0.201 | 4/11 | 11/11 (71.5–100.0 %) | 8.430 |
| LAB | 1.973 | 3.018 | -0.027 | 5/11 | 10/11 (58.7–99.8 %) | 11.400 |
| M1 | 1.607 | 1.970 | 0.419 | 4/11 | 11/11 (71.5–100.0 %) | 8.209 |

M1 : gain MAE -3.55 % vs meilleur standard B3 (négatif = dégradation), 4/11 améliorations individuelles, **2/7** critères exploratoires. Échecs : `gain_ge_15pct`, `improved_ge_two_thirds`, `mae_le_1`, `width_le_4`, `within_1_ge_80pct`.

## Conclusions et limites
- La moyenne sur 30 s seule (B2) fait mieux que la combinaison M1 en LOAO (1,606 vs 1,694 mmol/L). Erreur absolue moyenne +5,49 %, 5/21 personnes améliorées, 7/21 dans ±1, largeur 7,522 mmol/L >4. Les deux transferts de bras échouent également (1/7 et 2/7). La couverture apparemment élevée ne compense pas une largeur excessive. Même LAB persistance est insuffisant ; écart absolu pré/post médian 1,1 mmol/L, **pas** test-retest de fiabilité (interventions distinctes).
- La référence capillaire immédiate future est indépendante du calcul mécanique mais n'isole pas le flux glycolytique ; le protocole et la population limitent toute généralisation. Pas de comparaison ASR/APR, PMA/CP, historique Nolio/Garmin, centre indépendant, ou référence de décision coach. Ne pas conclure que tout profil glycolytique non invasif est impossible ni que d'autres durées ou protocoles échouent.
- G-Index seul candidat au remplacement du **rôle diagnostique** VLamax, et non estimation numérique de celle-ci. Reste non admis. Pas de score, de seuil de classe, de pondération, de double comptage avec facteurs existants, de prescription, ni de test supplémentaire imposé. VLamax compatible documentée distincte ; autres facteurs TFCL 2.1 et candidature bêta inchangés. Prochaine priorité : paire adulte CAP/vélo d'endurance avec efforts courts maximaux antérieurs, ancre aérobie indépendante et référence glycolytique/énergétique distincte ; ne pas répéter ce protocole sans cohorte externe ou hypothèse préenregistrée distincte. Indépendance des décisions coach toujours ouverte.

## Reproduction
```bash
# Télécharger S2 et S3 depuis les URLs officielles dans un dossier privé hors Git.
python -m py_compile research/historical-physiology/chen2026_lactate_transfer.py
python research/historical-physiology/chen2026_lactate_transfer.py /private/peerj-14-21296-s002.xlsx /private/peerj-14-21296-s003.docx
```
Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Deux exécutions indépendantes identiques bit à bit, SHA256 JSON agrégé `4f4c00c48ebbf9a0d40bf4b00da4f285b9cea8c473727cd0957fa624142efe66`. Compilation réussie et mauvais hash rejeté. Runner SHA256 `4b9924f54c76af705ed5552db40d2774c84045d62fdf74049ef11bb6cf0f97b0`. Aucun transfert de données, contact, modification Nolio, classement, IA/DET, plans, zones, stable, fusion, activation ou déploiement.
