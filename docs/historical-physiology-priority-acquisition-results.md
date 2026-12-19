# Étape 51 — Transport vélo Porter → Harnish : blocage d'acquisition résolu, test exécuté

Le 19 décembre 2026, le CSV de développement gelé à l’étape 3 a été récupéré par le chemin officiel du portail universitaire Northampton. Son empreinte est identique à celle du fichier utilisé lors du premier pilote. Le stress test inter-protocoles préenregistré à l’étape 8b a donc été exécuté sans modifier ses critères, ses colonnes ou ses cohortes.

## Reproduction et intégrité des pièces

- Développement : Porter & Langley (2025), 13 hommes, bras sprint vélo de 15 s, licence CC BY. [Notice du dépôt](https://pure.northampton.ac.uk/en/datasets/dataset-for-the-use-of-smo2-kinetics-to-validate-the-optimal-test/) · [DOI du jeu](https://doi.org/10.24339/4bd8b419-8a64-4975-b394-6dc17b990255) · [Lien officiel de téléchargement effectivement fonctionnel](https://pure.northampton.ac.uk/ws/portalfiles/portal/80245023/NIRS_Data_Analysis_2.0_ParticipantData.csv). Le chemin /files/ renvoyait 403 ; le chemin /ws/portalfiles/portal/ a fourni les 4 266 octets. SHA-256 `39c8030fa1c218bd8f7f4242df7f9f5c8016625ed13efb743bf739f10574c603`.
- Test : Harnish et coll. (2023), annexe A1, 30 sujets, sprint de 15 s à deux visites. [Article CC BY 4.0](https://doi.org/10.3390/physiologia3040040) · [XML officiel](https://mdpi-res.com/d_attachment/physiologia/physiologia-03-00040/article_deploy/physiologia-03-00040.xml). SHA-256 `c3f281618ab0da75f068965a1f92b52638b4413c301f6f4e3e597c577bc2ae27`.
- [Protocole initial 8b](historical-physiology-vlamax-transport-protocol.md) · [Comparabilité des références](historical-physiology-vlamax-method-match-results.md) · [Recherche de sources gelée](historical-physiology-priority-acquisition-protocol.md).

Code original de la branche, aucune modification du calcul. Depuis `research/historical-physiology` avec NumPy, SciPy et les deux sources hors Git :

```sh
python -B -m unittest -v test_vlamax_transport
python -B vlamax_transport.py /chemin/article.xml --porter-csv /chemin/NIRS_Data_Analysis_2.0_ParticipantData.csv
```

Trois tests logiciels passent. L'exécution du script sur les sources à empreintes vérifiées fournit 13 cas complets d’ajustement, 30 paires de test, aucune exclusion. Les seuls prédicteurs du test sont les watts/kg moyens publiés à la visite 1. La cible est la référence sanguine publiée à la visite 2. La droite de développement simultané, ajustée uniquement chez Porter, vaut 0,1780645851 + 0,0435431520 × W/kg. Les coefficients sont fixés ; aucun recalage chez Harnish.

## Résultats agrégés

| Prédiction du taux sanguin à V2 | MAE | RMSE | Biais | Bornes d’accord descriptives |
|---|---:|---:|---:|---:|
| Moyenne de développement Porter | 0,19147 | 0,23178 | +0,01192 | −0,44952 à +0,47336 |
| Droite Porter, puissance V1 | 0,19597 | 0,25088 | −0,07631 | −0,55274 à +0,40011 |
| Report exact du bilan lactate V1 Harnish | 0,16153 | 0,19000 | +0,03807 | −0,33303 à +0,40916 |

Unités : mmol/L/s. La MAE de la droite dépasse de 0,00450 celle de la moyenne et sa RMSE de 0,01910. **Le critère gelé de réduction stricte de MAE n'est pas atteint.** L'intervalle OLS nominal à 90 % couvre 28/30 références (93,3 %, IC binomial exact bilatéral à 95 % de 77,9 à 99,2 %). Sa largeur médiane est 0,77822 mmol/L/s. Le seuil descriptif de couverture est franchi, mais la largeur est grande et aucune tolérance décisionnelle n’a été validée. Les 17/30 puissances V1 hors plage d’apprentissage signalent une extrapolation importante. Aucune exclusion après résultat.

Les colonnes W/kg publiées comportent les incohérences d'unités déjà relevées à l’étape 3. Le protocole de prélèvement, le dispositif et la population diffèrent des méthodes Harnish ; en développement, puissance et lactate proviennent du même sprint. Le test porte sur le sprint antérieur, jamais sur une courbe d'entraînement libre. Cette exécution ferme le blocage de téléchargement et fournit un résultat négatif de transfert de cette droite, distinct du précédent scénario conditionnel fondé sur les moments publiés. Le modèle TFCL complet, sa couverture pour une estimation sur historique et les décisions coach ne sont pas validés.

## Autres sources examinées dans la recherche concentrée

- Quittmann 2023, 44 coureurs/triathlètes, 5000 m et bilan métabolique : test progressif le lundi, sprint le mercredi, VO2max après le sprint et 5000 m le vendredi. Les mesures aérobies postérieures au sprint ne peuvent pas servir à prédire ce bilan antérieur. Article sous CC BY-NC-ND, aucune licence de données individuelles adaptée au projet identifiée dans les pièces examinées. Pas d'extraction individuelle. [Article et méthodes](https://pmc.ncbi.nlm.nih.gov/articles/PMC10072929/).
- Voet et coll., 11 cyclistes (semi-)professionnels, 747 séances avec intention et ressenti après séance. Comparateur de méthode pertinent, mais aucune archive individuelle autorisée avec historique et appréciation indépendante datée identifiée. [Article et chronologie](https://pubmed.ncbi.nlm.nih.gov/34503394/).
- Recherche de données d'entraînement longitudinales avec sprint/lactate ultérieur : aucun nouveau jeu remplissant l'ensemble des conditions du protocole dans les résultats examinés. La prochaine cible est une cohorte avec référence sanguine indépendante et historique réellement antérieur, ainsi qu'une archive de décisions dont la pertinence a été jugée par des évaluateurs indépendants.

Priorité pratique : ne plus réessayer l'acquisition Porter ni répéter ce même transfert. Progression par lots de sources et analyses complémentaires sur pièces admissibles. Aucun changement de production.
