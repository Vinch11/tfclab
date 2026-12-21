# G-Index CAP — épreuve distincte ultérieure : SimProRun, réponse lactatée TT (21/12/2026)

**Résultat négatif, non admission.** Le test ne répète pas la prédiction du temps TT précédemment publiée sur cette cohorte : il utilise une nouvelle mesure de référence, la variation de lactate réellement échantillonnée après un autre effort. Il n'établit pas le partage glycolytique, le flux glycolytique, la VLamax ou l'utilité coaching. Aucun score n'est créé.

[Protocole avant évaluation](../research/historical-physiology/simprorun_tt_lactate_protocol.md) gel `6eda1108bdf4b11dcb2fe33bc97f42e532c29ab7`, amendement uniquement libellés de groupes d'après schéma `27067f5136fcacb2322b621ba371a2187f704090`, [code isolé](../research/historical-physiology/simprorun_tt_lactate.py) `edbf7d4538bb96581e0c6540fb8e786a7ce09563` avant calcul. Sources : [Schwarz et al., Sampling matters](https://pmc.ncbi.nlm.nih.gov/articles/PMC13735571/), [thèse/méthodes KIT](https://publikationen.bibliothek.kit.edu/1000165925/152131981), [dépôt auteurs, révision figée](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142), CC BY 4.0, déjà acquis légalement pour les temps, nouvellement acquis les mesures individuelles du fichier lactate/tt.xlsx. Source laboratoire semaine 1–2 : 100 m chronométré à vitesse moyenne (pas MSS), vitesse à VO2max après sprint et repos, MLSS mesuré séparément; cible semaine 3 piste : delta max lactate échantillonné à 0, 3, 6 min moins PRE. 29 entrants, 62 lignes TT (22/20/20), 0 doublon ID et ID/distance, 4 exclusions entrées physiologiques incomplètes/inadmissibles, 6 exclusions TT incomplets/invalides; **19 hommes complets (15 endurance, 4 sprint)** sur les 3 distances; pas 57 personnes indépendantes. Les mesures de la session cible ne sont jamais entrées. Pas d'imputation.

## Résultats individuels agrégés
MAE, RMSE, biais signé prédiction − observation, max absolu, largeur médiane IC80 en mmol/L; couverture = nombre dans IC80; tolérance ±1 mmol/L gelée. B0 médiane d'apprentissage; B1 vitesse moyenne 100m S; B2 vitesse à VO2max A; B3 S−A (pas ASR vraie); B4 S+A; M1 S+A+MLSS; M2 S+A+indice de taux lactaté du sprint publié (couplé à S, pas VLamax mesurée). LOAO par distance, intervalle résidus LOAO interne. Aucun modèle propriétaire.

### 1000 m (primaire)

| Modèle | MAE | RMSE | Biais | Max | ±1 /19 | Couverture /19 | Largeur |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 2.000 | 2.598 | -0.786 | 5.180 | 6 | 16 | 9.740 |
| B1 | 2.193 | 2.657 | 0.012 | 5.034 | 4 | 16 | 8.805 |
| B2 | 2.345 | 2.756 | 0.012 | 5.280 | 3 | 15 | 9.022 |
| B3 | 2.222 | 2.677 | -0.057 | 5.076 | 5 | 16 | 9.178 |
| B4 | 2.371 | 2.885 | 0.048 | 5.255 | 4 | 15 | 9.832 |
| M1 | 2.598 | 3.139 | 0.076 | 6.022 | 4 | 15 | 10.254 |
| M2 | 2.534 | 3.134 | 0.047 | 6.663 | 4 | 15 | 10.362 |

- M1 vs B0 : gain MAE -29.91 %, 5/19 améliorés, IC bootstrap descriptif 95 % du gain absolu [-1.073; -0.130] mmol/L, 1/7 critères atteints (no_abstention).
- M2 vs B0 : gain MAE -26.68 %, 6/19 améliorés, IC bootstrap descriptif 95 % du gain absolu [-0.977; -0.046] mmol/L, 1/7 critères atteints (no_abstention).

### 2000 m (secondaire)

| Modèle | MAE | RMSE | Biais | Max | ±1 /19 | Couverture /19 | Largeur |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 1.956 | 2.504 | 0.042 | 5.470 | 6 | 16 | 8.180 |
| B1 | 2.075 | 2.690 | -0.010 | 6.377 | 5 | 15 | 8.557 |
| B2 | 2.061 | 2.841 | 0.023 | 7.488 | 7 | 16 | 10.136 |
| B3 | 1.994 | 2.676 | -0.110 | 6.048 | 8 | 16 | 10.077 |
| B4 | 2.267 | 3.055 | 0.047 | 7.726 | 5 | 17 | 9.963 |
| M1 | 2.514 | 3.412 | 0.011 | 8.197 | 6 | 16 | 12.971 |
| M2 | 2.280 | 3.115 | 0.069 | 8.635 | 7 | 16 | 8.237 |

- M1 vs B0 : gain MAE -28.52 %, 7/19 améliorés, IC bootstrap descriptif 95 % du gain absolu [-1.027; -0.126] mmol/L, 2/7 critères atteints (coverage, no_abstention).
- M2 vs B0 : gain MAE -16.57 %, 7/19 améliorés, IC bootstrap descriptif 95 % du gain absolu [-0.832; 0.125] mmol/L, 2/7 critères atteints (coverage, no_abstention).

### 3000 m (secondaire)

| Modèle | MAE | RMSE | Biais | Max | ±1 /19 | Couverture /19 | Largeur |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | 1.785 | 2.177 | -0.217 | 4.505 | 8 | 16 | 6.440 |
| B1 | 1.833 | 2.285 | -0.005 | 5.174 | 7 | 16 | 6.769 |
| B2 | 1.843 | 2.293 | 0.054 | 5.310 | 6 | 16 | 6.173 |
| B3 | 1.814 | 2.226 | -0.050 | 4.809 | 8 | 16 | 6.141 |
| B4 | 1.951 | 2.493 | 0.057 | 6.046 | 6 | 16 | 6.903 |
| M1 | 2.014 | 2.582 | -0.035 | 5.323 | 8 | 16 | 8.414 |
| M2 | 2.065 | 2.574 | 0.097 | 6.607 | 5 | 16 | 8.130 |

- M1 vs B0 : gain MAE -12.81 %, 7/19 améliorés, IC bootstrap descriptif 95 % du gain absolu [-0.696; 0.185] mmol/L, 2/7 critères atteints (coverage, no_abstention).
- M2 vs B0 : gain MAE -15.66 %, 7/19 améliorés, IC bootstrap descriptif 95 % du gain absolu [-0.656; 0.071] mmol/L, 2/7 critères atteints (coverage, no_abstention).

Primaire : M1 et M2 échouent 6/7 critères distincts (seul zéro abstention). M1 dégrade la médiane de 29,91 %, M2 de 26,68 %; la médiane elle-même n'atteint pas les critères. Pour chacun M1/M2, tolérance 4/19 = 21,05 % (IC binomial exact descriptif 6,05–45,57 %), couverture 15/19 = 78,95 % (54,43–93,95 %) avec intervalles >10 mmol/L (tolérance largeur ≤2). Le bootstrap apparié sur erreurs déjà externes à chaque fit est descriptif, ne propage pas l'incertitude d'apprentissage; n'établit pas performance externe. À 2000/3000, aucun candidat ne bat la médiane.

## Groupe sportif tenu à part
15 endurance → 4 sprinteurs : résultats par distance et modèle (MAE / n dans ±1 / n couverture / largeur médiane; dénominateur 4). L'autre direction intégralement abstention (4 apprentissage <8 seuil gelé; 15 cas), pas estimation de transport aux coureurs endurance depuis des sprinteurs.

| Distance | Modèle | MAE | ±1 /4 | Couverture /4 | Largeur |
|---|---|---:|---:|---:|---:|
| 1000 | B0 | 2.088 | 2 | 3 | 7.630 |
| 1000 | B1 | 1.963 | 1 | 4 | 9.113 |
| 1000 | B2 | 2.420 | 1 | 3 | 7.012 |
| 1000 | B3 | 3.860 | 1 | 2 | 5.767 |
| 1000 | B4 | 3.567 | 1 | 2 | 7.874 |
| 1000 | M1 | 5.334 | 0 | 2 | 8.546 |
| 1000 | M2 | 3.063 | 2 | 3 | 9.116 |
| 2000 | B0 | 2.180 | 1 | 3 | 7.590 |
| 2000 | B1 | 2.977 | 1 | 3 | 7.881 |
| 2000 | B2 | 3.408 | 1 | 3 | 9.554 |
| 2000 | B3 | 8.151 | 0 | 0 | 5.420 |
| 2000 | B4 | 7.923 | 0 | 0 | 7.674 |
| 2000 | M1 | 7.949 | 0 | 1 | 6.559 |
| 2000 | M2 | 7.126 | 0 | 1 | 7.022 |
| 3000 | B0 | 1.085 | 2 | 4 | 7.100 |
| 3000 | B1 | 1.417 | 2 | 4 | 6.418 |
| 3000 | B2 | 1.300 | 2 | 4 | 7.005 |
| 3000 | B3 | 4.629 | 0 | 1 | 6.554 |
| 3000 | B4 | 4.511 | 0 | 1 | 6.583 |
| 3000 | M1 | 4.777 | 1 | 2 | 6.056 |
| 3000 | M2 | 4.147 | 0 | 1 | 7.506 |

## Interprétation et décision du coach
Ce résultat concerne une réponse sanguine spécifique à un TT auto-rythmé et dépend de la durée, du pacing, du recrutement, du transport et de la clairance du lactate. Ce n'est pas une référence énergétique indépendante quantitative. Même ajouter un vrai test MLSS ou un taux lactaté antérieur calculé ne permet pas de prédire individuellement cette réponse dans ces conditions. Pas de preuve qu'aucun modèle ne puisse marcher ailleurs; centre unique, petit n, profil amateur/entraîné non extrapolable, pas de test-retest de chaque TT ni épreuve indépendante de centre, pas de comparaison coach datée. Le contraste mécanique reste descriptif sous définition standard; **ne pas transformer ces entrées en orientation glycolytique, ni utiliser pour modifier le classement, zones, plans, IA/DET ou Brief prescriptif.** Rechercher de nouvelles cohortes avec sprint maximal (vraie MSS ou MPP), ancre aérobie de même sport et référence énergétique mesurée sur épreuve distincte; Histoire strictement antérieure et revue indépendante demeurent ouvertes. Aucun changement de présentation car aucun droit supplémentaire (projection commune inchangée).

## Reproduction et contrôle
Copier localement les fichiers de la révision indiquée depuis `data/alldata.xlsx` et `data/lactate/tt.xlsx` (nom local `lactate_tt.xlsx`), hors Git. Les empreintes SHA256 des deux sont fixées dans le protocole et le script. `python research/historical-physiology/simprorun_tt_lactate.py <dossier-prive>` produit exclusivement les agrégats. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Compilation Python OK; exécution deux fois, sortie byte-identique SHA256 `e070020ef6139abc4ec36f47ff808b962e8040e5c23b14d52cfefc67c83f2425`. Aucun données brutes, identifiant, résultats individuels, ni code tiers exécuté; aucun accès Nolio, aucune connexion à production.

## Pistes réellement vérifiées dans la même passe
- [Time-of-day Wingate 2026](https://doi.org/10.1186/s13102-026-01665-1), 21 femmes, 3 sessions crossover randomisé de 30s et lactate fixe à 3 min. [Gel partiel](../research/historical-physiology/wingate_timeofday_lactate_protocol.md) `019155f06712c23e3ec5b36dc2a7297e3caba8d3`. DOI dépôt 10.6084/m9.figshare.29482079.v1 Document DataCite CC BY 4.0; métadonnées Figshare version 1 disponibles (JASP.rar file 55994417, 5 936 042 octets, MD5 fixé). Téléchargement via ndownloader et liens officiels renvoie HTTP 403 (alias 202 vide) : **zéro échantillon acquis, zéro analyse**, ne pas supposer ordre matin→soir. Même si acquis, sans ancre aérobie, seulement test partiel de transfert inter-condition.
- Bertuzzi 2015 DOI 10.1590/1414-431X20144043 : dépôt Figshare DOI 10.6084/m9.figshare.7899590.v1 vérifié, uniquement 2 JPG (table et figure), pas valeurs individuelles. Pas de reconstruction de graphiques.
- Nouvelle voie à prioriser : Falk Neto 2026 DOI 10.1371/journal.pone.0359318, PMC13766254 (autre étude que la répétabilité MPP 2024), 15 participants, MAP et MPP + protocoles à fractions APR, lactate pendant intervalles. Licence PMC CC BY et annexe S1 docx `pone.0359318.s001.docx` MD5 34a15087ff79b2089de08bd13f2a7770 ; vérifier schéma et disponibilité des valeurs individuelles appariées avant gel/analyse; risque d'agrégats seuls, lactate non spécifique à flux, intensité de cible dérivée de APR (dépendance de protocole). Ne pas traiter comme validation physiologique.

**Contrôle complémentaire même passe :** S1 Falk Neto 2026 effectivement acquis depuis le miroir officiel PMC CC BY, MD5 conforme, 645928 octets, SHA256 `c0db0f636584b7d14e2643d44f2b4ce1fba7b5b88dd5b055959fac5e7e4bd455`. Structure DOCX : 3 tables de mise en page (3 lignes × 2 colonnes, en-têtes panneaux a)/b)), 18 images, 0 objet embarqué. Pas de table tabulaire individuelle accessible; les figures ne constituent pas des paires admissibles. Aucun fit ni reconstitution graphique; ne pas relancer cette source sans version tabulaire nouvelle. Chercher autre cohorte réelle.
