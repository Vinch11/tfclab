# Triska — qualité d'ajustement CP/W′ et répétabilité (20/12/2026)
[Protocole avant analyse](historical-physiology-triska-fit-repeat-protocol.md) · [Runner](../research/historical-physiology/triska_fit_repeat.py). 
Source Triska et al. PLOS ONE 2017, DOI [10.1371/journal.pone.0189776](https://doi.org/10.1371/journal.pone.0189776), S1 CC BY [fichier officiel](https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0189776.s001&type=supplementary), 12 991 octets, SHA256 734745bf2602201dc2c2e2894ac2ccdab1d5bc1550acec2fc048ca5e706059de. Dix hommes triathlètes entraînés, laboratoire, trois sessions 12/7/3 min séparées de 60 min, modèle puissance vs inverse du temps. 10/10 complets; unité W et J cohérente (médianes agrégées 304 W et 14651 J), désaccord SE% recalculée maximal 3,55e−15 point. Pas de raw TT pour recalculer la régression, pas de test à deux efforts, pas de référence indépendante physiologique.
## Primaire entre Tests I et II (après familiarisation)
Comparaison sans ajustement : valeur I reportée contre valeur II. Seuils exploratoires de différence >5% CP, >15% W′ relativement à I. Un fit propre est la SE relative de régression ≤2% CP / ≤10% W′ (repères discutés dans article); ces SE ne sont pas des intervalles de changement.
| Mesure | CP | W′ |
|---|---:|---:|
| Biais II − I | +1,8 W | +134,6 J |
| MAE | 7,4 W | 842,4 J |
| MAE relative | 2,43% | 6,83% |
| RMSE | 11,01 W | 1217,69 J |
| Limites descriptives | −20,64 à +24,24 W | −2365,77 à +2634,97 J |
| Dépassement tous | 3/10 | 2/10 |
| Dépassement si SE I dans limite | **1/6** | **2/6** |
| Dépassement si SE I hors limite | 2/4 | 0/4 |
| Dépassement si SE I ET II dans limite | 1/6 | 2/6 |
| Borne supérieure unilat. exacte 95% parmi fits I propres | 58,18% | 72,87% |

Conjonction : 5/10 dépassent au moins une des marges ; 3/6 quand **les deux paramètres** du fit I sont dans les limites (IC exact 11,81–88,19%; borne supérieure unilatérale 84,68%) ; 2/4 hors limite. Quand les deux paramètres sont dans les limites sur les deux tests : 3/6 également. 3/3 critères de tri échouent sur chacun et conjonction. Pas de test causal, pas de seuil opérationnel ou de probabilité personnelle.
## Secondaire F→I, familiarisation
| | CP | W′ | conjoint |
|---|---:|---:|---:|
| MAE | 14,1 W | 3942,8 J | — |
| Dépassement tous | 4/10 | 6/10 | 6/10 |
| Dépassement si fit F dans limite | 1/4 | 4/4 | 3/3 |
| Dépassement si fit F hors limite | 3/6 | 2/6 | 3/7 |
| Dépassement si deux fits dans limite | 0/2 | 3/3 | 2/2 |
Mêmes participants que primaire, ne pas agréger; comparaison descriptive de deux périodes avec apprentissage et variabilité.
## Décision pour le prototype
Le faible écart moyen ne garantit pas la fiabilité d'une valeur individuelle. Un ajustement très propre peut masquer variabilité de l'effort ou du protocole; ce résultat ne démontre pas la cause du changement. Impossible d'affirmer ici la vraie variation physiologique. Le repère SE% reste un indicateur d'ajustement seulement. Le nouveau `criticalPowerFitScreen.mjs` est descriptif et strictement limité au test vélo labo 12/7/3 min avec 60 min de récupération, puissance vs inverse du temps, SE native de paramètre. Vérification unités et attestations de protocole, source, identité, capteur, maximalité et fit; aucune vérification effective du signal, aucune inférence de DQI, répétabilité, validité ou recommandation de retest; pas d'intervalles, pas de prescription. 26/26 scénarios synthétiques dont SE zéro, seuils, données incohérentes, mauvais sport, protocole, unité, fuite de clé privée, injection. Ne rien généraliser à D′/CS, autres tests, Garmin/Nolio, efforts non maximaux ou comptes TFCL. Aucune admission, pas de plan ou stable modifié. 
Reproduction : `python research/historical-physiology/triska_fit_repeat.py /chemin/source.xlsx` (Python 3.12, numpy, scipy, openpyxl) ; 2 sorties identiques octet pour octet, compilation OK, mauvais hash rejeté. `node --test research/historical-physiology/criticalPowerFitScreen.test.mjs`. Aucun fichier brut ni donnée individuelle versionné. Next : nouveaux jeux appariés avec répétition terrain ou comparateur indépendant, CP/CS selon protocole exact, évaluer aptitude à détecter une vraie variation / jugement du coach. 
