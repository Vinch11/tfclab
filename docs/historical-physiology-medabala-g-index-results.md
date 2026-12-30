# 22/12/2026 — Medabala : référence lactatémie contextuelle, aucun G-Index admis

## Conclusion pour la décision

**0 paire admissible pour le G-Index, aucun G-Index entraîné.** Nouvelle acquisition de données individuelles de lactatémie publiées : 44 personnes, 132 essais Wingate, 1 056 concentrations, 3 contextes. Les transferts exploratoires de *lactatémie déjà mesurée en laboratoire* franchissent 7/7 critères gelés dans chacun des deux contextes, en validation interne par athlète laissé de côté. Ce résultat ne permet pas de remplacer la VLamax : le modèle nécessite précisément une valeur de lactatémie préalable, ne comporte ni sprint mécanique individuel ni ancre aérobie maximale mesurée, et n'est pas appliqué à l'historique Nolio/Garmin. Ne pas imposer de prélèvement aux clients afin de reproduire ce modèle. Aucun changement de classement ou de parcours testing.

## Source, provenance et admission

- Medabala T., Bobbara A., Kaur V. (2026), Inde, [référence lactate](https://doi.org/10.7759/cureus.118080), PMC13773499 ; [référence mécanique](https://doi.org/10.7759/cureus.115683), PMC13633105. Hommes sub-élite, 20–30 ans, 22 sprinters et 22 coureurs de demi-fond/fond ; exercice **vélo ergométrique Wingate 30 s**, normoxie et hypoxie simulant 2 000/3 000 m. Les essais sont distincts et séparés d'au moins 72 h selon publication. Discipline de spécialité CAP ≠ protocole vélo. Ne pas transférer la calibration au sprint CAP ni à un autre sport.
- Manifestes officiels [lactate](https://pmc-oa-opendata.s3.amazonaws.com/PMC13773499.1/PMC13773499.1.json) et [puissance](https://pmc-oa-opendata.s3.amazonaws.com/PMC13633105.1/PMC13633105.1.json) : CC BY, non rétractés, fichiers XML du dépôt officiel, MD5 attendus vérifiés avant analyse. Lactate 164 319 octets MD5 `d908e693892bb37801c971cc13de7256`, SHA256 `cacb6262463046a7c65a7f41de706b7a801841f0f5c2781f195cd8e219db7cdc`; puissance 74 601 octets MD5 `45be40de004a2291faba689cd06b800f`, SHA256 `a9e486e4c306f7d174a20fd990a8d9c8f096a8b71ec5f4a4a0728c5af10435b0`. Aucun fichier brut ni clé individuelle dans Git.
- Même article lactate : 44 clés explicites uniques et identiques dans les trois panneaux TAB10–12, 22 par groupe, huit temps par personne et condition, sans exclusion/imputation. TAB8/9 SpO₂ et FC ne sont pas des ancres maximales aérobies. L'autre article présente uniquement des agrégats (8 tables), pas de puissance individuelle, pas de clés alignables. Similarité effectif/centre/période ne prouve pas une identité entre articles. Pas d'ancre PMA/VO₂peak vélo indépendante ni sprint court historique. **0/44** paires admissibles (pas 44 G-Index validés). Aucune jointure entre articles, aucune exploitation de l'ordre des lignes.
- Gel I [protocole](../research/historical-physiology/medabala_hypoxia_lactate_protocol.md) commit `4fbe534f19d59fd0df56e4cdd8fbd804e0c91192` : un extrait de tableau était visible dans la recherche avant gel, pas de calcul/choix de seuil sur valeurs. Gel II après inspection schéma/clé/empreinte uniquement `1a33ab98ab78d497e055423f7a8d2d2d8aca951e` ; [runner](../research/historical-physiology/medabala_hypoxia_lactate.py) gelé avant scores `0b1f23b9527511917c294dcbe5e827fbf93d7e2d`. Les seuils de la référence secondaire n'ont pas été ajustés au résultat.

## Audit primaire des tableaux

TAB6 moyenne et SD échantillonnal recalculés pour 48 cellules groupe × contexte × temps ; **0/96** écarts supérieurs à 0,02 mmol/L (tolérance d'arrondi préfixée), max 0,005. Max moyenne/SD respectivement normoxie 0,005000/0,004987 ; 2 000 m 0,004545/0,004862 ; 3 000 m 0,004545/0,004772. Cela vérifie la cohérence interne des panneaux avec les marginales de l'article, non leur authenticité individuelle ni leur indépendance physiologique.

## Transfert contextuel préenregistré (secondaire, pas G-Index)

Cible = max des 7 temps de récupération moins repos, mmol/L. B0 moyenne train, B1 report du delta normoxie, B2 groupe de spécialité ridge λ=1, M1 delta normoxie + groupe ridge λ=1. Standardisation train uniquement, intercept non pénalisé ; LOAO emboîté pour intervalles 90 % sur résidus absolus des autres athlètes. Groupe de spécialité rapporté ≠ mesure métabolique. Les résultats sont des transferts contextuels ; l'ordre chronologique des panneaux lactate n'est pas suffisamment établi pour appeler cela une prédiction temporelle. Aucun test de causalité.

| Contexte | Modèle | MAE | RMSE | Biais | Dans ±1 | Couverture | Largeur totale médiane |
|---|---|---:|---:|---:|---:|---:|---:|
| 2 000 m | B0 | 1,255 | 1,650 | 0,000 | 23/44 | 40/44 | 5,949 |
| 2 000 m | B1 | 0,287 | 0,290 | −0,287 | 44/44 | 40/44 | 0,740 |
| 2 000 m | B2 | 1,021 | 1,303 | 0,000 | 28/44 | 40/44 | 4,018 |
| 2 000 m | M1 | **0,038** | 0,050 | +0,0002 | 44/44 | 40/44 | 0,167 |
| 3 000 m | B0 | 1,449 | 1,796 | 0,000 | 18/44 | 40/44 | 6,367 |
| 3 000 m | B1 | 2,343 | 2,418 | −2,343 | 0/44 | 40/44 | 6,600 |
| 3 000 m | B2 | 1,080 | 1,369 | 0,000 | 24/44 | 40/44 | 5,131 |
| 3 000 m | M1 | **0,528** | 0,613 | +0,0058 | 40/44 | 40/44 | 2,025 |

Unités MAE/RMSE/biais/largeur mmol/L. Toutes les couvertures 40/44 = 90,91 %, IC binomial exact descriptif 78,33–97,47 % ; dépendance entre plis LOAO, cet IC n'est pas une garantie de couverture externe.

| Critère exploratoire gelé | 2 000 m (vs B1) | 3 000 m (vs B2) |
|---|---:|---:|
| MAE ≤ 1 | 0,038 ✓ | 0,528 ✓ |
| Gain MAE ≥ 15 % | 86,65 % ✓ | 51,07 % ✓ |
| ≥ 2/3 individus strictement mieux | 44/44 ✓ | 32/44 ✓ |
| Biais absolu ≤ 0,5 | 0,0002 ✓ | 0,0058 ✓ |
| ≥ 80 % dans ±1 | 100 % ✓ | 90,91 % ✓ |
| Couverture ≥ 80 % | 90,91 % ✓ | 90,91 % ✓ |
| Largeur médiane ≤ 4 | 0,167 ✓ | 2,025 ✓ |

**7/7 dans chaque contexte sur cible secondaire uniquement.** À 2 000 m le report simple est déjà exceptionnellement proche (MAE 0,287, RMSE 0,290), compatible avec des offsets très homogènes dans ces tableaux ; l'erreur M1 de 0,038 ne doit pas être interprétée comme précision d'un dosage ni preuve d'une capacité individuelle stable. Indépendance de provenance des mesures et répétabilité même contexte non démontrées par l'audit marginal. À 3 000 m, report non corrigé = 0/44 à ±1 ; le contexte doit être explicite. Pas d'ajustement post hoc. Ce modèle est un comparateur de transfert de **mesures de lactatémie**, jamais un modèle mécanique sans prélèvement. Le partage énergétique, la glycolyse musculaire, la VLamax, le niveau de forme, les limites d'action, les décisions coach et l'équivalence terrain/labo ne sont pas établis. Pas de centre/temps externe réservé ni coach indépendant.

## Reproduction et intégrité

Récupérer les deux XML par les chemins indiqués dans les manifestes OA Cloud (en espace privé, permissions restrictives, aucune publication des lignes) :
```sh
python research/historical-physiology/medabala_hypoxia_lactate.py /chemin/prive/medabala
```
Contrôle SHA-256 de chaque XML avant parsing, clés/groupes/unité/protocole attendus, toutes valeurs positives finies, 96 contrôles marginals avant LOAO. Sortie JSON sans lignes ni IDs. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0 ; deux exécutions identiques octet pour octet, SHA256 JSON `98f7c7711b34a7af2183170f3e82c44be7844e9b16ec2550a9888abe4e3b7588`. Compilation Python réussie ; mutation d'un octet d'un XML de test rejetée code 1 avant sortie. Convention tolérance flottante +1e−12 dans contrôle arrondis uniquement. Pas de validation logicielle globale ni de run production.

## Autres pistes filtrées pendant cette passe (pas d'analyse répétée)

Meixner 10.14814/phy2.16086, Dunst 10.5114/biolsport.2023.122481, 10.3390/sports11020029, 10.3389/fphys.2016.00642, 10.3390/jcm13164812, 10.3389/fspor.2022.1027787, 10.3389/fspor.2025.1519987, 10.3389/fspor.2026.1734883 : manifestes sans fichier primaire distinct apparié identifié. Gehlert 10.3389/fspor.2025.1546117, 10.3390/nu18203430, Mika 10.3390/sports14090414, 10.1038/s41598-026-72577-w : données sur demande, non acquises ; annexes non individuelles ou non pertinentes si présentes. Inoue 10.1371/journal.pone.0145298 : checklist/protocole ; Lara 10.1371/journal.pone.0210275 : figures et agrégats, pas de fichier apparié. Briand 10.1007/s00421-025-05831-0 / runrgetics : modèle énergétique à partir de performances, pas une référence glycolytique indépendante. Ne relancer qu'avec pièce primaire nouvelle réellement admissible.

## Prochain verrou

Trouver une cohorte ouverte adulte endurance, sprint maximal documenté et ancre indépendante du même sport antérieurs à une référence glycolytique séparée (lactate/PCr-La-O₂ bien circonscrits, pas un proxy mécanique rebaptisé), puis vérifier gain individuel sur métriques standard et décision revue indépendamment. Les atteintes de seuil ci-dessus ne réduisent aucun verrou d'admission du G-Index. VLamax documentée compatible conservée, longitudinal distinct ouvert. Autres facteurs TFCL 2.1, DQI, critères de candidature et projection commune inchangés. Aucun accès Nolio/Garmin, écriture données personnelles, contact, transfert, changement stable, IA/DET, plans, zones, hiérarchie, fusion, activation ou déploiement.
