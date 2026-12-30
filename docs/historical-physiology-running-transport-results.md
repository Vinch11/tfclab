# Étape 50 — Référence externe pour le modèle de sprint en course à pied

**Le comparateur constant donne une RMSE d’environ 0,163 mmol/L/s chez les 18 triathlètes de l’étude cible.** On peut calculer cette erreur à partir des statistiques du deuxième sprint CAP. Pour savoir si le chrono du premier sprint fait mieux, il manque les paires individuelles réutilisables. Le critère de transport du modèle reste non évalué.

## Modèles figés avant comparaison

Le [protocole](https://github.com/Vinch11/tfclab/blob/a2d24f910186e77a705a080cb70b1faf5d6222ed/docs/historical-physiology-running-transport-protocol.md) reprend les 16 coureurs de Quittmann V1. La vitesse est 100 divisé par le temps aux cellules en secondes à la visite T2. La cible est le taux d’accumulation sanguine calculé après le sprint T3 à 48 h. Aucun réajustement sur les triathlètes. Les deux conventions restent séparées. [Données de développement, CC BY 4.0](https://doi.org/10.17632/ftrbvh82f6.1)

| Convention | Constante seule | Ordonnée à l’origine du modèle de vitesse | Coefficient par m/s |
|---|---:|---:|---:|
| Interpolation | 0,748750 | −0,740292 | 0,204022 |
| Temps à la baisse de puissance de 3,5 % | 0,759671 | −0,913175 | 0,229206 |

## Cohorte cible et calcul vérifiable

Quittmann et coll. (2021) ont étudié 18 triathlètes en compétition, dont trois femmes. Chaque sujet a effectué deux sprints CAP de 100 m sur piste intérieure, à une semaine d’intervalle, ainsi que deux tests vélo de 15 s. Pour la course, l’étude rapporte un ICC de 0,868. Cette statistique porte sur la répétabilité de la référence. Elle ne donne pas l’erreur d’un modèle appliqué à l’athlète. [Article primaire](https://pubmed.ncbi.nlm.nih.gov/33137832/)

Deux synthèses concordent sur la référence CAP à baisse de puissance de 3,5 %. Le tableau ventilé par visite donne 0,73 ± 0,16 au premier sprint puis 0,71 ± 0,16 mmol/L/s au second. Avec la constante du développement **0,759671**, le biais est **+0,04967** et la RMSE est **0,16323** en traitant les moments arrondis publiés comme valeurs centrales. Le calcul utilise RMSE² = (constante − moyenne)² + (17/18) × ET². Il ne nécessite aucune hypothèse de corrélation entre visites. Il ne donne ni la MAE, ni une probabilité de bonne décision, ni la couverture individuelle. Les statistiques de la convention d’interpolation n’ont pas été identifiées pour cette visite. [Synthèse détaillant la convention](https://mediatum.ub.tum.de/doc/1782168/1782168.pdf) · [Tableau 4, résultats distincts par jour et par sport](https://doi.org/10.1007/s42978-026-00371-1)

## Limites du transport

Les recherches par titre et DOI dans les notices de Cologne et de KIT et dans les index de dépôts de données n’ont pas retrouvé de fichier individuel réutilisable liant le chrono CAP de la première visite au lactate CAP de la seconde. La page intégrale de l’éditeur n’était pas accessible par l’outil. Le classeur Mendeley des 16 coureurs est celui du développement. Le chronométrage exact et l’état de fraîcheur de chaque visite externe restent à confirmer. Les études partagent des chercheurs ; ni un centre indépendant ni l’absence de recouvrement des participants ne sont établis. La durée entre visites diffère. L’erreur calculée ci-dessus ne concerne que la constante et demeure conditionnelle à la comparabilité des références. **Zéro paire externe admise pour tester la pente, les intervalles ou le gain du modèle.** [Notice KIT](https://publikationen.bibliothek.kit.edu/1000165927) · [Notice de Cologne](https://fis.dshs-koeln.de/en/publications/maximal-lactate-accumulation-rate-in-all-out-exercise-differs-bet/)

## Reproduction et suite

Exécuter `python research/historical-physiology/running_transport.py /chemin/Supplement_R1.xlsx` avec NumPy, SciPy et openpyxl. Le lecteur vérifie l’empreinte publiée à l’étape 46. Les moindres carrés NumPy et la régression SciPy donnent les mêmes coefficients à 10⁻¹² près. L’identité de RMSE du comparateur a été vérifiée sur les deux cibles individuelles de développement. [Script](../research/historical-physiology/running_transport.py)

La prochaine validation reste une évaluation des coefficients figés sur des paires admissibles, avec erreur individuelle et couverture. Même un succès sur sprint protocolé laisserait à vérifier séparément l’historique libre, le modèle TFCL publié et la pertinence des décisions de coaching.
