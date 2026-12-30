# G-Index — Chang 2026 : lactate après effort d'une autre condition (21/12/2026)

**Résultat négatif, exploratoire, aucun indice admis.** Cible nouvelle (et non nouvelle cohorte) : prédire la réponse lactatée d'une autre session chez les mêmes adultes, à partir de la mécanique seule et d'une ancre VO2. Ce n'est ni un flux glycolytique, ni VLamax, ni preuve de coaching. G-Index demeure exclusivement candidat au remplacement de la fonction diagnostique de VLamax, pas des autres facteurs de TFCL 2.1.

## Acquisition effective : trois nouveaux contrôles d'admissibilité

Les protocoles ont été enregistrés avant ouverture des fichiers. Les quatre XLSX officiels CC BY ont été acquis localement; aucune ligne individuelle n'est versionnée.

| Source et protocole gelé | Fichier, SHA256 | Constat et décision |
|---|---|---|
| Chmura et al. 2022, [article](https://doi.org/10.1371/journal.pone.0276314), [S1](https://doi.org/10.1371/journal.pone.0276314.s001), [protocole](../research/historical-physiology/chmura_g_index_lactate_protocol.md) f1da6c95 | 85 249 octets; 92ae208a422293b0d57ecfb2cf3d2d5de8c91ce55ae432f95ad310e7465b7eec | 24 footballeurs annoncés; 22 lignes condition tempérée et 22 chaude; 10×6 s vélo, récupération 90 s, lactate avant et après sprints pairs. Pas d'âge individuel, l'article prévoit consentement des mineurs : 0 adulte attesté, aucun ajustement. |
| Skalenius et al. 2019, [article](https://doi.org/10.1371/journal.pone.0217856), [S1](https://doi.org/10.1371/journal.pone.0217856.s003), [protocole](../research/historical-physiology/skalenius_lactate_protocol.md) 6fc0ad4e | 60 338 octets; f83f5392e186de1442e6ebd2de93189bc75255c91ef3bf9442a44e61ef220849 | 23 personnes, sprinteurs 400 m, 300 m avant/après stage de 3 semaines, lactate 1/8/15/22 min. 23/23 âges et records 400 m masqués explicitement; 9 paires indoor→indoor, 8 indoor→outdoor, 6 autres/non admissibles. Pas de borne adulte attestée : 0 paire admissible, aucun ajustement. |
| Chycki et al. 2018, [article](https://doi.org/10.1371/journal.pone.0205708), [S1](https://doi.org/10.1371/journal.pone.0205708.s001), [S2](https://doi.org/10.1371/journal.pone.0205708.s002), [protocole](../research/historical-physiology/chycki_lactate_protocol.md) 1a6a0ddc | S1 21a30ec581d3a38f8c3671c6f9340d7fe844e6d4a09733da47ff42748fbfba0b; S2 3193925a1579b3932d50ac9566c5467e7f5bda4bc009e437087bf669a195caef | 16 hommes adultes pratiquant les sports de combat; 4×30 s Wingate jambes/bras, trois semaines; lactate repos et 3 min. S1 6×6 agrégats, S2 32 lignes numériques, 8/groupe/temps, aucun identifiant de personne. Ne pas reconstituer les identités par rang ou empreinte anthropométrique. 0 paire strictement appariée, aucun ajustement. |

Matomäki 2024 (10.1371/journal.pone.0307275) : droits tiers sous contrat. Caféine 2019 (10.1371/journal.pone.0210275) : suppléments figures TIF seulement. Gutknecht 2022 : sur demande. Yang 2023 : pas de fichier individuel confirmé. Almquist 2021 : complément non acquis dans cette passe. Ne pas répéter ces contrôles sans changement réel des pièces; aucune reconstruction de graphique, aucun contact.

## Étude directe sur cohorte existante Chang

[Source primaire, DOI 10.17632/jcthkyfsvd.1](https://doi.org/10.17632/jcthkyfsvd.1), licence CC BY 4.0, Corée, 12 hommes adultes récréatifs, 4 conditions crossover. Fichier EPC XLSX SHA256 f5d1033ac70b1692fb8294bfba3c000c33f4c4056f4da33e3265cffcfc8e175d. 48 lignes appariées, 12/12 pour chaque direction. Après fatigue et récupération, 5 sprints maximaux de 10 s. Condition source CON (récupération passive) et destination PLA (placebo); inversion en sensibilité. Cible BLa Post-perf mesurée dans la **condition distincte**, sans utiliser le lactate cible ni ses performances dans les entrées. L'unité n'est pas attestée par le fichier: MAE en unité source, autres erreurs relatives. Pas de chronologie individuelle attestée, pas de test à frais, pas de PMA indépendante. L'ancre rapportée VO2max ne remplace pas PMA. La précédente expérience Chang visait la performance mécanique de sprints suivants; celle-ci vise une réponse lactatée distincte.

[Gel avant évaluation](../research/historical-physiology/chang_lactate_cross_condition_protocol.md) 38547f4e; [runner gelé](../research/historical-physiology/chang_lactate_cross_condition.py) bc5feb51. Leave-one-athlete-out, ridge alpha=1 sur logs, standardisation apprentissage uniquement; bandes internes 90 % exploratoires par résidus log hors sous-échantillon. Comparaison au meilleur comparateur simple sur les mêmes personnes (critère volontairement exigeant, pas sélection d'un modèle final). B0 médiane de référence log; B1 puissance moyenne sprint 1; B2 puissance moyenne cinq sprints; B3 VO2max; B4 B2+B3; M1 B4+ratio moyenne S2–5/S1; M2 M1+nombre de sprints de fatigue; LAB report direct du lactate de la session source, comparateur laboratoire non accessible en routine terrain.

### Primaire CON→PLA

| Méthode | MAE unité source | MAPE % | RMSPE % | Biais % | Dans ±10 % (/12) | Couverts (/12) | Largeur médiane % cible |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 1,483 | 8,239 | 12,349 | -0,854 | 8 | 11 | 77,539 |
| B1 | 1,758 | 9,980 | 13,990 | 0,858 | 8 | 11 | 84,629 |
| B2 | 1,833 | 10,475 | 13,396 | 1,065 | 7 | 11 | 81,519 |
| B3 | 1,952 | 11,047 | 16,430 | -0,005 | 7 | 11 | 103,198 |
| B4 | 2,321 | 13,313 | 16,388 | -0,083 | 5 | 11 | 103,732 |
| M1 | 2,201 | 12,737 | 16,365 | 0,392 | 5 | 11 | 89,013 |
| M2 | 2,611 | 15,183 | 18,949 | -0,233 | 4 | 11 | 91,445 |
| LAB | 3,658 | 23,076 | 27,650 | 6,348 | 3 | 11 | 118,632 |

M1 : +54,60 % d'erreur contre B0, 4/12 individus améliorés, limites d'accord relatives -33,10/+33,88 %. M2 : +84,29 %, 2/12 améliorés, limites d'accord -39,02/+38,56 %. M1 et M2 : chacun seulement **2/7 critères** (couverture et aucune abstention), sur les seuils exploratoires gelés : MAPE ≤10 %, réduction ≥10 %, ≥70 % individus améliorés, ≥80 % dans ±10 %, couverture ≥80 %, largeur médiane ≤40 %, aucune abstention. Couverture 11/12 = 91,7 %, IC95 % binomial exact 61,5–99,8 %; diagnostic de bandes trop larges, aucun intervalle clinique validé. Critères d'admission inchangés.

Sensibilité PLA→CON : B0 23,893 % MAPE; M1 22,770 % (gain 4,70 %, 6/12 contre B0, 2/12 dans ±10 %, 11/12 couverts, largeur 90,139 %); M2 24,258 % (6/12 améliorés, 2/12 dans ±10 %, 12/12 couverts, largeur 87,615 %); LAB 24,020 %. M1/M2 2/7 critères chacun. Ces deux directions ne sont pas deux cohortes indépendantes. Le report de lactate n'est pas un test-retest de protocole identique.

## Reproduction et verrous

Depuis la branche de recherche avec source licitement acquise hors Git, Python avec numpy, scipy et openpyxl :

```sh
python -m py_compile research/historical-physiology/chang_lactate_cross_condition.py
python research/historical-physiology/chang_lactate_cross_condition.py /chemin/prive/epc.xlsx > /tmp/resultat1.json
python research/historical-physiology/chang_lactate_cross_condition.py /chemin/prive/epc.xlsx > /tmp/resultat2.json
cmp /tmp/resultat1.json /tmp/resultat2.json
sha256sum /tmp/resultat1.json
```

Deux exécutions réelles identiques, SHA256 8a65a23555389703e247c4023b0ec0e2a62b70bfddc493237be5cd1d66a71cca; compilation réussie; fichier à empreinte erronée rejeté (code 2). Sortie agrégée, aucune identité. Incertitudes exactes et toutes les variantes produites par le runner. Aucun réajustement sur les folds, aucun essai de remplacement post hoc. Le résultat négatif ne démontre pas l'impossibilité universelle d'un profil glycolytique: protocole post-fatigue, petit n masculin, conditions différentes, référence physiologique limitée, pas de temps/centre externe ni de jugement coach. **Pas d'admission du G-Index, pas de test sanguin demandé aux clients, pas de score/prescription, pas d'inférence de VLamax.** Conserver observations mécaniques standard et autres axes inchangés; aucun effet stable, IA/DET, classement, zones, plans, Nolio ou affichage. Prochain : jeu adulte apparié avec efforts courts frais, ancre aérobie de même sport et référence glycolytique distincte, chronologie vérifiable, reproduction externe et bénéfice décisionnel indépendant. Les trois sources bloquées ne doivent pas être reciblées sans nouvelle pièce admissible.
