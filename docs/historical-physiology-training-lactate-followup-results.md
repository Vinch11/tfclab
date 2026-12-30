# Étape 49 — Combien coûte le report d’un bilan sanguin vélo après un bloc de sprints ?

Chez dix hommes du groupe sprint de Hommel et coll., reporter la VLamax sanguine initiale à six semaines entraîne une erreur absolue moyenne **d’au moins 0,12 mmol/L/s**, même en tenant compte de l’arrondi des deux moyennes publiées. Pour le groupe endurance et le groupe témoin, les moyennes disponibles ne permettent pas de conclure que les erreurs individuelles sont faibles.

## Source et admission

L’étude primaire de Chemnitz (Hommel, Öhmichen, Rudolph, Hauser et Schulz, *Biology of Sport*, 2019) porte sur 30 étudiants en éducation physique, hommes actifs pratiquant le vélo en amateur. Après familiarisation, dix sujets par bras ont suivi le protocole sprint, endurance ou témoin. Les évaluations ont eu lieu avant le bloc puis aux semaines 2, 4 et 6. Les deux groupes actifs avaient trois séances prévues par semaine. Les sprints de **30 secondes à l’entraînement** et le sprint isocinétique de **15 secondes pour le bilan** remplissent des fonctions distinctes. La référence est la différence entre le pic lactate sanguin et le lactate pré-effort divisée par la durée du test diminuée du temps alactique individuel (convention de baisse de puissance de 3,5 %). [Article primaire et tableau 2](https://doi.org/10.5114/biolsport.2018.78906) · [Notice](https://pubmed.ncbi.nlm.nih.gov/30899139/)

La revue retrouvée par les requêtes gelées a servi à identifier cet essai. Les sources déjà traitées sur la saison cycliste et les simples répétitions de tests ont été écartées. La recherche par titre et DOI avec les termes « raw data », « supplementary », « dataset », « Figshare » et « Zenodo » a retrouvé l’article et le PDF. Aucune archive individuelle appariant les courbes d’entraînement réalisées et le bilan ultérieur avec des droits vérifiés n’a été identifiée dans ces pièces. **Zéro historique admissible au rejeu du modèle TFCL publié.** L’étude établit l’ordre temporel et le protocole de groupe. Elle ne fournit pas les courbes individuelles requises par le moteur ni une appréciation coach indépendante. [Revue d’orientation](https://pmc.ncbi.nlm.nih.gov/articles/PMC12881007/) · [Protocole avant recherche et calcul](https://github.com/Vinch11/tfclab/blob/304c2f85135c0332e4c2969c1b4dfe10933accb6/docs/historical-physiology-training-lactate-followup-protocol.md)

## Résultats du report exact du bilan de semaine 0

Chaque cellule donne **biais central / borne basse de MAE** en mmol/L/s. Un biais positif signifie que réutiliser l’ancienne valeur surestime la moyenne du nouveau bilan. La borne reste valable en laissant varier chaque moyenne arrondie au centième de ±0,005. Les trois suivis répètent les mêmes personnes.

| Groupe | À 2 semaines | À 4 semaines | À 6 semaines |
|---|---:|---:|---:|
| Intervalles de sprint | +0,09 / 0,08 | +0,13 / 0,12 | +0,13 / 0,12 |
| Endurance | −0,01 / 0 | +0,01 / 0 | +0,01 / 0 |
| Témoin | 0 / 0 | +0,02 / 0,01 | 0 / 0 |

Pour le groupe sprint, les trois bornes dépassent 0,02, repère exploratoire gelé. Une borne de zéro dans les autres bras laisse possible la compensation d’erreurs de signes opposés. Les moyennes ne donnent ni la MAE exacte, ni le nombre de personnes correctement classées, ni la couverture d’un intervalle individuel.

**Calcul apparié supplémentaire à deux semaines.** Le texte des résultats donne une variation moyenne de −0,08 avec un écart type de 0,05 chez les dix sujets sprint. Ces moments arrondis donnent une RMSE du report d’environ **0,0930 mmol/L/s**. La soustraction des moyennes arrondies du tableau donne +0,09 de biais, tandis que le changement directement rapporté donne +0,08 après inversion du signe. Les précisions d’affichage permettent ce décalage. Le calcul de RMSE emploie les moments du changement rapporté ensemble. Aucun écart type marginal des visites ne lui a été substitué.

## Reproduction et suite

Exécuter `python research/historical-physiology/training_lactate_followup.py` (Python ≥3.10, bibliothèque standard). Le script reproduit neuf comparaisons et vérifie sur des valeurs de contrôle la formule appariée, un biais de signe négatif et une borne non nulle. Il ne contient que les agrégats de l’étude. [Script](../research/historical-physiology/training_lactate_followup.py)

Cette étude écarte le report précis et systématique du bilan à distance dans le bras sprint. Elle ne permet pas de fixer une date de péremption générale, de recommander ces séances, ni d’attribuer l’erreur au moteur historique. La validation suivante nécessite un autre jeu autorisé avec courbes strictement antérieures et références individuelles compatibles. Le bénéfice des décisions coach reste à évaluer sur cas réservés.
