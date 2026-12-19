# Étape 57 — Le plan prévu n'est pas la séance exécutée, même en cyclisme professionnel

19/12/2026. **Recherche, aucune prescription.** [Protocole](historical-physiology-cycling-coach-execution-protocol.md) gelé avant lecture du texte intégral `574e1e78f67e5392a8b6fa1e30b6f4e211e90fe1`, complément avant calcul et extraction complète des tableaux `c42e37e359a1376dddb6edce77245b7f42130e64`, empreinte finale `64965783cc05faede8f64a60880c593ccfeee67a134084a30d700bd5533cb5c7`. Le résumé était déjà connu et des extraits de tableaux étaient visibles au complément. Analyse secondaire, non essai aveugle.

## Référence réellement examinée

Voet JG et al., *Differences in execution and perception of training sessions as experienced by (semi-)professional cyclists and their coach*, [DOI 10.1080/17461391.2021.1979102](https://doi.org/10.1080/17461391.2021.1979102), online 08/10/2021, EJSS 22(10) 1586–1594 (2022). Le [résumé JSC CC BY 4.0](https://www.jsc-journal.com/index.php/JSC/article/view/668), [version article consultable pour recherche](https://research.vu.nl/files/213297697/Differences_in_execution_and_perception_of_training_sessions_as_experienced_by_semi_professional_cyclists_and_their_coach.pdf) et [chapitre 6 de thèse](https://research.vu.nl/files/402503313/full%20version%20thesis%20-%20jens%20voet%20-%20online%20versie%20-%2067d941c0b8c71.pdf) décrivent **une seule cohorte**, pas trois. Pas de redistribution du PDF ni des lignes par sujet. Consultation des statistiques publiées pour recherche, aucune acquisition de données brutes.

Onze cyclistes (9 H, 2 F), équipe unique, coach unique, mai–novembre en saison. Plan créé deux semaines avant et adaptable ensuite. Durée, puissance et intervalles planifiés ; iRPE estimée par le coach (Borg 6–20) cachée aux cyclistes. RPE déclarée après séance, délai demandé 30 min mais non contrôlé. isRPE = durée prévue × iRPE ; sRPE = durée réelle × RPE. Ces produits ne sont ni des watts, ni un temps au seuil, ni des mesures directes métaboliques.

## 1. Exécution du plan

747 séances avec les deux scores, après critères de sélection d'exécution incluant exclusion des écarts dus aux maladies, accidents et blessures ; nombre total de séances initialement prévues non connu. Pour la perception, sont écartées les séances de durée différente de plus de 30 min OU d'intervalles différents. 22/747 exclues (2,95 %), 725/747 retenues selon le texte (97,05 %). Ce filtre tolérant n'est pas une validation des watts atteints ; ne pas assimiler cette proportion à l'adhésion de toutes les séances prévues. Aucun IC binomial sur séances répétées par sujet.

La moyenne durée réalisée publiée est de 167 min contre 164 min prévues ; TEE durée moyen annoncé 42 min (erreur typique de régression, distincte de l'erreur d'identité). Pour reconstruire l'écart réel prévu→réalisé, les 11 groupes du tableau 1 totalisent exactement 747 séances. Pour chaque groupe, somme signée = n × moyenne de différence, somme quadratique = n × moyenne² + (n−1) × SD². Addition puis division par 747, racine pour RMSE. Aucun postulat de séances indépendantes ; bornes d'arrondi uniquement.

| Cible (réalisé − prévu) | Biais nominal | MAE minimale d'après le biais arrondi | RMSE d'identité nominale | Enveloppe RMSE (arrondis) |
|---|---:|---:|---:|---:|
| Durée, min | +3,435 | 3,385 | 45,500 | 45,444–45,557 |
| sRPE, unités RPE × min | +5,863 | 5,363 | 694,198 | 693,629–694,767 |

Moyennes proches, mais erreur de substitution importante. RMSE n'est pas une MAE, un IC, ni une erreur individuelle TFCL. La règle « je remplace la séance réalisée par sa prescription » est réfutée ici ; la fréquence de l'erreur au-delà d'une tolérance physiologique n'est pas connue. Pas de seuil universel.

## 2. Perception, sous-ensemble décrit comme conforme

Le texte donne 725 séances et moments globaux, plus corrélations. Avec les deux SD et r, l'identité RMSE² = biais² + (n−1)/n (SD_A² + SD_B² − 2r SD_A SD_B) permet de calculer l'erreur d'identité sans utiliser l'équation de régression. L'enveloppe conservatrice propage chaque dernière décimale, inclut r ± 0,005, borne chaque facteur non négatif dans (SD_A−SD_B)² + 2(1−r)SD_A SD_B. Conditionnel à l'interprétation du texte comme moments sur les mêmes 725 paires.

| Cible | Moyennes ± SD réalisé / prévu | r | TEE publié | RMSE sans covariance (enveloppe) | RMSE avec r nominal (enveloppe) |
|---|---|---:|---:|---:|---:|
| RPE (6–20) | 11,3 ± 2,6 / 11,5 ± 2,1 | 0,73 | 1,78 | 0,412–4,806 | 1,798 (1,714–1,892) |
| sRPE | 2012 ± 1352 / 1988 ± 1211 | 0,87 | 664 | 141,78–2562,35 | 667,48 (654,63–680,12) |

Les biais restent non nuls avec les arrondis : RPE −0,3 à −0,1 ; sRPE +23 à +25. Les conclusions d'exactitude ne découlent pas de r ni d'un test de moyenne. La concordance subjective est imparfaite même dans le sous-ensemble sélectionné. Ne pas utiliser le TEE ou l'erreur de ce groupe comme intervalle personnel TFCL.

**Anomalie de traçabilité :** la somme des effectifs imprimés du tableau 2 (p. 1592 / chapitre 6 tableau 6.2) reste 747 pour les deux cibles, alors que le texte annonce 725. Le programme refuse donc une reconstruction appariée à partir des 11 lignes pour la perception (2/2 refus). Ne pas corriger le tableau en répartissant arbitrairement les 22 exclusions. Les RMSE fondées sur les moments du texte sont conditionnelles ; l'intersection indépendante prévue des deux enveloppes ne peut pas être vérifiée. Le tableau 1, dont les effectifs concordent, reste exploitable pour les deux calculs agrégés d'exécution.

## 3. Reproduction, décision et suite

```sh
cd research/historical-physiology
python -B coach_execution_moments.py
python -B -m unittest -v test_coach_execution_moments
# Refaire l'agrégation des tables à partir de la publication, local uniquement :
python -B coach_execution_moments.py --local-summary-json /chemin/prive/tableaux.json
```

Format JSON : clés duration, execution_sRPE (table 1), perception_RPE, perception_sRPE (table 2) ; chaque valeur liste de triples [n, moyenne différence, SD différence] sous forme de chaînes décimales pour les moments. Pour les deux tableaux perception le contrôle de somme précède tout calcul ; reporter n sans tenter d'attribuer les 22 exclusions. Pas d'export des triples ligne par ligne ni donnée personnelle dans Git. Résultats agrégés uniquement ; code sans réseau. 5/5 tests unitaires locaux : dénominateur, refus de compte incohérent, identité poolée sur fixtures, covariance et entrées invalides. Ces tests vérifient les calculs, pas la fiabilité du moteur.

Référence potentielle d'intention ex ante indépendante de TFCL identifiée (iRPE) et observation ex post (RPE), mais aucune ligne datée, historique antérieur, appréciation indépendante de la pertinence de la décision et licence des lignes brutes vérifiés dans les pièces examinées. Résumé JSC indique absence de données à télécharger ; pas de fichier individuel repéré dans le texte de l'article. **0 paire admissible pour le rejeu TFCL** ; cela ne signifie pas que les données n'existent pas. Les perceptions/exécutions ne sont pas un jugement d'efficacité ni une étiquette de limiteur, et aucun avantage d'une stratégie de coaching n'est démontré. Ne pas substituer intention au réel dans le dossier du coach, ne pas déduire TTE/durabilité ou VLamax d'une prescription. Les démos locales conservent leurs verrous et leur parcours (pas de nouvelle entrée admissible). Prochaine étape : source de décisions horodatées et appréciations indépendantes sur mêmes objectifs, et en parallèle paires historiques sprint/lactate. Aucun changement Compass, Brief stable, IA/DET, Nolio, zones, séances ou plans.
