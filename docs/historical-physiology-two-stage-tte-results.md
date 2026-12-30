# TTE CAP/vélo en laboratoire — deux nouvelles cohortes, apport incrémental FC et lactate (20/12/2026)

**Ni le bilan seul, ni son enrichissement par les observations à minute 25 ne passe les critères.** Le signal lactate n'améliore pas la prédiction du TTE reporté une fois connus le bilan et la FC. Deux sources individuelles CC BY acquises, aucune donnée individuelle en Git. Pas d'admission, pas de test supplémentaire automatiquement indiqué, pas de recommandation de séance.

[Protocole avant évaluation](historical-physiology-two-stage-tte-protocol.md) `e3386e09884aaf2fbe27f76d92f92c1b4b07a11f` ; runner `research/historical-physiology/two_stage_tte.py` gel `9214119a00d8109d234c6fbff91c71c8ab277cdb`. Le premier lancement s'est arrêté sur le libellé DOCX contenant un retour à la ligne et un espace; aucune sortie numérique. Normalisation whitespace uniquement, commit `2a096e7a47be46374ee7bf2145d86791780b8335` avant nouveau calcul. Aucun réglage des modèles, critères, variables ou sujets après observation.

## Provenance et chronologie

Freis et al. (2017), [article](https://doi.org/10.1371/journal.pone.0182158), [supplement S1](https://doi.org/10.1371/journal.pone.0182158.s004) ; 18 adultes CAP entraînés, GXT et charge constante, 17/18 complets (un champ requis manquant, zéro hors bornes). Egger et al. (2014), [article](https://doi.org/10.1371/journal.pone.0114729), [supplement S1](https://doi.org/10.1371/journal.pone.0114729.s002) ; 21/21 adultes cyclistes entraînés complets. Même laboratoire / auteurs en partie, pas de séparation centre attestée ni preuve d'indépendance des populations. Deux estimandes séparées, aucun pool ni transfert.

Placebo uniquement ; aucune intervention étudiée ni recommandation de supplément. Protocole 30 min à 95% IAT estimée par Stegmann puis 110% IAT à épuisement. Bilan GXT préalable à la détermination de la charge, ordre / dates individuelles non intégralement vérifiables. Utilisation descriptive du **champ TTE publié**, pas de soustraction des 30 min : incohérence rédactionnelle Freis sur la durée à 110% et moyenne proche de 39 min. Moyenne observée des champs chez les complets : CAP 39,412 min, vélo 45,000 min ; zéro valeur ≤30 min dans les deux. Aucun temps de phase II déduit, ni certificat de TTE à CP/CS/FTP/MLSS. FC et lactate aux minutes 5 et 25 sont avant l'augmentation planifiée de charge ; cette prévision dans l'épisode ne constitue pas un diagnostic fondé sur séances historiques antérieures. Les observations FC/lactate ne sont pas un test de durabilité physiologique, même si la charge est constante.

## Résultats sur athlètes réservés

N moyenne des autres athlètes, B IAT / terminal GXT (vitesse ou puissance) + VO2peak relatif, H B + FC25/FC5−1, L H + lactate25−lactate5. Bilan B provient du même GXT, pas deux indications indépendantes d'un limiteur. Aucun ratio normatif ou comparaison CP/PMA/CS/VMA. OLS et intervalles 90% empiriques en LOAO imbriqué, mêmes sujets par discipline. Erreurs en minutes, prédiction moins référence. Toutes bornes, largeur et couverture rapportées, non garanties sur un autre centre.

| CAP, 17 | MAE | RMSE | Biais | LOA | ±5 min | Couverture | Largeur médiane |
|---|---:|---:|---:|---|---:|---:|---:|
| N | 4,276 | 5,860 | 0,000 | −11,84;+11,84 | 12/17 | 16/17 | 31,00 |
| B | 5,258 | 6,348 | +0,402 | −12,40;+13,20 | 11/17 | 16/17 | 26,33 |
| H | 5,062 | 6,365 | +0,306 | −12,54;+13,15 | 10/17 | 15/17 | 25,70 |
| L | 5,391 | 6,597 | +0,593 | −12,68;+13,87 | 9/17 | 16/17 | 26,69 |

| Vélo, 21 | MAE | RMSE | Biais | LOA | ±5 min | Couverture | Largeur médiane |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| N | 8,050 | 9,679 | 0,000 | −19,44;+19,44 | 6/21 | 20/21 | 31,58 |
| B | 10,423 | 14,042 | +1,406 | −26,65;+29,47 | 3/21 | 20/21 | 33,97 |
| H | 10,246 | 14,473 | +1,611 | −27,28;+30,50 | 5/21 | 19/21 | 38,79 |
| L | 10,740 | 15,059 | +1,877 | −28,13;+31,89 | 5/21 | 19/21 | 38,59 |

| Contraste (gain MAE, positif = mieux) | CAP, min (IC bootstrap) | Vélo, min (IC bootstrap) |
|---|---|---|
| B vs N | −0,982 (−2,766;+0,623), −22,98%, 6/8 critères échouent | −2,373 (−6,076;−0,056), −29,48%, 6/8 |
| H vs B | +0,196 (−0,538;+0,930), +3,73%, 7/8 | +0,177 (−0,673;+1,006), +1,70%, 6/8 |
| L vs H, primaire | −0,330 (−1,172;+0,416), −6,51%, **7/9** | −0,495 (−1,098;−0,040), −4,83%, **7/9** |

Primaire L : tolérance Wilson 95% CAP 30,96–73,83%, vélo 10,63–45,09% ; couverture CAP 73,02–98,95%, vélo 71,09–97,35%. Les intervalles couvrent largement, mais sont trop larges pour différencier une durée de tenue utilisable. Bootstrap apparié descriptif sans réentraînement et petits effectifs ; pas de conclusion universelle ni de causalité. Baseline N reste elle-même insuffisante. Le signal incrémental lactate est négatif sur ces cohortes, sans conclure que les dosages sont inutiles aux autres cibles ou dans un autre protocole. 

## Reproduction et intégrité

Fichiers officiels PLOS (URL `https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.<article>.s00<n>&type=supplementary`), SHA256 du protocole. Environnement Python 3.12.16, NumPy 2.3.5, python-docx 1.2.0, pdftotext 25.03.0. 
```sh
python research/historical-physiology/two_stage_tte.py /prive/freis.docx /prive/egger.pdf
```
Deux exécutions depuis le blob corrigé versionné, sorties identiques via cmp ; SHA256 JSON agrégé `905dbb7450660473cc3f4ef62b89b27f0da5981c4bd1edc8e50a862f8e5ee491`, script `44ea8ad5814ad9bb9596acef1520186bfbfd7a8efa98d3ccf2194383a1f7972e`. Fichiers à mauvaise empreinte refusés avant parsing : 2/2, code 1, zéro stdout. Vérification additionnelle sans changement de parseur : extraction des colonnes précoces PDF par positions vs indices des premiers tokens, 21/21 FC et 21/21 lactate concordantes. Aucun ID, signal brut, prédiction réservée ou donnée personnelle dans Git. Contrôle calculatoire ≠ répétabilité biologique. Aucun test même condition répété (BICA omis).

## Décision de recherche et blocages

Pour la projection à la minute 25 de ce protocole, **ne pas ajouter systématiquement le test lactate et ne pas autoriser une prédiction de tenue à partir du bilan + FC**. Ce sont décisions de recherche sur ce modèle, non jugement coach indépendant, pas d'inférence de nécessité dans les autres situations. Le coach peut inspecter une valeur observée, provenance/protocole et statut du TTE ; garde-fous existants maintenus, pas de changement du lecteur expérimental faute de résultat d'admission. Critères d'éligibilité, TTE/durabilité séparés, absence d'admission de zone ou plan, hiérarchie intacte. Aucune validité démontrée pour CP/CS, PMA/VMA, VO2peak, ASR/APR, G-Index, Goal Fit course, VLamax longitudinale, seuils, économie ou DQI. 
Nouvelle tentative du Plessis 2022 [Dryad CC0](https://doi.org/10.5061/dryad.76hdr7sxv) : catalogue API et licence acquis, fichiers 1490455/1490458/1490487 non accessibles (401 API, 403 page publique, dépôt universitaire ECU 403). Pas d'analyse ni réutilisation des agrégats étape 61. W′ de reconstitution [10.1007/s00421-025-05912-0](https://doi.org/10.1007/s00421-025-05912-0) et Andersen sprints hypoxiques [10.1371/journal.pone.0242439](https://doi.org/10.1371/journal.pone.0242439) données sur demande seulement; aucun contact. Poursuivre les sources ouvertes de paires sprint/aérobie indépendante/résultat ultérieur et les bilans lactate historiquement appariés ; TTE/durabilité restent à tester avec répétabilité et performances distinctes, revue aveugle de décisions. Aucun effet Stable, Brief prescriptif, Compass, IA/DET, zones, plans ni Nolio.
