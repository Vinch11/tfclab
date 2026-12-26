# Étape 63 — répétabilité des seuils lactate vélo : résolution temporelle

**Actualisation étape 84 (20/12).** Le fichier Figshare v1 a finalement été acquis sous CC BY 4.0 confirmée. [Nouveaux résultats sur paires réelles](historical-physiology-lactate-threshold-paired-results.md) : 26 paires W4 temporelles et 37 paires W4→TT1, sans groupe d'intervention codé. Il ne s'agit pas de reproduire la répétabilité placebo des huit méthodes. Les résultats d'agrégats ci-dessous demeurent historiques.

**Résultat nouveau, agrégats uniquement.** Protocole gelé avant lecture détaillée des tableaux: [préenregistrement](historical-physiology-lactate-threshold-repeat-protocol.md), commit de3b191d60c674a1e7b9b08f6c5c75967967e071. Voie B, non A : le dépôt individuel [Figshare 7240571](https://doi.org/10.6084/m9.figshare.7240571) annoncé par les auteurs a répondu HTTP 403 (navigateur). Aucun fichier individuel acquis, licence du fichier non confirmée directement, aucune analyse de paires, aucun accès contourné.

## Source et périmètre
Heuberger et al., 2018, PLOS ONE, [article CC BY](https://doi.org/10.1371/journal.pone.0206846), [texte et tables 2–4](https://pmc.ncbi.nlm.nih.gov/articles/PMC6235347/). 48 hommes cyclistes entraînés, 24 placebo, 109 GXT placebo analysables sur cinq visites espacées d'environ deux semaines; 211 GXT au total avec groupe traité rHuEPO. Paliers 5 min, +25 W. La répétabilité publiée porte sur les placebo et peut englober des changements réels de condition en huit semaines; 109 tests ne sont pas 109 sportifs indépendants. Les noms LT1–LT5 sont **les algorithmes numérotés de cette étude**, pas l'identification automatique de LT1/LT2 physiologiques TFCL. Pas de référence MLSS mesurée ici.

## Calcul conditionnel gelé
Table 2 : CV intra-sujet pondéré publié. Si CV représente une dispersion propre à chaque athlète et si deux erreurs relatives sont stationnaires, indépendantes, de même variance et approximativement normales, multiplier par 1,96×√2 donne le demi-repère de différence relative de 95 %. Translation en W à la **moyenne publiée** de chaque définition uniquement, pas erreur en W observée ni quantile individuel ni intervalle calibré. Les moyennes et CV proviennent du même ensemble placebo; une moyenne de groupe ne remplace jamais l'échelle individuelle.

| Définition source | Moyenne W | CV % | Demi-repère % | Illustration W |
|---|---:|---:|---:|---:|
| LT1 | 282.1 | 5.7 | 15.80 | 44.57 |
| LT2 | 292.2 | 5.0 | 13.86 | 40.50 |
| LT3 | 287.7 | 3.6 | 9.98 | 28.71 |
| LT4 | 274.1 | 5.6 | 15.52 | 42.55 |
| LT5 | 228.4 | 8.1 | 22.45 | 51.28 |
| LT-4mmol | 302.7 | 3.8 | 10.53 | 31.88 |
| Dmax | 280.0 | 3.4 | 9.42 | 26.39 |
| Dmax-mod | 301.5 | 4.3 | 11.92 | 35.94 |

**8/8** illustrations dépassent le repère exploratoire de 10 W; étendue 26,39–51,28 W. Cela ne teste pas le critère MAE V1→V2 de la voie A. Ni LOA mesurées, ni couverture, ni échec/succès individuel. Même entre définitions, les moyennes publiées vont de 228,4 à 302,7 W; écart descriptif 74,3 W, non un biais individuel. Le tableau 4 donne notamment Dmax-mod vs TT1 r=0,94, mais écart moyen TT1 moins seuil −27,3 W (SD 11,8; n=42, groupes combinés). Bonne corrélation ne signifie pas interchangeabilité du seuil et de la puissance tenue. TT, seuil et MLSS restent séparés.

## Conséquence pour le coach et registre
Un écart de 10 W entre deux seuils historiques n'est pas interprétable automatiquement comme adaptation individuelle ou changement de limiteur à partir de ces données. Examiner méthode, protocole, date, répétition, incertitude et intervention; ne pas convertir ce repère conditionnel en seuil de changement obligatoire ou prescrire un test par défaut. Aucun changement de classement, zones, charge ou plan; aucun export Brief IA. Le lecteur hors ligne reste descriptif. L'étude ne calibre aucune version TFCL, ni VLamax, ni décision coach. La couverture des intervalles et les erreurs temporelles individuelles restent ouvertes. Prochaine action: obtenir le fichier officiel sous licence vérifiée, confirmer les visites et groupes, puis appliquer la voie A (ou complément preregistré si courbes seules). Ne pas remplacer un fichier inaccessible par des fixtures.

## Reproduction
`node research/historical-physiology/lactateThresholdRepeat.mjs`: exit 0, six assertions (cas nul, valeur analytique, deux rejets, huit définitions, décompte). Entrées = seuls agrégats publiés. Pas de données personnelles, dépendances ou appel réseau. Ce test contrôle l'arithmétique, non validité physiologique. Aucun test de production ni déploiement.
