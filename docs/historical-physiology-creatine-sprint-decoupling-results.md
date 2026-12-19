# Étape 59 — La variation mécanique d'un sprint ne suffit pas à identifier le changement de VLamax
19/12/2026. **Recherche non prescriptive.** [Protocole](historical-physiology-creatine-sprint-decoupling-protocol.md) gelé avant ouverture des tableaux complets `a5a4e217829eeb0732ed4e437fd57b364e731f30`, complément après lecture avant calcul `30588134d7034b657d1fd1c5a7bcfb78738326e3`, SHA256 `0c5ebd94f4738fa435ab51fa22456c95c0d49ca024dc297b3f1cb3716a933516`. Résultat secondaire non aveugle.

## Source et admission
Meixner B et al., 2025, Curr Dev Nutr, [DOI 10.1016/j.cdnut.2025.104561](https://doi.org/10.1016/j.cdnut.2025.104561), [article PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC11876829/), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) (lien licence de la page éditeur). 25 cyclistes/triathlètes entraînés (20 H/5 F), données novembre 2023–février 2024, familiarisation, baseline, placebo puis intervention créatine dans cet ordre fixe, 4 visites sur trois semaines. Sprint assis 15 s, Cyclus2 isocinétique 130 rpm, lactate capillaire auriculaire avant et jusqu'à 8 min, composition par bio-impédance. Pas de gaz ni de mesure PCr musculaire. Étude non randomisée ; effets de période, apprentissage, hydratation et aveugle possiblement rompu. Table 1 affiche n=27, méthodes et résultats n=25 ; calculs conditionnels à 25 personnes communes aux deux conditions. Pas de corpus individuel réutilisable ni licence distincte des données repérés dans les pièces examinées ; aucune extraction de points des figures.

**Indépendance non établie :** même numéro éthique EV2024/1-1004, dispositif et équipe que les études Erlangen examinées aux étapes 30–31 et 58. L'effectif est différent ; ne pas supposer identité ni indépendance. Le [résumé congrès 2024](https://www.jsc-journal.com/index.php/JSC/article/download/894/821) apparu avant gel affiche notamment ΔLa intervention 8,78 ; le papier final 8,54. Ne pas traiter ces deux publications comme deux groupes ou mélanger les moments. Seul le papier final sert aux calculs.

## Résultat apparié — moyennes et erreur de persistance
Conversion du travail en puissance moyenne par division par 15 ; le papier final ne publie pas une colonne VLamax. Scénario conditionnel taux sanguin à correction fixe = ΔLa/11,5, non mesure musculaire et non résultat direct de la publication. Le taux non corrigé serait ΔLa/15, autre estimande. SDdiff encadré par différence absolue et somme des SD marginales ; RMSE empirique de report = racine(biais² + 24/25 × SDdiff²), arrondis conservateurs.

| Mesure (placebo → intervention) | Changement moyen | Enveloppe RMSE de report, sans covariance | Enveloppe RMSE si d publié = d_z |
|---|---:|---:|---:|
| Pmean W | +28,00 | 28,96–356,64 | 40,25–40,46 |
| Pmean/FFM W/kg FFM | +0,2333 | 0,247–3,751 | 0,514–0,545 |
| ΔLa mmol/L | −0,050 | 0,071–4,488 | 0,707–1,080 |
| Taux sanguin fixe mmol/L/s | −0,00435 | 0,00618–0,39025 | 0,06150–0,09394 |
| FFM kg | +1,00 | 0,90–16,69 | 1,33–1,62 |

La covariance de répétition n’est pas donnée. Le d du tableau 3 n'est pas défini par son dénominateur ; la colonne d_z est **une sensibilité conditionnelle**, pas une estimation confirmée. Pour le taux sanguin, l'IC t 95 % enveloppe conditionnellement [−0,04473 ; +0,03604] mmol/L/s ; même sa demi-largeur minimale (0,02587) dépasse ±0,02. L'équivalence au critère préfixé n'est pas établie. Ne pas assimiler non-significativité à équivalence ; le résultat d_z ne confirme pas non plus les tests multiples de l'article. Pmean/FFM n'est pas W/kg de masse totale, et le produit ΔLa × FFM est un proxy, non un flux indépendant.

## Test de proportionnalité mécanique, agrégats
Proxy de diagnostic préfixé g(P)=kP, k = moyenne taux fixe placebo / moyenne travail placebo, appliqué au travail simultané de l'intervention (ou à Pmean avec facteur 15). Moyenne prédite 0,77126 contre référence harmonisée 0,74261 mmol/L/s. Biais positif nominal 0,02865 ; avec arrondis **MAE minimale nécessaire ≥0,02771** par Jensen, au-dessus de la résolution numérique 0,02. Enveloppe RMSE 0,04826–0,35704 contre 0,19727–0,19816 pour constante placebo ; intervalles superposés, gain individuel non identifiable. Le proxy n'est pas la version TFCL publiée, ni une prédiction historique, ni un candidat.

Décomptes de la section réponse individuelle : 6 réductions ΔLa, 13 augmentations du travail aux seuils des auteurs, 1 intersection ; 18 union et 7 sans changement déclaré = 25. **L'attribution à placebo ou baseline n'est pas certaine** (le texte inverse les lettres A/B de la légende de figure 5). Au moins un cas rapporté combine travail en hausse >548 J et ΔLa en baisse >0,47 : une fonction non décroissante du travail seul, utilisée pour prédire la variation, ferait sur ce cas une erreur >0,04087 mmol/L/s avec convention fixe, même si elle prédisait une variation nulle. Ce constat est conditionnel au récit de l'article ; seuil de réponse des auteurs ≠ tolérance clinique. Ne pas transformer le nombre en taux de désaccord par condition, ni attribuer causalement les changements à une voie énergétique.

## Reproduction
```sh
cd research/historical-physiology
python -B creatine_sprint_decoupling.py
python -B -m unittest -v test_creatine_sprint_decoupling
```
5/5 tests exécutés : bornes/échelle, identité RMSE, rejet d'entrée, contrôle des nombres et régression agrégée sur la source. Seuls agrégats et code originaux ; absence de données individuelles et de transfert. Le test de résolution réfute le proxy proportionnel spécifique sous ces hypothèses, sans prouver que toute estimation mécanique est impossible.

**Suite :** chercher une cohorte indépendante du projet EV2024/1-1004 et une archive d'historiques libres avec sprint/lactate ultérieur compatible avec la version TFCL exacte, ainsi que l'appréciation indépendante datée des décisions. Aucune nouvelle paire historique admissible, couverture individuelle non évaluée, aucune décision coach validée. La meilleure puissance de sprint reste une observation mécanique distincte du taux sanguin ; aucun nouveau rang/plan. Pas de changement des parcours descriptifs Compass/Brief, aucun changement de production, IA/DET, zones, Nolio ou déploiement.
