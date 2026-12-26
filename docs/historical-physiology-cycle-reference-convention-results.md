# Étape 58 — Incertitude de la référence VLamax selon la convention alactique et recouvrement des cohortes

19/12/2026. **Recherche, non admission d'un modèle.** [Protocole](historical-physiology-cycle-reference-convention-protocol.md) gelé avant lecture des tableaux complets `b74e280600b0b764cca39e2e008342e6ac1021fd`, complément avant calcul (tableaux déjà vus) `c17cc6d82a88d3d2270ea849861c9163d91fe2be`, SHA256 `3934b2364cc25d21bc358b176a03888c2ebd5cc26023077b2798857db4f32605`. Analyse secondaire non aveugle.

## Source, chronologie et périmètre

Meixner B et al., *Reliability of power output, maximal rate of capillary blood lactate accumulation, and phosphagen contribution time following 15-s sprint cycling in amateur cyclists*, [DOI 10.14814/phy2.16086](https://doi.org/10.14814/phy2.16086), publié 23/05/2024, [texte CC BY 4.0, tableaux 2–3](https://pmc.ncbi.nlm.nih.gov/articles/PMC11116165/). 50 cyclistes expérimentés amateurs (30 H/20 F, âge 31,2 ± 7,8 ans), sprints assis 15 s, Cyclus2 isocinétique 130 rpm, trois visites espacées d'au moins 48 h dans deux semaines ; T1 familiarisation. Lactate capillaire à l'oreille avant et après effort, méthodes indiquent mesures jusqu'à 9 min, résumé/abréviations pic sur 8 min : ne pas masquer cette différence de description. Trois conventions alactiques à partir du même signal sanguin (3,5 s fixe, temps jusqu'au pic de puissance, temps jusqu'à baisse de 3,5 % du pic). La masse musculaire active et le flux glycolytique intracellulaire ne sont pas directement mesurés. Données individuelles non ouvertes (raisons éthiques/confidentialité, demande nécessaire). Aucune demande ni téléchargement de données individuelles.

## 1. Erreur de report T2→T3, calcul à partir des limites d'accord

Pour n=50 paires, LOA = biais ±1,96 SDdiff selon méthode de Bland–Altman. RMSE empirique d'identité = racine de (biais² + 49/50 SDdiff²). Propager les arrondis des bornes LOA, du biais et des moyennes marginales ; intersecter les trois intervalles de biais compatibles, calculer une enveloppe conservatrice. Ne pas traiter les ICC comme des corrélations Pearson.

| Convention | LOA publiées (mmol/L/s) | RMSE conditionnelle, arrondis inclus | Borne basse du nombre d'erreurs > 0,02 |
|---|---:|---:|---:|
| 3,5 s fixe | −0,13 à +0,12 | 0,06061–0,06585 | 1/50 |
| Temps au pic | −0,15 à +0,13 | 0,06837–0,07476 | 1/50 |
| Temps à baisse de 3,5 % | −0,23 à +0,17 | 0,10161–0,10930 | 1/50 |

**3/3 conventions réfutent une précision quadratique de 0,02** (résolution logicielle préexistante, pas tolérance de coaching). Pour la borne de décompte, si U = |biais| + (n−1)/sqrt(n) SDdiff (borne haute individuelle) et S = n RMSE basse², alors au moins ceil((S−n×0,02²)/(U²−0,02²)) dépassements quand numérateur positif. Cette borne très lâche implique au moins une erreur, pas que les 49 autres soient exactes. Pas de distribution ni couverture individuelle déduite. Les enveloppes LOA-RMSE du fixe sont inférieures à celles des deux individualisés, **conditionnellement à la cohérence des LOA**. Cette comparaison ne prouve pas une mesure plus valide du flux glycolytique, ni une équivalence de conventions.

Pour la puissance mécanique, l'erreur de report Pmean est 32,81–32,87 W et Ppeak 46,64–46,69 W (RMSE calculée de même), malgré ICC 0,986. Ne pas confondre reproductibilité de watts et de lactate.

## 2. Contrôle de cohérence des statistiques publiées

Avec exactement deux visites complètes, le SEM racine du résidu d'une ANOVA à mesures répétées retirant la moyenne de visite devrait correspondre à SDdiff/sqrt(2). Ce contrôle est conditionnel à cette définition, pas une accusation d'erreur de saisie. Valeurs déduites des LOA versus intervalles arrondis du SEM imprimé :

| Cible | SEM issu des LOA | SEM imprimé | Compatibilité aux arrondis |
|---|---:|---:|---|
| 3,5 s | 0,04329–0,04690 | 0,02 | non |
| Temps au pic | 0,04870–0,05231 | 0,06 | non |
| Baisse 3,5 % | 0,07035–0,07396 | 0,15 | non |
| ΔLa mmol/L | 0,50147–0,50508 | 0,22 | non |
| Ppeak W | 33,15–33,19 | 23 | non |
| Pmean W | 23,05–23,09 | 30 | non |

6/6 contrôles LOA–SEM non recouvrants, tandis que 5/6 SEM–CV sont compatibles avec la moyenne générale (Pmean ne l'est pas, CV table 3 : 3,6 %, texte : 3,9 %). Les calculs primaires ne sont donc pas confirmés par SEM/CV. **Ne pas utiliser les CV 3,1 %, 12,1 %, 26,4 % comme une précision individuelle transférable.** On ne peut résoudre la divergence sans données/statistiques explicites. Le contrôle arithmétique fixe = ΔLa/11,5 est compatible, 4/4 (biais, SDdiff et deux LOA), sans établir validité physiologique. Ces éléments renforcent la nécessité d'un protocole précis et d'une vérification des erreurs sources, pas d'un seuil de décision.

## 3. Dépendance des publications : résultat de recherche documentaire

Le papier [Meixner et al. 2026, 10.1007/s00421-026-06270-1](https://doi.org/10.1007/s00421-026-06270-1) utilisé aux étapes 30–31 mentionne **explicitement** dans ses remerciements le travail de répétabilité 2024a parmi les études des données de son projet plus large. Il rapporte le même effectif 50 / 30 H / 20 F, critères de recrutement et numéro éthique EV2024/1–1004. Pas de rapprochement d'identités ; classer comme même famille de projet, recouvrement individuel exact inconnu ; **ne pas compter 100 participants indépendants ni effectuer un split interpublication comme validation intercentre**. Le papier nomme aussi 10.1007/s00421-024-05529-9 (énergie mécanique lactate), 10.1155/tsm2/2008291 (zone 2), 10.1152/ajpregu.00266.2025 (protocoles/intensité). Ces références sont liées au projet ; pas de décompte d'individus supplémentaire sans preuve. Le transfert Harnish → Erlangen des étapes 30–31 reste une comparaison distincte de ce nouveau contrôle de répétabilité, pas un deuxième centre Erlangen.

## 4. Reproduction et suite

```sh
cd research/historical-physiology
python -B cycle_reference_convention.py
python -B -m unittest -v test_cycle_reference_convention
```

4/4 tests exécutés (identité RMSE et borne de dépassement sur fixtures, limites arithmétiques, cohérence fixe/ΔLa, refus d'incohérences). Premier test de refus à la frontière arrondie échouait car le scénario était en fait compatible ; fixture rendue strictement incompatible, calculs inchangés. Aucun individu, aucun téléchargement. Contrôle logiciel seulement.

Les deux bilans de référence ont une chronologie vérifiée mais aucune entrée historique libre antérieure appariée aux puissances requises par la version TFCL publiée. 0 paire historique admise, aucune décision coach comparable, aucune couverture testée. Le rapprochement de publications réduit le risque de double comptage, les résultats donnent des bornes conditionnelles et non une calibration. Chercher une référence réellement distincte, p. ex. examiner admissibilité de l'étude crossover Meixner 2025c sur entraînés (10.1016/j.cdnut.2025c.104561) sans supposer sa licence ni indépendance, et des historiques libres antérieurs appariés ; décisions coach indépendantes toujours prioritaires. Aucun changement de projection descriptive, plan, classement, zones, production, Brief stable, IA/DET ou Nolio.
