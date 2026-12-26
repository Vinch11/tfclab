# Étape 91 — courses réelles réservées : G-Index et Goal Fit CAP, NRCD

20/12/2026. **Nouvelle source primaire acquise et deux essais effectivement exécutés.** Le contraste court/long ne dispose pas d'assez d'historiques complets (91a). Le benchmark distinct de prédiction du 800 m à partir de chronos antérieurs (91b) produit des erreurs sur **106 athlètes réservés (9 équipes représentées chez F, 15 chez M, non additionnables)**, avec séparation d'équipe, d'athlète et de période. Aucun modèle admis.

[Protocole initial 91a et complément gelé 91b](historical-physiology-nrcd-goal-fit-protocol.md). Sources : Karr, Darden, Pell et coll., National Running Club Database, export public v2.1.0 [révision exacte d275327d](https://github.com/National-Running-Club-Database/national_running_club_database_public_dataset/tree/d275327dba49d9f0afd5a614515b74ae949bbcd6), [datasheet CC BY 4.0 et revue IRB](https://github.com/National-Running-Club-Database/national_running_club_database_public_dataset/blob/d275327dba49d9f0afd5a614515b74ae949bbcd6/DATASHEET.md), [prépublication](https://arxiv.org/abs/2608.14776). Six CSV réellement acquis de la révision officielle, empreintes dans le protocole vérifiées par les deux scripts. Analyse hors ligne, données pseudonymisées à finalité de recherche, pas d'usage individuel en production, aucun appariement externe. Le lien Zenodo indiqué par les mainteneurs n'a pas fourni un fichier vérifié de cette version ; ne pas le substituer. L'âge exact n'est pas disponible, donc population club universitaire US et pas une cohorte adulte attestée. 

## 91a — disponibilité des repères 400/1500 avant 800

Protocole initial commit `6ee6073a4d99aee5d26ad380714b888d1470ba6d`, avant consultation des chronos et évaluation ; [runner 91a](../research/historical-physiology/nrcd_goal_fit.py) commit `217a2ac23e6e5dc6988dbdd1a1ec37f8777f4a30`, avant exécution. 18 127 lignes des trois distances tous sports ; 13 375 survivent au filtre réunion extérieure datée ; 12 non standard/relais et 15 incompatibilités équipe/sexe exclues, 13 348 lignes admises. Zéro rejet supplémentaire sur format ou plage des temps (ne garantit pas qu'un chrono soit maximal). Seule première cible admissible par athlète, strictement après les deux repères, jamais le même meeting/jour. 

| Sexe | Train éligibles/cibles 800 | Calibration | Test |
|---|---:|---:|---:|
| F | 2/227 | 3/53 | 1/82 |
| M | 4/442 | 6/140 | 7/211 |

23 histoires complètes sur 1 155 athlètes avec cible outdoor au split attribué (1,99 %). 8/293 cas réservés présentent les deux ancrages (2,73 %). **Pas de fit** : train F=2 et M=4 sous le minimum 10. Les modèles et gates de 91a sont conservés sans changement. L'écart de vitesse 400–1500 n'est de toute façon pas une ASR mesurée. Pas de conclusion sur le potentiel glycolytique ni sur l'effet de ce contraste. Ce résultat expose le coût de disponibilité de preuves nécessaires plutôt que de forcer une estimation.

## 91b — prévision même distance, question distincte

Protocole complémentaire `d945876e4f42b9886b351e42e434042d94334428` après 91a mais avant lecture des résultats 91b, [runner indépendant](../research/historical-physiology/nrcd_same_distance.py) `a0294689b9fc7fcae9ca02090599cef8e064572d`. Même séparation par équipes et calendriers préenregistrée, cohorte distincte du contraste 91a (nouvelle question, non modification de seuils et non deuxième source). Train jusqu'à juillet 2023 ; calibration août 2023–juillet 2024 ; test août 2024–juillet 2026. Les repères employés pour chaque cible sont strictement antérieurs dans les 365 jours, fin de meeting < début de meeting de référence ; meilleur temps si repère en doublon, cible plus lente si plusieurs résultats (aucune cible multiple retenue dans les deux essais). Aucune cible sélectionnée d'après le score. Hash d'équipe figé ; seuls athlètes avec une association d'équipe stable, affiliations distinctes. Les équipes ne sont pas des centres physiologiques ni les événements indépendants de tout contexte. 

| Sexe | Train (équipes) | Calibration (équipes) | Test (équipes) | Couverture d'entrée test parmi tous les 800 |
|---|---:|---:|---:|---:|
| F | 25 (14) | 28 (5) | 22 (9) | 22/82 = 26,8 % |
| M | 46 (12) | 63 (11) | 84 (15) | 84/211 = 39,8 % |

71 apprentissage, 91 calibration, 106 test ; 106/293 réservés avec historique 800 (36,2 %). Les 187 autres ne peuvent pas recevoir une prévision de cette méthode. Cela ne justifie pas automatiquement un nouveau test : d'abord rechercher une référence existante ou un autre modèle spécifiquement validé. Ce dénominateur est la population du corpus sélectionné et des dates/équipes retenues, pas tous les athlètes TFCL. 

### Erreurs sur test, chronos en secondes
Largeur totale intervalle split conformal (calibration séparée); aucune garantie conditionnelle du 90 % sous décalage temporel, regroupement par équipe et changement de population. 

| Sexe / modèle | MAE | RMSE | Biais | Max abs. | ±10 s | Couverture | Largeur |
|---|---:|---:|---:|---:|---:|---:|---:|
| F moyenne train | 12,097 | 14,256 | 0,862 | 34,846 | 10/22 | 21/22 | 64,37 |
| F B report récent | 6,362 | 8,058 | 2,390 | 21,300 | 17/22 | 21/22 | 40,66 |
| F A report meilleur | 6,042 | 7,750 | 1,551 | 21,300 | 18/22 | 21/22 | 40,66 |
| F M affine récent | 6,327 | 7,900 | 3,201 | 19,632 | 17/22 | 22/22 | 41,99 |
| M moyenne train | 9,961 | 16,168 | −6,047 | 80,238 | 61/84 | 79/84 | 57,24 |
| M B report récent | 5,410 | 10,052 | −0,107 | 68,980 | 75/84 | 81/84 | 27,36 |
| M A report meilleur | 5,373 | 10,067 | −0,647 | 68,980 | 75/84 | 80/84 | 27,36 |
| M M affine récent | 5,428 | 10,093 | −1,416 | 70,743 | 76/84 | 78/84 | 22,22 |

F M vs B gain +0,03566 s (+0,56 %), amélioration 10/22 et aggravation 12/22, médiane gain individuel −0,117 s. M M vs B gain −0,01795 s (−0,33 %), amélioration 42/84 aggravation 42/84, médiane −0,003 s. Le meilleur antérieur descriptif n'est pas sélectionné après test comme modèle. En particulier, les grands écarts individuels demeurent : pas de correction ou exclusion après lecture des erreurs.

**Critères gelés M vs B :** F 7/11 échouent (échantillon train et test, MAE, gain absolu et relatif, ±10s et largeur). M 5/11 échouent (train, MAE, gain absolu/relatif et largeur). Aucune réussite conjointe. Couverture F 22/22 (100 %, IC95 % exact descriptif 84,56–100), M 78/84 (92,9 %, IC95 % exact descriptif 85,10–97,33 %), mais largeur F 41,99 et M 22,22 >20. Pour la tolérance ±10 s, F 17/22 (IC95 % exact descriptif 54,63–92,18 %), M 76/84 (82,09–95,80 %). Ces IC individuels ne tiennent pas compte des clusters d'équipe. L'apport incrémental par rapport au dernier chrono est absent. Les intervalles ne sont pas validés hors population. 

### Ajout du 1500 m sur mêmes cibles 91b (secondaire)

F train/cal/test 12/23/7 (équipes 8/5/3) ; M 22/35/33 (5/9/10). Sur le test F 4/7 et M 20/33 les deux ancrages proviennent d'un même meeting, efforts distincts mais contexte commun. Aucun déplacement de cible pour créer une paire plus favorable.

| Sexe / modèle | MAE | RMSE | Biais | Max abs. | ±10 s | Couverture | Largeur |
|---|---:|---:|---:|---:|---:|---:|---:|
| F moyenne train | 7,948 | 8,671 | 1,108 | 14,369 | 6/7 | 7/7 | 68,90 |
| F report récent 800 | 4,623 | 6,476 | −1,466 | 13,770 | 6/7 | 7/7 | 40,66 |
| F affine récent 800 | 4,297 | 6,101 | −1,259 | 13,970 | 6/7 | 7/7 | 48,10 |
| F affine + v1500 | 4,267 | 6,064 | −1,101 | 11,908 | 6/7 | 7/7 | 39,73 |
| M moyenne train | 10,233 | 14,476 | −8,108 | 39,088 | 22/33 | 31/33 | 66,24 |
| M report récent 800 | 5,837 | 7,001 | 0,769 | 16,980 | 28/33 | 32/33 | 28,78 |
| M affine récent 800 | 6,391 | 8,387 | −3,483 | 25,888 | 27/33 | 32/33 | 33,94 |
| M affine + v1500 | 6,535 | 8,647 | −3,546 | 25,880 | 27/33 | 32/33 | 33,88 |

F gain +0,02987 s (+0,70 %); 4/7 améliorations. M gain −0,14381 s (−2,25 %); 14/33 améliorations. F 7/11 critères échouent et M 6/11. Ne pas faire d'analyse confirmatoire de sous-groupe ni sélectionner a posteriori le meilleur modèle. Le gain pré-spécifié n'est pas démontré. 

## Reproduction et portée

```sh
python -m py_compile research/historical-physiology/nrcd_goal_fit.py research/historical-physiology/nrcd_same_distance.py
python research/historical-physiology/nrcd_goal_fit.py /chemin/prive/nrcd > /chemin/prive/a.json
python research/historical-physiology/nrcd_same_distance.py /chemin/prive/nrcd > /chemin/prive/b.json
# répéter les deux et comparer octet à octet
```
Deux exécutions identiques de chaque runner, SHA256 91a `9ae4ede607098f200c60a65b2c1d70b33ed2acbefe7696b4b58f1b36e6a3493d`, SHA256 91b `1095fdc2d1da8f9802f7a9629f8a12950079c6115e2310339ef3b3198c92c53f`. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0. Le runner restitue les IC binomiaux exacts descriptifs des fractions, aucun identifiant ni valeur individuelle. Les résultats bruts ne sont pas écrits dans Git. 

**Pour le coach :** conserver les chronos datés et conditions, ne pas estimer le chrono cible à partir de ces modèles, ni produire une catégorie de dominante à partir d'une vitesse sur une distance. La persistance réduit l'erreur par rapport à la moyenne, mais ne domine pas tous les cas et ne satisfait pas tous les critères ; les écarts extrêmes et l'absence de référence indépendante de l'effort maximal sont déterminants. Étape 91b est un test de prévision de course hors échantillon, pas une mesure de physiologie, de potentiel à distance, ni de pertinence du diagnostic/plan. Le corpus contient un nombre limité de coureurs polyvalents effectivement appariables ; ne pas présenter cette restriction comme manque physiologique ou absence de données dans l'historique réel. Ni âge adulte confirmé, ni répétabilité standardisée, ni objectif/ambition déclarés, ni jugement humain indépendant. VLamax longitudinale demeure un chantier ouvert, et aucun ancrage essentiel CP/CS/PMA/VMA ou autre cible n'est promu. Prochaine action directe : chercher cohorte sprint/VMA mesurées + compétition distincte/répétée ; préserver les résultats NRCD, aucun re-fit ni changement de split pour obtenir un succès. Aucun impact sur Stable, Brief prescriptif, Compass, IA/DET, zones, plans, Nolio ou déploiement.
