# Étape 42 — Après 90 minutes de course, que mesure réellement l’historique ?

**La vitesse au seuil lactique de ces marathoniens a baissé en moyenne de 0,7 km/h après la charge. Leur TTE au seuil reste inconnu.** Les 90 minutes avaient été fixées avant l’effort, avec des interruptions pour prélèvement. Le test incrémental allait jusqu’à l’arrêt, mais sa vitesse augmentait à chaque palier. Ces deux éléments empêchent de déduire une durée continue maximale à intensité constante. [Protocole gelé 9fce78e1](historical-physiology-running-durability-pair-protocol.md) · [Hunter et Muniz-Pumares, 2025, méthodes et tableau 3](https://doi.org/10.1002/ejsc.70073)

## Sport, population et chronologie

Marathon de Londres 2024, course à pied seule. Sur 23 partants dans l’étude, 18 ont terminé les deux visites et le marathon (11 hommes, 7 femmes, 76 ± 24 km courus par semaine). Trois personnes ont quitté l’étude après la visite 1, une autre n’a pu terminer la charge à cause d’une blessure et une autre a manqué le marathon pour blessure. La visite à frais précédait celle après charge de 1 à 14 jours. La seconde comportait 90 min à la vitesse du seuil déterminée à la première visite, cinq minutes de marche, puis le même test incrémental sur tapis à 1 %. Le seuil est celui de la méthode lactate log–log de l’étude. Il ne faut pas lui attribuer une équivalence individuelle avec le MLSS ou la CS.

Pour **15/18** le bilan précédait la course ; pour **3/18**, il a eu lieu après. Inclure ces trois personnes dans un score prétendument pronostique introduirait de l’information future. Le résultat sportif, vitesse moyenne sur marathon, est distinct des mesures de laboratoire. Le découplage FC/vitesse enregistré pendant ce marathon n’était pas disponible avant la décision. Les prélèvements nécessitaient de se placer à cheval sur le tapis : conserver la réalisation du protocole de 90 min, sans certifier même une borne de 90 min *ininterrompues*. [Méthodes et recrutement](https://pmc.ncbi.nlm.nih.gov/articles/PMC12547624/)

## Erreur quand on reporte après charge une valeur obtenue à frais

Comparateur fixé avant extraction : prédire la valeur après charge par la valeur à frais du même coureur. Les bornes utilisent les moments imprimés, leur arrondi et toutes les corrélations pré/post possibles. Elles décrivent ces 18 personnes. Elles ne forment pas un intervalle de prédiction pour le prochain athlète.

| Attribut | À frais → après charge | Écart moyen à frais moins après, arrondi inclus | RMSE compatible |
|---|---|---:|---:|
| Vitesse au seuil lactique, km/h | 12,8 → 12,1 | +0,60 à +0,80 | 0,608 à 4,255 |
| VO₂peak, mL/kg/min | 56,7 → 53,4 | +3,20 à +3,40 | 3,293 à 13,647 |
| VO₂ au seuil, mL/kg/min | 43,4 → 40,7 | +2,65 à +2,75 à partir de la différence appariée publiée | 3,436 à 3,575 à partir de la dispersion appariée |

Le rapport des moyennes de vitesse donne une baisse de 5,47 %. Ce calcul ne donne ni la moyenne des baisses individuelles ni une norme. Pour le VO₂ au seuil, les auteurs fournissent aussi directement la différence appariée de 2,7 ± 2,3 mL/kg/min et rapportent trois augmentations individuelles. La RMSE peut alors être resserrée avec l’identité RMSE² = moyenne des différences² + (17/18) × variance échantillonnale des différences. L’économie de course a sa propre comparaison, à 15 et 90 minutes du même effort. La réplication de deux fois le même protocole sous fatigue, nécessaire pour estimer la reproductibilité, manque. Le lactate résiduel avant le test final, l’ordre fixe des visites et la nutrition limitent le transfert.

## Comparaison des décisions prévues

| Modèle sur les mêmes coureurs et le même résultat de course | Ce que ces pièces permettent |
|---|---|
| Ancrages à frais | Des associations publiées sur 18 coureurs. Aucun jeu de lignes admissible identifié pour estimer l’erreur prospective des 15. |
| Ancrages + TTE | Aucun TTE observé à référence constante pour ces 18 dossiers. |
| Ancrages + durabilité | 18 paires de mesures pré/post dans l’étude. La corrélation brute de 0,680 entre changement relatif de vitesse au seuil et vitesse marathon combine les deux chronologies. Le changement réemploie le seuil à frais déjà présent comme ancrage. Son gain indépendant hors échantillon reste inconnu. |
| Ancrages + TTE + durabilité | 0/18 dossier réunissant les deux axes et un résultat ultérieur vérifiable. Aucun effet de plan ni accord avec un jugement coach indépendant évalué. |

La publication donne deux chiffres différents pour la corrélation de la vitesse à frais avec la performance (0,937 dans le tableau 2, 0,973 dans le texte). Aucun des deux ne sert à reconstruire un modèle ajusté. L’annexe S1 porte sur les associations chez les 17 personnes avec FC en course. Deux requêtes DataCite limitées aux jeux de données (titre exact et DOI lié) n’ont retourné aucune notice. Cette recherche ciblée ne démontre pas l’absence de données ailleurs. [Annexe et tableaux](https://pmc.ncbi.nlm.nih.gov/articles/PMC12547624/)

**Reproduction.** Depuis `research/historical-physiology`, lancer `python -B running_durability_bounds.py paper.xml`. Le script vérifie la révision du XML, extrait les 11 lignes du tableau 3 et calcule les bornes pour les deux expressions de VO₂peak et pour la différence appariée de VO₂ au seuil. Le contrôle par permutations du calcul partagé, le nombre des 14 sorties et les refus sur fichier modifié ou précision hétérogène ont été testés. [Script](../research/historical-physiology/running_durability_bounds.py) · [XML officiel à télécharger](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi?db=pmc&id=12547624)

**Suite.** Conserver les deux axes dans la projection descriptive. Rechercher une série comportant, avant la compétition, un maintien continu à référence indépendante jusqu’à incapacité, un attribut mesuré séparément avant/après charge et un résultat sportif ultérieur. Réserver les mêmes athlètes aux quatre comparaisons, dédupliquer les efforts utilisés comme ancrages et évaluer séparément l’accord de décision. Les résultats présents ne justifient aucune pondération ni extrapolation à la CAP après vélo.
