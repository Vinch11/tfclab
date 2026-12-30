# Étape 62 — MLSS calculé et MLSS protocolé : quantification de l'accord et limites d'attribution

19/12/2026. [Protocole](historical-physiology-mlss-external-agreement-protocol.md) gelé avant lecture détaillée, commit `9b13f8da1383432654f3d3ecbe00d3beb58b2cd6`. Source externe à TFCL : Poffé, Van Dael et Van Schuylenbergh (07/05/2024), [DOI 10.3389/fspor.2024.1376876](https://doi.org/10.3389/fspor.2024.1376876), [PMC11107085](https://pmc.ncbi.nlm.nih.gov/articles/PMC11107085/), article CC BY 4.0, tableau 4 et sections 2.3–2.6, 3 et 4.1. Réanalyse de moments publiés, version 62, aucun enregistrement individuel importé. Le supplément Datasheet1.pdf est mentionné, mais aucun lien de fichier et droit propre vérifiés dans les pages accessibles ; aucune lecture des paires brutes. Ni contact auteur ni accès restreint. Voie agrégats.

## Référence réellement comparée
31 cyclistes (17 loisirs, 10 amateurs, 4 professionnels), 2 femmes exclues pour tests incomplets ; 29 analysés (19 H, 10 F). Données rétrospectives issues de deux thèses, Weber et Kleinschmidt ; pas deux validations indépendantes et pas de nouveau test. KU Leuven ; un coauteur est consultant INSCYD : étude externe à TFCL mais indépendance vis-à-vis du logiciel non garantie.

- INSCYD **version 2.0** reçoit VLamax sanguine issue d'un sprint isocinétique 15 s, assis à 130 rpm, lactate pré et toutes les minutes après sur 10 min, correction temporelle à la baisse durable de puissance de 3,5 %. Le test VO2 utilise des gaz lors d'une rampe ; sexe, masse et composition corporelle sont aussi entrés ; composition des femmes estimée (pas de mesure individuelle).
- La référence de sortie est la puissance retenue dans des essais constants de 20 min (Weber) ou 30 min (Kleinschmidt), incréments/décréments 10 W, hausse lactate <0,2 mmol/L sur les 10 dernières minutes selon la définition indiquée. C'est une référence protocolée MLSS, pas CP, LT2 expert, FTP20, TTE ni la convention alternative de hausse ≤1 mmol/L entre 10 et 30 min. Les auteurs décrivent une résolution moyenne ±5 W du protocole ; cela n'est pas un intervalle individuel garanti.
- Aucun historique libre antérieur complet apparié au sprint de référence publié dans les pièces examinées : 0/29 vérifiable, non preuve qu'aucun ne possède d'historique. VLamax est une **entrée** du modèle ; l'accord MLSS ne valide pas cette entrée en sens inverse. Aucune exécution TFCL ni calibration VLamax historique réalisée.

## Calcul principal (biais article = calculé moins référence)
Biais/IC t apparié 95% rapportés : total +4,6 W [0,8;8,3], hommes +6,6 [1,3;11,8], femmes +0,8 [−3,7;5,3]. Sous l'hypothèse explicite IC t sur moyenne appariée, SD écarts = demi-largeur × sqrt(n)/t_0.975(n−1). Contrôle séparé à partir des SD marginales et r Pearson du même groupe. SD et r arrondis au dernier chiffre affiché ; demi-largeur d'IC ±0,05 W, biais ±0,05 W, extrema absolus arrondis au watt. Pas de nouvelle calibration.

| Groupe | RMSE par IC t | RMSE par moments/r | Enveloppes conservatrices avec arrondis (IC ; moments) | LOA descriptives par IC t |
|---|---:|---:|---|---|
| 29 | 10,72 W | 10,62 W | 10,59–10,86 ; 10,33–10,89 W | −14,72 à +23,92 W |
| 19 hommes | 12,49 W | 12,56 W | 12,38–12,60 ; 12,43–12,69 W | −14,75 à +27,95 W |
| 10 femmes | 6,02 W | 7,12 W | 5,95–6,09 ; 7,00–7,24 W | −11,53 à +13,13 W |

La différence des moyennes marginales total est 4,9 W (259,7−254,8) et non 4,6 W : divergence non explicable par les seuls arrondis au dixième. Pour la méthode moments, c'est le biais apparié déclaré qui est conservé conditionnellement, pas la différence contradictoire du tableau. Pour les femmes, SD dérivée de l'IC arrondie 6,221–6,360 W et des moments/r 7,332–7,574 W ne se recoupent pas ; ne pas moyenner. Le calcul principal est conditionnel aux IC et aux n rapportés ; sans paires exactes, impossible de résoudre les incohérences. Même en conservant la plus faible reconstruction, total et hommes dépassent le repère exploratoire gelé de 10 W.

### Erreur individuelle minimale démontrable conditionnellement aux moments
Le texte rapporte des extrema −16 et +25 W pour les hommes, −8/+11 W pour les femmes. Au plus deux erreurs masculines >10 W, compte tenu des deux extrema obligatoires et de leur arrondi, permettraient SSE ≤ 17×100+16,5²+25,5²=2622,5 W² ; la borne inférieure de SSE des hommes, même en prenant la plus petite reconstruction arrondie, est 19×12,3763²≈2910 W². Donc **au moins trois hommes** dépassent 10 W en valeur absolue. La femme au maximum +11 W en fournit au moins une autre. Minimum conditionnel **4/29 (13,8%)**, sans décompte exact. Par ailleurs l'étude rapporte directement **12/29 (41,4%)** dépassant 3% (9 H, 3 F), son propre repère et non une norme TFCL. Ce n'est pas une couverture d'intervalle de prédiction. Une MAE exacte, l'erreur par niveau et une validation intercentre prospective restent inconnues.

## Effet des entrées — résultat publié, pas expérience TFCL
Poffé et coll. ont perturbé séparément les entrées : VO2max ±3,3 mL/kg/min modifie la sortie en moyenne de +19/−17 W ; VLamax ±0,11 mmol/L/s de −12/+15 W. Ces sensibilités spécifiques au logiciel et au groupe ne se propagent pas en coefficients TFCL ni en intervalles personnels ; les erreurs combinées ne sont pas connues. L'article rapporte une corrélation globale toujours proche de 0,99 en présence de perturbations. Le biais faible de 4,6 W n'implique donc pas précision individuelle ni admissibilité d'une VLamax historique. Le refit linéaire de l'équation 2 est apparent sur les mêmes sujets, pas une validation externe ni une correction à intégrer. Aucun seuil d'entraînement n'est recommandé ici.

## Reproduction et suite
```sh
cd research/historical-physiology
python -B -m unittest -v test_mlssExternalAgreement
python -B mlssExternalAgreement.py
```
7/7 tests logiciels réussis. Aucun fichier brut ni donnée personnelle ; aucun changement Compass/Brief/IA/DET, aucune activation. La seule conséquence présente : la référence de puissance MLSS doit garder ses entrées testées et sa convention ; distinguer un véritable MLSS protocolé d'un MLSS calculé. Prochaine recherche : nouveau centre ouvert permettant une comparaison VLamax strictement antérieure ; en parallèle rechercher une référence MLSS avec données individuelles réellement licenciées, et des décisions coach antérieures annotées indépendamment. Le repérage Heuberger et al. 2018 [10.1371/journal.pone.0206846](https://doi.org/10.1371/journal.pone.0206846) présente des tests lactate répétés, nouvel axe possible de calibration de la répétabilité de seuils, non une référence VLamax ni une validation de décisions.