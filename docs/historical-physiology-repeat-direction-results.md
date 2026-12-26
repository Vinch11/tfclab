# Étape 28 — Ce qu’un sprint/lactate cycliste antérieur permet de dire

**Résultat.** La plage numérique produite à partir du premier sprint contient la valeur observée au deuxième sprint pour **1 personne sur 30**, soit 3,3 % (IC binomial exact bilatéral à 95 % : 0,08–17,22 %). Une mesure historique peut être montrée au coach avec son protocole. La plage du résolveur ne peut pas servir d’intervalle prédictif à 90 % pour une nouvelle visite dans cette cohorte. La fidélité de la saisie brute et la précision d’une prédiction ultérieure sont deux questions distinctes. [Protocole avant évaluation](historical-physiology-repeat-direction-protocol.md)

## Données et exécution

Harnish, Swensen et King (2023), annexe A1, CC BY : 18 hommes et 12 femmes, deux sprints cyclistes de 15 s par personne dans la semaine. Les auteurs calculent le taux sanguin à partir du lactate et du temps alactique estimé. Appariement par participant et ordre de visite, aucun nouvel ajustement. Les dates individuelles et l'historique d’entraînement libre sont absents. Déjà utilisée à d’autres étapes, cette cohorte est externe au code TFCLab mais ne constitue pas un nouveau centre de confirmation pour ce programme. [Article et annexe A1](https://doi.org/10.3390/physiologia3040040) · [Contrôle de la référence et de l'arrondi](historical-physiology-vlamax-reference-audit-results.md)

Le TypeScript stable de la révision 0a6807661746c5e683b29ade2ce43987c4c84688 reçoit uniquement la valeur de visite 1 avec la source test_labo et le sport vélo. Les 30 entrées ont emprunté le chemin labo verrouillé. La visite 2 reste hors de l’entrée de calcul. À âge logiciel de 0 et 7 jours, les valeurs et bornes sont identiques pour 30/30. Ces deux âges sont des scénarios techniques. Le dépôt de recherche ne reçoit que les agrégats. [Résolveur](https://github.com/Vinch11/tfclab/blob/0a6807661746c5e683b29ade2ce43987c4c84688/src/lib/vlamaxEffectif.ts) · [Calcul de la valeur effective et de la plage](https://github.com/Vinch11/tfclab/blob/0a6807661746c5e683b29ade2ce43987c4c84688/src/lib/v2/vlamaxV2Engine.ts)

| Réutilisation de la visite 1 pour la visite 2 | MAE | RMSE | Biais prédit − observé |
|---|---:|---:|---:|
| Valeur effective du résolveur | 0,152 | 0,173 | +0,028 |
| Valeur publiée en visite 1, reportée telle quelle | 0,162 | 0,190 | +0,038 |

Unité : mmol/L/s. Largeur moyenne de la plage numérique : 0,0387 mmol/L/s. La valeur effective diffère de la valeur de visite 1 chez 24/30, par arrondissement ou bornage, jusqu’à 0,225 mmol/L/s. Le code conserve aussi un champ brut distinct. L'écart de MAE observé ici ne démontre ni un gain sur un autre centre ni une justification pour transformer le résultat historique affiché comme tel. La précision analytique du dosage le jour du prélèvement n’a pas été mesurée par ce test de répétition.

## Simulation du repère vélo 70.3

Le maximum renvoyé par la table stable sous le scénario fixé vaut 0,38 mmol/L/s. La question est de savoir si le côté du repère annoncé en visite 1 correspond à celui de la visite 2. Aucune référence arrondie à ±0,0005 n’est à cheval sur le repère. Aucune information ne permet d’attribuer aux participants un objectif 70.3, une indication de plan ou un premier limiteur.

| Règle | Décisions / 30 | Vrais positifs | Faux positifs | Vrais négatifs | Faux négatifs | Accord sur les décisions rendues |
|---|---:|---:|---:|---:|---:|---:|
| Valeur effective > repère | 30 | 23 | 5 | 0 | 2 | 23/30 ; IC 95 % 57,7–90,1 % |
| Plage entièrement d’un côté | 29 | 23 | 5 | 0 | 1 | 23/29 ; IC 95 % 60,3–92,1 % |
| Toujours « au-dessus » | 30 | 25 | 5 | 0 | 0 | 25/30 ; IC 95 % 65,3–94,4 % |

Sensibilité et spécificité : 23/25 et 0/5 pour la valeur effective ; 23/24 et 0/5 parmi les décisions rendues pour la plage ; 25/25 et 0/5 pour le comparateur. La règle prudente s’abstient une fois et se trompe encore 6 fois sur 29. Les deux règles échouent au minimum gelé pour la borne inférieure de l’accord. La forte proportion de visites 2 au-dessus du repère rend l’accord global trompeur si la spécificité est omise. L’étude ne valide pas le plafond lui-même, la valeur physiologique musculaire, le modèle quantitatif sur historique Nolio, ni un changement d’entraînement. [Table stable des repères](https://github.com/Vinch11/tfclab/blob/0a6807661746c5e683b29ade2ce43987c4c84688/src/lib/physiologicalTargets.ts)

**Conséquence pour la bêta de recherche.** Conserver la valeur historique publiée, l’unité, le sport, le protocole et la date réelle lorsqu’elle existe. Distinguer visiblement toute valeur transformée. Si une décision nécessite de connaître le taux actuel, chercher d’abord un test comparable déjà disponible. En son absence, laisser cette décision verrouillée et limiter le testing à la question utile au coach. Pour une validation nouvelle, réserver un autre centre avec observations chronologiques antérieures et lactate comparable. Aucune généralisation à la course, ni proposition de déploiement.

**Reproduction.** Compiler séparément `src/lib/vlamaxEffectif.ts` et `src/lib/physiologicalTargets.ts` avec esbuild depuis les sources du SHA précité, avec `--bundle --platform=node --format=cjs --alias:@="$PWD/src"`, vers `vla.cjs` et `targets.cjs`. Depuis le répertoire de recherche lancer `python vlamax_repeat_direction.py article.xml vla.cjs targets.cjs` et `python -m unittest -v test_vlamax_repeat_direction`. Le lecteur exige le SHA256 exact de l’XML et les 30 paires complètes. Les deux tests synthétiques sur bornes, égalité, sélection et abstentions sont passés. Les résultats scientifiques ci-dessus proviennent des deux visites réelles. [Script](../research/historical-physiology/vlamax_repeat_direction.py) · [Tests](../research/historical-physiology/test_vlamax_repeat_direction.py)
