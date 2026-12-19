# Étape 65 — Accord du test lactate simplifié : agrégats externes

19/12/2026. [Protocole préalable](historical-physiology-sparse-lactate-testing-protocol.md), commit 315c9ba26c635245835060343e0265d6dda17f48 ; code version 7c57a98797def327b783995a941704930f14c083. Objectif : éviter un prélèvement superflu **si** une alternative est démontrée, pas diminuer le nombre de prélèvements au prix d'une erreur non maîtrisée.

## Sources et admission
- Micke et al., 2025, [DOI 10.1080/02640414.2025.2567795](https://doi.org/10.1080/02640414.2025.2567795), résumé primaire public : 152 sportifs entraînés, vélo 15 s ou aviron 20 s ; lactate post-effort toutes les minutes pendant 10 min. Comparaison du calcul traditionnel, prélèvement à la 5e minute, approximation polynomiale. Corrélations rapportées r=0,99 pour les deux alternatives. Écart minute 5 −0,019 ± 0,021 mmol/L/s. Les auteurs jugent les deux alternatives pratiques et valides dans leur contexte ; le critère individuel exploratoire de TFCL est distinct de leur conclusion.
- [Quittmann 2026, revue ouverte, DOI 10.1007/s00421-025-06022-7](https://doi.org/10.1007/s00421-025-06022-7), revue de la méthodologie (texte consulté) : confirme le biais négatif arrondi de la minute 5, approximation avec prélèvement toutes les deux minutes, limites d'accord d'ordre ±0,04 et ±0,06 respectivement. Ce commentaire porte sur la même étude, **pas** une validation indépendante supplémentaire.
- Texte intégral primaire et données individuelles réutilisables non obtenus via les voies publiques consultées (recherches titre/DOI/dépôts). Aucun contournement ni contact ; 0 paire brute acquise, 0 historique antérieur apparié. Nombre de paires exact par méthode, ventilation sport/sexe, convention précise de temps alactique et nature de ± non vérifiés dans la publication intégrale. On ne compte pas les 152 comme 152 références vélo ou comme 152 athlètes indépendants d'autres études.

## Calcul conditionnel préspécifié
Différence = méthode simplifiée − calcul traditionnel. Hypothèses : ±0,021 est SD échantillonnal des différences et n=152 paires pour cette méthode ; arrondi de chaque moment ±0,0005. Ce n'est pas une analyse de données individuelles.

| Indicateur | Minute 5 | Polynôme |
|---|---:|---|
| Biais rapporté | −0,019 | biais non significatif rapporté, valeur exacte absente |
| MAE, borne inférieure compatible avec arrondi | 0,0185 | indéterminée |
| RMSE nominale (mmol/L/s) | 0,028268 | indéterminée primaire |
| RMSE, sensibilité arrondis | 0,027563–0,028973 | non calculable précisément |
| LOA descriptives reconstruites | −0,06016 à +0,02216 | non calculables précisément |
| Erreurs >0,020 | ≥1 si moments et n compatibles | indéterminées |
| Fraction à ±0,020 et IC binomial | non identifiables | non identifiables |

La RMSE de la minute 5 est conditionnellement au moins 37,8 % au-dessus de la limite exploratoire 0,02 gelée. Même si la MAE était exactement −d (condition à vérifier : minute 5 incluse dans série et même dénominateur positif pour chaque personne), cela ne satisferait pas le double critère. La borne ≥1 ne suffit pas à réfuter à elle seule une couverture de 90% : celle-ci reste inconnue. LOA ne sont ni extrêmes, ni intervalle prédictif individuel, ni couverture observée. La source secondaire suggère, **à titre illustratif seulement**, une demi-largeur LOA ≈0,06 du polynôme ; si LOA ordinaires et n=152, même à biais nul cela donnerait une RMSE ≈0,0305. L'arrondi grossier et les conventions inconnues interdisent une décision de rejet définitif ou d'admission du polynôme. Une absence de biais significatif n'est pas une équivalence.

## Conséquence coach
Aucune substitution admise selon le critère préfixé. Garder la série documentée de prélèvements, sa provenance, le sport et la convention lorsqu'un tel bilan est déjà disponible ; ne pas assimiler un prélèvement isolé à un taux de référence compatible. Ce résultat n'impose pas de nouveau test si une décision est déjà étayée par ailleurs. Sur historique seul, aucune estimation individuelle validée, aucun rang de limiteur, aucun poids ou plan modifié. La vue coach descriptive ne change pas de droits ; pas de modification de la démo puisque aucun parcours admis ne change.

## Reproduire
`node research/historical-physiology/sparseLactateAgreement.mjs` (Node local, 7 assertions réussies, dont erreur minimale pour jeu analytique et validation des entrées). Les assertions vérifient le calcul, pas une validation scientifique. Aucun fichier de données personnelles ; aucun appel réseau du script. Nolio non consulté dans cette passe, dix archives GoldenCheetah inchangées.

## Prochaine validation ouverte
Obtenir des données légalement réutilisables par sport, sexe, protocole et centre avec prélèvements appariés, et série d'entraînements **antérieurs** au bilan (elle ne découle pas des dix prélèvements). Geler un estimateur avant l'évaluation par athlète/temps/centre. Pour le Brief IA, garder les hypothèses hors flux prescriptif jusqu'à appréciation de décisions datée et indépendante. Aucun critère de candidature abaissé ; PR brouillon, aucun déploiement.
