# G-Index — Sterkowicz 2016 et Zhao 2026 : acquisition primaire et transfert entre groupes

21/12/2026 — reprise `e13981edaad03722ffe845029fefa96789e63985`. Deux sources nouvelles, pas de réanalyse Archacki/Zagatto/Sousa ni GoldenCheetah. **Résultat négatif circonscrit, G-Index non admis.** La question demeure le remplacement fonctionnel de l'axe VLamax dans TFCL 2.1, pas la reproduction numérique de VLamax ni la substitution d'autres facteurs. Aucun test lactate imposé aux clients.

## 1. Sterkowicz — données réellement appariées, transfert de modèle mécanique entre groupes

[Article PLOS ONE](https://doi.org/10.1371/journal.pone.0155985), [PMC4878781](https://pmc.ncbi.nlm.nih.gov/articles/PMC4878781/), Sterkowicz et al. 2016, Pologne, judokas compétitifs (13) et étudiants non entraînés (19), test Wingate 30 s sur ergomètre (charge 8,3 % de masse), lactate plasmatique au repos et 3 min après le test. Fichier supplémentaire S1 [DOI](https://doi.org/10.1371/journal.pone.0155985.s001), CC BY, archive officielle NCBI PMC OA Cloud version 1 : `https://pmc-oa-opendata.s3.amazonaws.com/PMC4878781.1/pone.0155985.s001.xlsx`, 38542 octets, MD5 `d4a5a5ec4a17376888348bff92332c47` conforme au manifeste, SHA256 `7465fd321957e6a7e7173bbfe8aae3c9684d371c878df187b345022484f89806`. Les données individuelles n'entrent pas dans Git.

[Protocole](../research/historical-physiology/sterkowicz_group_lactate_protocol.md) gel `90dc52e14b83f33b02cfb1fa437877b6ebe3a85b` avant téléchargement, mapping exact `49482ccfb70d0c36349968182d8928afcffb4ea0` avant examen des scores. [Runner](../research/historical-physiology/sterkowicz_group_lactate.py) gel `81d820e9d17242348d84c9d8d6f67c0e351a70f4` avant évaluation. Cible : différence mesurée de lactatémie 3 min post–repos, **pas** pic établi, débit glycolytique ou VLamax. Référence issue d'un prélèvement et non calculée à partir des entrées mécaniques, mais provenant du même effort : ni visite indépendante, ni historique antérieur, ni ancre aérobie de même sport. Ce contraste secondaire vérifie une condition nécessaire de transportabilité d'un signal mécanique, et non le modèle complet G-Index.

### Contrôle d'admissibilité

32 lignes, 32 clés distinctes, deux groupes confirmés. 25/32 paires admissibles (6/13 judokas, 19/19 étudiants). 5 exclusions preuve d'âge adulte insuffisante, 2 delta publié non concordant avec post−pré à ±0,05 mmol/L selon règle gelée ; sans correction rétrospective. Aucune exclusion selon erreur de modèle, imputation ou appariement par position. RPP W/kg, RTW J/kg et FI % disponibles et cohérents pour les lignes admises. Âge individuel requis >=18. Les groupes de source ne sont jamais des entrées du modèle.

### Modèles et seuils

B0 médiane d'apprentissage ; B1 pic de puissance relatif RPP ; B2 travail total relatif RTW ; B3 RPP+RTW ; M1 B3+indice de fatigue FI. La puissance moyenne est RTW/30 à durée fixe, donc pas une preuve additionnelle. Ridge alpha 1 standardisé sur train uniquement, pas de tuning ni de clipping. LOAO par athlète et groupe entier réservé. Quantiles résiduels LOAO internes au train, bandes nominales 90 % approximatives (rang plafond 0,9×(n_train+1)). Comparaison à la meilleure MAE B0–B3 sur exactement les mêmes cas. 7 seuils exploratoires repris des préenregistrements Chen/Botek pour rendre les échecs comparables, non normes cliniques : MAE ≤1 mmol/L ; gain ≥15 % (minimiser l'ajout d'une variable inutile) ; ≥2/3 individus strictement améliorés (pas de bénéfice moyen au détriment de la majorité) ; |biais|≤0,5 ; ≥80 % à ±1 ; couverture ≥80 % et largeur médiane ≤4 (éviter couverture artificielle par bandes trop larges). Aucun seuil modifié après résultats.

### LOAO, n=25

Toutes erreurs et largeurs en mmol/L; biais = prédit − mesuré.

| Méthode | MAE | RMSE | Biais | Erreur abs. médiane | ±1 | Couverture | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 1,956 | 2,367 | −0,489 | 1,650 | 7/25 | 23/25 | 9,040 |
| B1 | 1,958 | 2,342 | +0,057 | 1,752 | 8/25 | 24/25 | 8,416 |
| B2 | 1,975 | 2,324 | +0,030 | 1,726 | 6/25 | 22/25 | 8,753 |
| B3 | 1,859 | 2,239 | +0,071 | 1,495 | 6/25 | 23/25 | 8,275 |
| M1 | 1,839 | 2,263 | +0,049 | 1,589 | 6/25 | 22/25 | 8,181 |

Gain M1 vs B3 **1,11 %** (seuil 15 %), 14/25 strictement améliorés (56 %, seuil 2/3). M1 à ±1 : 24 %, IC95 % binomial exact 9,36–45,13 % ; couverture 88 %, IC95 % 68,78–97,45 %. Bandes trop larges, RMSE dégradée vs B3 ; **2/7** conditions remplies (biais, couverture). Les IC binomiaux sont descriptifs, ne tiennent pas compte de la dépendance due aux trains LOAO recouvrants.

### Réserver totalement un groupe

Judokas -> étudiants : 6 individus en apprentissage, inférieur à 8 prévu, pas d'ajustement.
Étudiants -> judokas : 19 train / 6 test, aucune exposition aux sujets réservés.

| Méthode | MAE | RMSE | Biais | Erreur abs. médiane | ±1 | Couverture | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 2,095 | 2,577 | +2,095 | 1,665 | 2/6 | 5/6 | 7,740 |
| B1 | 4,283 | 4,588 | +4,283 | 4,133 | 0/6 | 1/6 | 6,001 |
| B2 | 2,929 | 3,314 | +2,929 | 2,711 | 0/6 | 3/6 | 7,134 |
| B3 | 4,018 | 4,293 | +4,018 | 3,751 | 0/6 | 2/6 | 5,992 |
| M1 | 3,950 | 4,216 | +3,950 | 3,699 | 0/6 | 2/6 | 6,386 |

M1 **88,55 % plus d'erreur** que B0 (gain −88,55 %), 1/6 amélioré, 0/6 à ±1 (IC95 % 0–45,93 %), 2/6 couverts (IC95 % 4,33–77,72 %), **0/7** conditions. Groupe réservé ≠ centre externe. Petit effectif réservé, exclusions disproportionnées dans le groupe judoka, population non représentative des sportifs d'endurance. Aucun jugement physiologique individuel sur le groupe, aucune causalité. Le résultat ne permet pas de transporter une interprétation glycolytique des seules puissances et fatigue d'une population à l'autre. Il n'exclut pas un futur modèle distinct pour cyclistes d'endurance avec une vraie ancre aérobie et une référence indépendante.

## 2. Zhao — trois fichiers vérifiés, aucune paire admissible

[Article](https://doi.org/10.7717/peerj.21682), [PMC13840725](https://pmc.ncbi.nlm.nih.gov/articles/PMC13840725/), CC BY selon manifeste OA Cloud version 1. Shanghai, 36 nageurs universitaires, 12/bras CON/UH/LH, 6×20 s/10 s ergomètres bras et jambes, avant/après quatre semaines. Contribution glycolytique énergétique estimée depuis le lactate, pas un débit mesuré. Aucune ancre VO₂max/PMA ni puissance maximale complète. [Protocole](../research/historical-physiology/zhao_energy_reference_stability_protocol.md) `91d728b217ff96afdaef1ecb098bd06c367a23ad` avant acquisition, visait uniquement une analyse secondaire de persistance de la référence énergétique dans le groupe CON, pas un modèle mécanique.

Les trois fichiers téléchargés via l'archive officielle `https://pmc-oa-opendata.s3.amazonaws.com/PMC13840725.1/`, tailles/MD5 conformes au manifest préfixé :

| Fichier | Octets | SHA256 |
|---|---:|---|
| peerj-14-21682-s001.xlsx | 16377 | ba7183e8d8145eef312961db362224f6ca88e6b37b60892f12fc7c44187a3c50 |
| peerj-14-21682-s002.xlsx | 17461 | 4331570381425d7237a8a96e8150f25cc945f5eda2b88aaa59f97b3d08661656 |
| peerj-14-21682-s003.xlsx | 12004 | f71dea80c807719505ffd2c7f6b79bdc494c25b2816cd03fc8e7ff2938b3434a |

S1 et S2 : chacun 36 lignes, trois groupes de 12, pas de colonne âge individuel ni identifiant participant hors groupe. S3 : 12 lignes de résumé groupe/temps FC/charge, sans âge ou clé individuelle. L'âge moyen ne suffit pas pour garantir inclusion adulte. Ne pas joindre par position ; **0 paire admissible**, pas de fit, MAE, couverture ou résultat de stabilité. Ne pas réessayer sans preuve d'âge et clé/licence/énergie compatible. Absence d'admissibilité ≠ données invalides.

## 3. Reproduction et contrôle logiciel

Exécuter les scripts de la branche spécifiée, données sous accès local privé seulement, récupérées depuis les sources officielles exactes ci-dessus. Versions Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Depuis la racine du dépôt :

```bash
umask 077
python -m py_compile research/historical-physiology/sterkowicz_group_lactate.py
python research/historical-physiology/sterkowicz_group_lactate.py /chemin/prive/pone.0155985.s001.xlsx /chemin/prive/zhao > /chemin/prive/r1.json
python research/historical-physiology/sterkowicz_group_lactate.py /chemin/prive/pone.0155985.s001.xlsx /chemin/prive/zhao > /chemin/prive/r2.json
cmp /chemin/prive/r1.json /chemin/prive/r2.json
sha256sum /chemin/prive/r1.json
```

Compilation réussie ; 2 exécutions identiques octet pour octet, SHA256 sortie agrégée `abc566a6f192252a226e082c1add7d7e8af881085d4c051a91f37205acb96738`. Vérification indépendante du verrou empreinte par appel `verify(Path(source), "0"*64)` : ValueError attendue obtenue. Aucune donnée individuelle dans les résultats. Pas de nouvelle suite de tests application ni test navigateur (aucune modification d'affichage). Ni réplication scientifique à un autre centre ni retest réel : les deux exécutions prouvent uniquement la reproductibilité du calcul.

## 4. Conséquence et reprise

Cette passe : un nouvel essai individuel sur 25 cas adultes + un échec d'admissibilité de 36 participants. Résultats négatifs, pas une validation G-Index ou des décisions coach. L'absence d'ancre aérobie indépendante, d'antériorité personnelle, de référence énergétique séparée, de centre indépendant et de revue coach reste décisive. Il n'y a pas de motif pour prescrire un test par défaut à tous les athlètes, produire une classe glycolytique ou agréger d'autres facteurs. VLamax documentée conservée distinctement, axe G-Index non admis ; autres indicateurs et hiérarchie TFCL 2.1 inchangés. Source chaleur DOI 10.1002/ejsc.70126, hockey DOI 10.3390/sports14030116 et biopsie féminine football DOI 10.1007/s00421-025-06028-1 : données sur demande/restrictions, pas acquises ni contact. Ne pas réévaluer les mêmes cohortes ou ajuster M1 sur les jeux réservés. 

Prochaine acquisition prioritaire : **adultes CAP/vélo endurance, efforts courts maximaux attestés, ancre aérobie indépendante du même sport, datation et référence énergétique indépendante**, comparer standard simple à candidat non redondant sur jeux réservés, puis test-retest et avis coach daté aveugle. Réutiliser la voie officielle PMC OA Cloud si licence satisfaite. VLamax longitudinale distincte et admission du périmètre coach restent ouvertes. Pas de modification de Compass, Brief, signatureCoachPresentation.mjs, classement, IA/DET, zones, plans, stable, Nolio, aucun transfert externe, contact, fusion, activation ou déploiement.
