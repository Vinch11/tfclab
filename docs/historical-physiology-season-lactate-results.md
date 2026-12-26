# Étape 35 — Un sprint/lactate ancien reste-t-il représentatif après six mois de préparation ?

**Décision pour le coach.** Dans cette équipe, reprendre à six mois la valeur sanguine initiale surestime la moyenne finale d’au moins **0,070 mmol/L/s**, même en tenant compte de l’arrondi. Conserver un bilan historique avec sa date et sa méthode est justifié. En faire une valeur actuelle à ±0,02 pour chaque athlète est incompatible avec les observations publiées. Le résultat ne décrit pas l’erreur du modèle de 100 % Lab. [Protocole avant extraction](historical-physiology-season-lactate-protocol.md)

## Quelles observations sont réellement appariées ?

Manunzio, Mester, Kaiser et Wahl (2016) ont suivi en Allemagne quatre coureurs de la Race Across America **et un remplaçant**. La revue secondaire évoquait quatre personnes. La méthode et les cinq trajectoires de la figure 3C de l’article primaire montrent cinq personnes aux trois visites. Aucune valeur individuelle n’a été lue sur les courbes. Les tests ont été réalisés au début de la préparation, à trois mois et à six mois, la dernière visite deux semaines avant la course. Les jours calendaires individuels ne sont pas fournis dans les pièces examinées. [Article primaire CC BY, méthodes et figure 3C](https://doi.org/10.3389/fphys.2016.00642) · [Revue ayant orienté la recherche](https://doi.org/10.1007/s00421-025-06022-7)

Le sprint cycliste maximal durait 15 s, assis sur ergomètre isocinétique à 120 tr/min. Le lactate capillaire a été prélevé avant le sprint puis chaque minute jusqu’à 10 min. Le temps alactique a été fixé au temps de la puissance de crête. Ce taux est spécifique au protocole ; les études Harnish et Porter emploient une autre convention temporelle.

Toutes les séances d’endurance cycliste ont été enregistrées par capteur SRM à 1 Hz selon les auteurs. Le temps d’entraînement enregistré est de 366 ± 41 h sur six mois. La publication présente des synthèses de répartition de l’intensité, des tests de terrain de 2, 5 et 10 min et les visites de laboratoire. Cette étude réunit ainsi **dans son protocole** historique réel et sprint/lactate ultérieur chez les mêmes personnes. La recherche dans l’article, le dépôt institutionnel et DataCite n’a cependant pas identifié de fichiers de séances licenciés permettant d’extraire les quatre durées TFCL et de les relier aux prélèvements individuels. Deux requêtes DataCite restreintes aux jeux de données (titre et DOI lié) ont renvoyé zéro notice ; la recherche n’est pas exhaustive. Les données de course postérieures et la VO₂ du test final ne doivent pas être réinjectées dans une prédiction antérieure. La licence de l’article ne suffit pas pour accéder à des fichiers non publiés. [Notice universitaire](https://fis.dshs-koeln.de/de/publications/training-intensity-distribution-and-changes-in-performance-and-ph/) · [Étape 21, entrées requises du chemin publié](historical-physiology-stable-input-match-results.md)

## Erreur de la persistance dans cette équipe

Relevé des **étiquettes numériques** du panneau 3C, en valeur absolue, sans normalisation par le poids. Première visite : 0,54 ± 0,16. Dernière visite : 0,46 ± 0,11 mmol/L/s. Chaque moment peut varier de ±0,005 par arrondi. Le comparateur est la première valeur de **la même personne** reportée à la troisième visite. Toutes les corrélations entre les visites sont permises dans le calcul.

| Indicateur | Valeur compatible avec les agrégats |
|---|---:|
| Biais, valeur initiale moins valeur finale | +0,070 à +0,090 mmol/L/s |
| MAE | au moins 0,070 mmol/L/s |
| RMSE | 0,0786 à 0,2662 mmol/L/s |
| Nombre exact de personnes dans ±0,02 | indéterminé ; au moins une personne hors bande |

Les bornes utilisent l’identité reliant RMSE, biais et variance des différences, avec conversion des variances échantillonnales par 4/5. Elles décrivent ces cinq personnes, sans hypothèse gaussienne ni intervalle de confiance intercentre. La baisse relative publiée est cohérente en direction, mais son écart-type en pourcentages ne s'emploie pas comme écart-type absolu. La faible taille de l’équipe, l’absence de contrôle et les changements de préparation limitent la généralisation et l'inférence causale. Il n’y a ni couverture individuelle exacte, ni erreur d’une prédiction TFCL sur historique libre, ni nouveau rang de limiteur validé. Les relations calculées dans l’article sur l’ensemble des visites ne sont pas des validations sur athlètes réservés.

**Reproduction.** `python -B research/historical-physiology/season_lactate_bounds.py` vérifie les bornes sur 24 appariements fictifs, avec et sans arrondi, une variance compatible avec zéro erreur et un effectif irrecevable. Le PDF de l’éditeur consulté porte le SHA256 749457f68b0880fdc623af7ccdbce2e2e0d592ab6b07e04253aff22e8c5c1591. Seuls les moments agrégés sont inscrits dans la branche. [Calcul isolé](../research/historical-physiology/season_lactate_bounds.py)
