# TFCL Signature — Inoue XCO : épreuve individuelle réservée et apport des tests (21/12/2026)

**Résultat négatif utile : ni le chrono de référence seul ni son enrichissement ne satisfont le crible individuel. Le chrono antérieur brut est néanmoins le meilleur comparateur de cette cohorte ; l'ajout PPO et lactate n'apporte pas de gain.** Aucun Goal Fit, G-Index, rang, prescription, dispense de testing ou candidature autorisé.

## Source, droits et protocole gelé

- Inoue A. et al., *Effects of Sprint versus High-Intensity Aerobic Interval Training on Cross-Country Mountain Biking Performance*, PLOS ONE 2016, Brésil, [article DOI 10.1371/journal.pone.0145298](https://doi.org/10.1371/journal.pone.0145298) et [S1 Protocol XLS, DOI .s002](https://doi.org/10.1371/journal.pone.0145298.s002), CC BY. Le supplément nommé « S1 Protocol » contient effectivement des lignes individuelles de résultats pré1/pré2/post. Attribution aux auteurs ; pas de copie des lignes dans Git. 16 adultes VTT entraînés (7 HIT, 9 SIT), n par individu ; sexe individuel non établi. Le texte relatif aux volontaires/exclusions est ambigu ; le dénominateur analysé est celui des 16 lignes uniques et des tableaux, pas une reconstruction du recrutement.
- Même simulation de parcours XCO en laboratoire sur ergomètre freiné électromagnétiquement, quatre tours virtuels de 10 km avec pente 0–10% (40 km, pas une course réelle en extérieur), pré1 puis pré2 espacés d'une semaine ; intervention six semaines, post. Ordre expérimental établi, dates calendaires individuelles absentes. Test incrémental +30 W/5 min, PPO terminale avec calcul Kuipers (pas PMA indépendante ni CP/FTP), LT (hausse de 1 mmol/L au-dessus de la base à 40–60% VO2max) et OBLA 4 mmol/L spécifiques du même test. LT/OBLA ne sont pas LT1/LT2/MLSS interchangeables ; pas de VO2peak individuel, de sprint isolé maximal, de série lactate brute ni de VLamax compatible. Ne pas traiter les ratios issus du même test comme preuves indépendantes.
- [Gel avant résultats](historical-physiology-inoue-mtb-goal-fit-protocol.md) commit `334b3d122f02fe10ffb46c6aa466a8daaf467405`, runner fixé `b98abf1e40d33ddc2cb7ddc16a654c88932a2479`. SHA256 XLS `ffe63bfa6ce32068c435948d66aefe0407fa4c03343de25a55809d86c3f87118`. Concordance des 24 moyennes (4 champs × 2 groupes × 3 visites) avec tableaux publiés : écart maximal 0,429 s/W, tous à ±1. 16/16 sujets et toutes les visites passent contrôles âge, numérique, ordre LT≤OBLA≤PPO et unités ; aucune exclusion. Ce contrôle n'établit pas à lui seul la qualité métrologique.
- Séparation par sujet : LOAO, une prédiction par personne, ajustements OLS sur 15 autres, aucune donnée ultérieure du sujet test dans les caractéristiques ou l'ajustement. Intervalles empiriques à 90% : résidus absolus LOAO internes aux 15 autres, rang prescrit ; à n=15 résidu maximal. Garantie conformale/externe non démontrée. Pré1→pré2 principal, puis pré2→post avec coefficients et rayons gelés issus de pré1→pré2 des autres ; aucun fit ni choix sur post. Un centre, pas de test indépendant externe. IC exacts de fractions descriptifs (dépendances des folds).

## Pré1→pré2 : échec du gain incrémental, erreur et incertitude individuelles

| Modèle prédéfini | MAE s | MAPE % | Biais s | Max abs % | ≤1,4% /16 | Couverture /16 | Largeur médiane s (% relatif) |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 moyenne des autres | 447,67 | 7,38 | 0,00 | 13,39 | 0 | 15 | 1443,79 (23,57) |
| B1 dernier chrono brut | 89,94 | 1,46 | −16,44 | 4,68 | 11 | 15 | 594,00 (9,60) |
| B2 chrono affine | 104,44 | 1,69 | 2,20 | 4,77 | 9 | 15 | 604,59 (9,84) |
| B3 PPO/kg seule | 398,92 | 6,62 | 0,59 | 18,34 | 0 | 15 | 1993,15 (31,21) |
| M1 chrono + PPO/kg | 112,11 | 1,83 | −0,11 | 4,65 | 8 | 15 | 590,39 (9,64) |
| M2 chrono + PPO/kg + OBLA/PPO (principal) | 119,80 | 1,95 | −3,59 | 4,84 | 8 | 16 | 613,42 (10,35) |
| M3 chrono + PPO/kg + LT/PPO (ablation) | 111,40 | 1,81 | −3,88 | 4,98 | 9 | 15 | 630,08 (10,27) |

B1 RMSE 127,02 s ; M1 142,49 ; M2 148,30 ; M3 148,82. M1 dégrade MAE de 24,65% vs B1, M2 de 33,21% (+29,87 s) vs B1 et de 6,87% vs M1. M3 améliore M1 de seulement 0,63%, reste inférieur à B1. M2 passe 3/8 conditions **exploratoires** (n≥12, biais relatif moyen ≤0,7% en absolu, couverture ≥90%), échoue MAPE ≤1,4%, gain ≥10%, ≥80% dans ±1,4%, max ≤2,8%, largeur médiane ≤2,8%. La marge 1,4% vient du changement notable de l'étude fondé sur SEM, pas une norme clinique/coach. M2 8/16 dans la marge (IC95% exact descriptif 24,65–75,35%), couverture 16/16 (79,41–100%) mais largeur 10,35% ; B1 11/16 (41,34–88,98%), couverture 15/16 (69,77–99,84%). La couverture élevée ne constitue donc pas une précision utile. Aucune réduction d'incertitude autorisant une décision.

## Epreuve temporelle secondaire : pré2→post

Même modèle par personne, sans réajustement, n=16, interventions différentes ; ne pas interpréter comme effet causal de l'entraînement ni prescription.

| Modèle | MAE s | ±1,4% /16 | Couverture /16 |
|---|---:|---:|---:|
| B1 | 244,56 | 2 | 12 |
| M1 | 265,39 | 2 | 11 |
| M2 | 263,04 | 2 | 11 |
| M3 | 258,89 | 2 | 11 |

B1 biais +244,56 s ; largeur 594 s. M2 largeur 613,42 s (10,50% relatif). B0 MAE 412,60 s, B2 263,72 s, B3 370,91 s. Aucune sélection de modèle sur post. Le changement de période et les interventions rendent le transport délicat.

## Répétabilité descriptive du bilan pré1→pré2

| Attribut | MAE | RMSE | Biais pré2−pré1 | Limites d'accord approx. 95% | Dans marge gelée /16 |
|---|---:|---:|---:|---|---:|
| PPO W | 8,77 | 11,80 | +1,83 | −21,76 à +25,42 | 16 (±25 W) |
| LT W propre protocole | 12,38 | 13,96 | −2,75 | −30,45 à +24,94 | 15 (±20 W) |
| OBLA W | 9,69 | 11,59 | +0,94 | −22,46 à +24,33 | 14 (±20 W) |
| Chrono s | 89,94 | 127,02 | +16,44 | −238,52 à +271,40 | 11 (±1,4%) |

IC95% exacts des fractions PPO 79,41–100%, LT 69,77–99,84%, OBLA 61,65–98,45%. Ce sont des différences observées avec apprentissage/variabilité terrain potentiels, pas des seuils de changement ni une preuve de répétabilité d'une estimation historique. Pas d'extension CAP/natation/route, autre population ou centre.

## Conséquence Signature : source objectif exacte, pas de test automatique

Le contrat antérieur des records par durée ne représentait pas un chrono sur un parcours exact. [Gel du garde](historical-physiology-signature-course-performance-protocol.md) `699c05c7b18388a78a412697a716252c8f9a4d05` ; module isolé [signatureObjectivePerformanceReview.mjs](../research/historical-physiology/signatureObjectivePerformanceReview.mjs) `4065420aa54132c22417f57f64d70ea951c6bf18` enveloppe le contrat durée, discipline bike_tt seulement, observation chrono en secondes avec source et date strictement antérieure ; concordance explicite parcours+distance+contexte outdoor/simulation, ambiguïtés ou contexte différent non sélectionnables. Les quatre projections locales partagent cette observation canonique, dépendances signalées pour efforts communs ; autres valeurs conservées. Pas de score, extrapolation chrono, prédiction d'ambition, rang, plan, export IA ni testing automatique ; Goal Fit reste null. Démo statique fictive actualisée ; pas d'intégration app, serveur ou Brief externe.

Replay sur 16 vrais chronos pré1 (données ouvertes hors Git, pas de dates calendaires par sujet ; enveloppe bike_tt de recherche et références techniques fictives pour exercer le garde de date uniquement, pas admission d'un modèle XCO→CLM) : **16/16 source_date_missing, 16/16 sans scalaire sélectionné, 16/16 sans test automatique, 16/16 projections concordantes, 16/16 verrouillées, 16/16 Goal Fit null.** L'ordre publié est suffisant pour l'essai temporel de recherche ci-dessus, pas pour inventer les dates exigées par un parcours coach. Cas positifs logiciels uniquement synthétiques, aucune revue humaine ni preuve d'utilité. 20 nouveaux contrôles, 297/297 tests ciblés locaux (8 fichiers .test.mjs), pas la CI générale. La démo a été contrôlée statiquement, pas via navigateur.

## Reproduction et suite

Acquérir légalement le supplément CC BY à son DOI ; conserver localement hors Git. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, xlrd 2.0.1, Node 24.24.0. Depuis la racine :
```sh
python research/historical-physiology/inoue_mtb_goal_fit_screen.py /chemin/prive/source.xls
python research/historical-physiology/inoue_course_review_replay.py /chemin/prive/source.xls
node --test research/historical-physiology/*.test.mjs
```
Deux exécutions identiques par runner et rejet d'un hash erroné avant parsing. SHA256 runner statistique `b787abc5c01dbeea64d0107aa704cc9cb2292ed2f88fa06073f2331e94da20e0`, rapport agrégé `c82aabda2f33f8efea77fd7c74f534138570a557ddb1207da5baee7d8945f3db`, replay `4a61165cc71a9103a3e4e4caaf1566cb37cc04c4bd740d1e267e87cbd13f097b`. Aucun identifiant/chrono individuel ni XLS dans Git.

Priorité suivante : même sport et population adulte, source licite avec dates, sprint maximal isolé + ancre aérobie indépendante, performance ultérieure réservée et/ou historique préalable apparié sprint/lactate compatible VLamax ; comparer sur centre indépendant et décisions contre avis qualifié aveugle. Ne pas demander des tests supplémentaires uniquement parce que les dimensions métaboliques restent ouvertes ; vérifier leur pertinence pour la décision et tester cette stratégie indépendamment. Botella DOI 10.1038/s41467-025-66625-8 non acquis (droits NC-ND et compatibilité projet non établis) ; Zenodo 21506163 inaccessible, droits non établis ; aucun accès aux données. Ni Nolio ni GoldenCheetah recriblés. Toutes cibles physiologiques, preuves de coaching et admission inchangées ; aucune autorisation de mise en service.