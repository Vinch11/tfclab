# Étape 67 — LT2 modélisée et taux sanguin lactate chez les jeunes : accord descriptif et dépendance de référence

19/12/2026. **Aucune admission TFCL.** [Protocole préalable](historical-physiology-young-triathlete-lt2-protocol.md), commit cd9bd2663a25226a307d3f776e49d9195681bb10 ; calcul original e95d9a91b316b9d01de58ab3dd02f730820d5f27.

## Référence et droits
Fischer, Hävecker, Ji, Wahl, Keller, 2025, [DOI 10.1007/s00421-025-05744-y](https://doi.org/10.1007/s00421-025-05744-y), [version PDF](https://link.springer.com/content/pdf/10.1007/s00421-025-05744-y.pdf) pp. 2147–2152, dont figure 1 et tableaux 1–3 ; [correction](https://doi.org/10.1007/s00421-025-05890-3). Article CC BY 4.0, [licence](https://creativecommons.org/licenses/by/4.0/). 83 cyclistes/triathlètes (61 H, 22 F), âge 12–21 ans, médiane 14,6, suivi transversal d'examens 2017–2023 en Rhénanie-du-Nord-Westphalie. 36 de ces 83, **pas** 36 de plus, ont un sprint lactate (23 H, 13 F). Pas de données primaires ouvertes : disponibilité sur demande. Aucun contact, aucune lecture de données individuelles, aucun point des figures numérisé; seules annotations agrégées. Pas de taille du sous-groupe adulte admissible ni indépendance individuelle vis-à-vis d'autres travaux du centre établies.

LT2 déterminée par déviation maximale modifiée (polynôme lactate), test progressif 20 W/3 min ; **pas MLSS constant mesuré**. Pour le sous-groupe, sprint 15 s 120 rpm précédant le test progressif, référence sanguine calculée avec correction fixe de 3,5 s et prélèvements minutes 2–9 ; pas de performance libre strictement antérieure appariée, aucun historique éligible. Ne pas traiter la puissance du sprint qui définit le taux comme historique. La variante publiée de TFCL n'a donc pas été évaluée sur ce corpus. Ne pas transférer ces résultats à l'adulte.

## Accord des trois variantes physiologiques (83 cas, mêmes références)
Le modèle de Støren et al. employé par les auteurs combine VO2peak, sa fraction spécifiquement à LT2 et le coût oxygène Cc. Figure 1 : annotations agrégées (modélisé − expérimental), demi-largeur des LOA = 1,96 SD. Calcul RMSE = sqrt(d²+(83−1)/83 × (h/1,96)²) ; arrondi de d et h à ±0,05 W, correspondant à une décimale. Résultats dérivés, pas des erreurs individuelles lues.

| Cc à | Biais (W) | LOA demi-largeur (W) | RMSE (W) | RMSE arrondis (W) |
|---|---:|---:|---:|---:|
| 3 W/kg | −9,3 | 14,6 | 11,89 | 11,83–11,94 |
| 75% VO2peak | −4,1 | 10,9 | 6,88 | 6,83–6,93 |
| 90% LT2 | −3,4 | 5,8 | 4,50 | 4,44–4,55 |

Le coût relatif à LT2 réduit nominalement la RMSE de 7,39 W (62,2%) face au coût fixe, **mais utilise déjà LT2**. Cc fixe échoue au critère RMSE ≤10 W même avec arrondi. Les deux autres ne franchissent que la condition RMSE descriptive ; pas d'admission. Ni MAE exacte, ni fraction à ±10 W, ni IC exact, ni intervalles prédictifs hors échantillon ne sont reconstructibles. Tableau 2 relatif (RMSE en points de pourcentage de différence publiée, pas W/kg) : totalité 5,31/3,09/1,96 ; H 5,60/2,94/1,89 ; F 3,58/3,57/2,27 dans l'ordre des trois coûts. Ces neuf valeurs utilisent la demi-largeur de LOA publiée et n=83/61/22 respectivement ; pas conversion en watts à partir de la masse ou puissance moyenne, pas regroupement post hoc. Le tableau 2 et les annotations W ne sont pas la même unité d'erreur.

## Dépendance explicite (pas une estimation historique)
Pour les trois variantes, VO2peak × fraction VO2peak à LT2 = VO2 à LT2 ; celle-ci est ancrée à la référence du **même** test. En outre, les auteurs utilisent les paliers sous LT2 pour le fit d'oxygène. La meilleure variante exige de connaître 90% de LT2 pour déterminer Cc. Les auteurs signalent eux-mêmes la dépendance mathématique de ce coût et du critère. En complément de l'audit prévu du protocole, une vérification algébrique clarifie pourquoi cet accord n'est pas une validation ex ante : si le même ajustement linéaire oxygène-puissance est O(P)=a+bP, P est LT2 déjà déterminée, x la charge de coût, alors
- P_mod = x(a+bP)/(a+bx)
- P_mod − P = a(x−P)/(a+bx).
Sous cette hypothèse, à x=0,9P le résidu relatif vaut −0,1a/(a+0,9bP) ; avec a=0, tout x positif donne P exactement. Ce contre-exemple algébrique ne suppose aucune valeur physiologique de a ni ne reconstitue un sujet ; il montre qu'un excellent accord peut être mécaniquement dépendant de l'ancrage et n'établit pas l'indépendance des prédicteurs. Il n'est pas une accusation de faute méthodologique : la décomposition descriptive des déterminants au seuil est différente de la prédiction du seuil inconnu.

La régression pas à pas de la table 3 utilise également Cc à 90% de LT2 et la fraction à LT2. Reconstruction descriptive sous OLS avec intercept, SD de LT2 et R² **brut** publiés :
| Groupe | VO2peak seule | + Cc à 90% LT2 | + fraction VO2peak à LT2 |
|---|---:|---:|---:|
| 83 | 18,55 | 11,73 | 4,62 |
| 61 H | 19,46 | 12,29 | 5,06 |
| 22 F | 16,05 | 9,07 | 3,37 |
RMSE en W, dans l'échantillon ; ni validation indépendante ni poids causaux. SD arrondie 1 W, R² arrondi au millième ; bornes disponibles dans le script. Ne pas confondre ces régressions ajustées et les trois modèles physiologiques ci-dessus. La table 3 comporte par ailleurs une p-value imprimée >0,05 pour t=20,04 (modèle total, fraction VO2peak), incohérence non résolue ; pas utilisée pour calculer l'erreur.

## Apport VLamax
Sur le sous-groupe de 36, taux moyen 0,48 ±0,10 mmol/L/s et association LT2 r=0,23 ; ajout non retenu dans la régression des auteurs. Pas de R²/RMSE avec ET sans taux sur **ces mêmes 36** publiés ; l'apport absolu est indéterminé, non significatif ne veut pas dire exactement nul. Les 83 valeurs ne peuvent pas remplacer le baseline des 36. Aucune preuve d'un inverse LT2→VLamax, de changement temporel ni de décision pertinente. Ne pas déduire une priorité VO2peak/économie, ne pas compter fraction au seuil, VO2peak et coût comme trois confirmations indépendantes, ne pas généraliser à la CAP ou au vélo adulte. Conserver LT2 déjà déterminée comme référence de sa propre méthode, sans la qualifier de MLSS mesurée.

## Reproduire et suite
`node research/historical-physiology/youngTriathleteLT2.mjs` — exécuté localement, 7/7 assertions (cas analytiques, bornes de RMSE, identité, rejet entrée invalide). Aucun enregistrement personnel dans Git. Aucun appel réseau du script, Nolio non consulté, GoldenCheetah inchangé. Le point de revue coach rend accessible cette limite ; aucun nouveau parcours autorisé, démo isolée inchangée. Chercher une cohorte adulte avec coût mesuré indépendamment et chronologie antérieure au sprint lactate, et choix coach datés revus indépendamment. Les critères de candidature restent fermés, aucune mise en service.
