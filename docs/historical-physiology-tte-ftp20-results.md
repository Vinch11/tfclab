# TTE cycliste à FTP20 : erreur de la convention de 60 minutes

**Décision de recherche du 18 décembre 2026.** La durée de 60 min échoue comme valeur individuelle universelle à ±10 min dans deux études utilisant un test de maintien à FTP20. Cette observation justifie de bloquer toute prescription fondée sur ce raccourci. Elle ne quantifie pas l’erreur du moteur historique TFCLab, qui n’a pas produit les prédictions étudiées ici.

## Résultats agrégés

| Publication et référence | Protocole de maintien | Constat pour une prédiction fixe de 60 min |
|---|---|---|
| Borszcz et al., 2018. 23 cyclistes masculins entraînés. TTE moyen 50,9 min, écart-type 15,7 min. | Quatrième visite, après les contre-la-montre, séances espacées d’au moins 48 h. Suivi d’un meneur à 95 % de la puissance moyenne sur 20 min, cadence libre. Arrêt après plus de 10 s de décrochage. | Biais +9,1 min, RMSE 17,85 min. Compte tenu de l’arrondi au dixième, RMSE entre 17,78 et 17,92 min. Au moins une erreur dépasse 10 min. |
| Sitko, Cirer-Sastre et López-Laval, 2022. 87 cyclistes sur route, quatre niveaux. TTE médian global 44 min, quartiles 35 et 53 min (tableau 2). | Deuxième visite après 72 h, même échauffement de 50 min, puis maintien en mode ERG à 95 % de la puissance moyenne sur 20 min. Arrêt à l’incapacité de maintenir 70 tr/min. | Erreur signée médiane +16 min. Au moins 44 personnes sur 87 sont en dehors de ±10 min. Même en tenant compte de l’arrondi de la médiane, l’observation centrale reste sous 50 min. |

Pour Borszcz, les seuls moments publiés encadrent la MAE entre environ 9,1 et 17,85 min. La valeur précise, les fractions exactes à ±5 ou ±10 min et la forme de la distribution des erreurs demeurent inconnues. Pour Sitko, les sous-groupes appartiennent à la même étude. Le groupe de niveau professionnel compte 18 personnes et sa médiane atteint 51 min. En déduire une durée individuelle à partir du niveau introduirait un nouveau modèle sans évaluation. Les deux cohortes, échauffements et règles d’arrêt sont présentés séparément. Aucune courbe n’a été numérisée.

## Traçabilité

Le [protocole gelé](historical-physiology-tte-ftp20-protocol.md) précède la recherche ciblée et l’évaluation (847e5f6a6be8afe05809ec4713dfd6cc2613406f). L’estimande est le temps de maintien continu à une puissance opérationnelle fixée par une épreuve antérieure. Le test de maintien est distinct du contre-la-montre de 20 min et de l’éventuel contre-la-montre imposé de 60 min. Il n’établit pas le TTE à CP, LT2 ou MLSS. Les dates de publication et l’ordre des visites sont documentés. Les dates individuelles et l’historique d’entraînement qui précède le test ne sont pas disponibles ici.

Sources primaires : Borszcz, Tramontin, Bossi, Carminatti et Costa (2018), méthode, résultats et résumé consultés dans le manuscrit universitaire ; Sitko, Cirer-Sastre et López-Laval (2022), méthodes et tableau 2. Usage limité aux faits et aux statistiques publiées, avec calculs propres. Aucun contenu de figure, tableau reproduit ou fichier participant importé. Le second article est diffusé sous CC BY-NC-ND 4.0. [Borszcz, notice et manuscrit](https://kar.kent.ac.uk/69657/) · [Sitko, texte institutionnel](https://zaguan.unizar.es/record/118968/) · [Notice PubMed](https://pubmed.ncbi.nlm.nih.gov/35835698/)

Recherche ciblée dans les publications indexées, les dépôts universitaires et DataCite. Trois requêtes DataCite limitées à dataset, avec la conjonction des expressions « functional threshold power » et « time to exhaustion », puis avec chacun des deux DOI d’articles, ont renvoyé zéro notice. Aucun fichier individuel admissible identifié par cette recherche non exhaustive. Les travaux sur la [comparaison CP/FTP](https://doi.org/10.3389/fphys.2020.613151) et le [TTE au point de compensation respiratoire](https://pubmed.ncbi.nlm.nih.gov/32878259/) ne répondent pas à la définition de référence gelée.

## Reproduction et suite

Depuis `research/historical-physiology`, lancer `python tte_ftp20.py` puis `python -m unittest -v test_tte_ftp20`. Trois tests réussis portent sur le calcul à partir des moments, la borne logique issue d’une médiane arrondie et les entrées invalides. Ces tests vérifient l’arithmétique. Les résultats empiriques proviennent des deux publications. La couverture d’un intervalle individuel du moteur, sa répétabilité et l’accord sur les décisions de plan restent à mesurer.

La prochaine évaluation individuelle nécessite des prédictions TFCLab gelées avant un test de maintien comparable, des participants réservés, des dates et des conditions d’arrêt traçables. Un résultat manquant impose un test à examiner par le coach pour toute décision dépendante. Aucune séance proposée n’est affectée. La cohérence effective de cette abstention entre Compass, Brief IA, IA et DET reste à vérifier séparément.
