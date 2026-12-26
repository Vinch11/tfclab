# Étape 68 — quatre sprints et LT2 expert : accord individuel non démontré

**Conclusion : non-substitution**, y compris lorsque le cP-MLSS est la moyenne des quatre bilans. Cette étude ne valide pas le MLSS mesuré, une VLamax dérivée de l'historique, ni une décision coach.

[Protocole gelé](historical-physiology-repeat-mlss-expert-protocol.md) commit 06ed66c6ae731a3cfe388cf04249c70f2afdfa66 ; [script](../research/historical-physiology/repeatMLSSExpert.mjs) b1791279f0b1f97bf29f24aee5f88bd535714be0. Résumé déjà recensé dans le dossier externe initial ; **calculs nouveaux**, pas une acquisition aveugle.

## Source et admissibilité
Sablain et al. 2025, Eur J Appl Physiol 125:2173–2183, [DOI](https://doi.org/10.1007/s00421-025-05751-z), [résumé PubMed](https://pubmed.ncbi.nlm.nih.gov/40338332/), [notice Ghent](https://biblio.ugent.be/publication/01K5BYQ94J4STJ4TQBQNF0QD3A), consultés le 20/12/2026 (Bruxelles). Notice : texte intégral réservé à UGent ; l'index de recherche a retourné des extraits de PDF conjointement à la notice, **non utilisés dans les calculs**. Aucun téléchargement du PDF, aucune demande aux auteurs, aucune donnée individuelle. Analyse limitée aux agrégats du résumé public. Données de répétition détaillées et licence individuelle non acquises ; CV/SEM non calculables depuis le résumé. Ne pas traiter la conférence préliminaire ou les travaux cosignés Meixner comme cohortes indépendantes supplémentaires.

13 hommes actifs, vélo isocinétique 15 s quatre visites ; test progressif pour VO2max et LT2 expert. Le cP-MLSS modélise le seuil à partir du taux lactate calculé, VO2max et masse. Le résumé ne permet pas de vérifier la convention alactique, le détail des prélèvements, les dates exactes ni l'aveuglement des experts. Il rapporte ICC = 0,80 pour le taux lactate, 0,99 pour cP-MLSS. La répétition du modèle ne démontre ni sa validité ni la répétabilité de toute la chaîne de mesure (entrées aérobies et masse potentiellement communes). Moyennes LT2 277 ± 41 W et cP-MLSS 282 ± 43 W. Comparaison non significative, mais limites d'accord −39/+29 W, direction cohérente LT2 moins cP.

## Résultat quantitatif sous la convention LOA classique

| Indicateur | Valeur |
|---|---:|
| Écart moyen LT2 moins cP-MLSS | −5 W |
| SD apparié reconstruit | 17,34694 W |
| RMSE descriptive de la moyenne des 4 cP-MLSS vs LT2 | 17,40026 W |
| Enveloppe conservatrice avec chaque LOA arrondie à ±0,5 W | 17,02672–17,78338 W |
| Nombre minimal conditionnel de sujets avec erreur absolue >10 W | ≥1/13 |
| Critère RMSE ≤10 W et LOA incluses ±10 W | échoué |

Avec n=13 et SD échantillonnale supposée, SSE=n*biais²+(n−1)*SD². Borne maximale individuelle mathématique |biais|+SD*(n−1)/√n = 62,73 W (64,09 W arrondis conservateurs). Ce n'est pas le maximum observé. Si k erreurs >10 W, SSE≤(13−k)*100+k*maxAbs². Même avec une enveloppe conservatrice des arrondis, k≥1. Le nombre réel et la couverture exacte sont inconnus ; aucune LOA assimilée à un intervalle prédit individuel. Si la comparaison n'exploite pas les 13 paires ou si la convention LOA diffère, les reconstructions sont à refaire, pas à utiliser comme mesures. Aucun effet de moyenne quatre visites par rapport à une seule quantifié : variance intra-sujet et appariement par jour non vérifiés.

## Reproduction et conséquences
```sh
node research/historical-physiology/repeatMLSSExpert.mjs
```
14/14 assertions arithmétiques sur agrégats et cas de contrôle, pas 14 validations physiologiques. Le résultat négatif ne démontre pas qu'un autre protocole ne pourra jamais fonctionner ; il empêche de substituer ce calcul répété à une lecture indépendante de LT2 pour cette cohorte et cette résolution exploratoire.

**Pour le coach :** ne pas convertir une VLamax répétable en seuil de prescription, même après quatre sprints. Observer séparément le taux calculé, LT2 expert et MLSS protocolée si disponible ; pas de rang causal, changement de zone ou plan. 0 historique libre strictement antérieur apparié à une référence accessible et comparable, 0 appréciation indépendante datée de décision TFCL. Aucune nouvelle capacité prescriptive. Les dix archives GoldenCheetah déjà acquises restent fixes. Prochain blocage : cohortes à prédicteurs datés et référence appariée licitement accessibles, et jeu réservé de décisions coach avec jugement indépendant. Aucune modification du lecteur (le parcours de garde reste identique), des moteurs, de Nolio ou de production.
