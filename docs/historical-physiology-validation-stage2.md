# TFCL — étape 2 : données scientifiques individuelles, robustesse et provenance

**NO-GO production, 17/12/2026.** Aucune évolution du code actif ni modification des bilans, agendas ou plans. Cette étape utilise des références publiques sur un protocole CAP, une simulation numérique du modèle vélo existant et un inventaire d'archives Nolio; ne confondre aucune de ces étapes avec une validation physiologique de TFCL.

## 1. Premier jeu de références individuelles externes analysé

Source (CC BY 4.0) : Quittmann, O. J.; Abel, T.; Appelhans, D.; Strüder, H. K. (2019), *Data for: Evaluation of a sport-specific field test to determine maximal lactate accumulation rate and sprint performance parameters in running*, Mendeley Data, V1, DOI [10.17632/ftrbvh82f6.1](https://doi.org/10.17632/ftrbvh82f6.1), associé à Quittmann et al. (2020) J Sci Med Sport, 10.1016/j.jsams.2019.08.013, PMID 31477377. Fichier téléchargé et contrôlé (SHA256 indiqué au protocole). 16 participants, 3 répétitions d'un sprint de 100 m, 5 femmes et 11 hommes d'après l'article, mesures de lactate et sprint photoélectrique/laser. La cible VLamax est une **référence calculée à partir du lactate sanguin**, pas une mesure du flux glycolytique musculaire. Aucun export individuel du jeu dans Git.

Analyse figée avant statistiques : commit f8ffbea141fe35b993a0eb0b31412f16d7085e33. Le schéma et deux lignes ont été consultés avant le gel. T1 exclu (familiarisation); prédicteurs uniquement T2, cible T3, validation croisée leave-one-athlete-out, chaque sportif absent de son pli d'ajustement. 16/16 inclus. Aucune sélection de variables ou hyperparamètres après résultats.

### Résultats — VLamax prédite sans lactate (mmol/L/s)

| Cible calculée | Modèle | MAE | RMSE | Biais | Bornes descriptives biais ±1,96 SD |
|---|---|---:|---:|---:|---:|
| Primaire (interpolation) | mean | 0.147 | 0.186 | 0.000 | -0.376 ; 0.376 |
| Primaire (interpolation) | linear | 0.106 | 0.129 | 0.004 | -0.256 ; 0.265 |
| Primaire (interpolation) | ridge | 0.106 | 0.130 | 0.004 | -0.259 ; 0.267 |
| Alternative (baisse puissance) | mean | 0.161 | 0.208 | -0.000 | -0.421 ; 0.421 |
| Alternative (baisse puissance) | linear | 0.121 | 0.140 | 0.004 | -0.280 ; 0.288 |
| Alternative (baisse puissance) | ridge | 0.124 | 0.142 | 0.005 | -0.282 ; 0.291 |

La vitesse moyenne sur 100m réduit la MAE de 0,147 à 0,106 mmol/L/s (~28 % relatif). Ajouter vitesse maximale et finale (ridge, pénalité fixée) ne démontre pas d'amélioration substantielle. Le modèle parcimonieux est une piste de recherche; les bornes d'erreur ~−0,256 à +0,265 restent trop larges pour prétendre classer précisément tous les athlètes. Le plus grand écart absolu observé dans le modèle principal est 0,280. Ces bornes descriptives sur erreurs LOAO, issues de 16 sportifs et de plis dépendants, ne sont **pas un intervalle individuel validé ni une garantie de couverture**. Le chronométrage contribue également au dénominateur de certaines références lactate; le décalage T2→T3 évite l'utilisation directe de la même valeur de test mais n'élimine pas le couplage lié au protocole. VO2max, CP/CS, sessions libres, FC et économie ne sont pas présentes dans ce jeu; donc impossible de tester le moteur historique complet ou de transférer les coefficients à 15 s, GPS, vélo ou Nolio.

### Répétabilité de la référence elle-même T3 − T2

| Méthode | n | Écart absolu moyen | Erreur typique | Biais | Bornes descriptives |
|---|---:|---:|---:|---:|---:|
| Interpolation | 16 | 0.039 | 0.035 | -0.014 | -0.111 ; 0.084 |
| Baisse puissance | 16 | 0.056 | 0.056 | -0.016 | -0.170 ; 0.138 |

Même avec lactate, la variabilité n'est pas nulle. L'erreur typique de la référence principale ~0,035 mmol/L/s ne correspond ni à l'erreur relative du modèle ni à une tolérance universelle de coaching. À T3, alternative moins primaire : biais 0,011, MAE 0,038 et limites descriptives −0,144 à +0,166. Les méthodes ne sont pas simplement interchangeables. Ces résultats indiquent de préserver le test lactate comme référence prioritaire et de ne jamais prétendre à une précision au centième à partir de la seule vitesse.

## 2. Jeu de référence vélo indépendant identifié, non analysé
Porter & Langley (2025), Eur J Sport Sci, DOI 10.1002/ejsc.12242, PMID 40017007; jeu public DOI [10.24339/4bd8b419-8a64-4975-b394-6dc17b990255](https://doi.org/10.24339/4bd8b419-8a64-4975-b394-6dc17b990255), licence CC BY. Le catalogue liste NIRS_Data_Analysis_2.0_ParticipantData.csv et NIRS_Data_Analysis_2.0_nirs.csv. Téléchargement non abouti dans cet environnement; aucun calcul individuel ni revendication de calibration vélo en découlant. L'article rapporte 13 hommes, trois sprints 10/15/30s, VLamax moyenne respectivement 0,83/0,67/0,43 mmol/L/s. Le résultat illustre que la durée du sprint change la définition opérationnelle du taux. Ne pas regrouper les durées, ne pas transférer la calibration CAP. Sablain et al. 2025 (10.1007/s00421-025-05751-z) signalent également des limites d'accord allant de −39 à +29 W entre leur MLSS calculé et LT2 expert (deux critères distincts). Ne pas assimiler précision de groupe et accord individuel.

## 3. Audit du véritable ajustement conjoint vélo TFCL
Code audité à e3303245c0339800934acf2b76d34dbb18991f85 : `src/lib/v2/maderInverseFitJoint.ts`, `maderMetabolicModel.ts`, `inscydPoffe2024Sensitivity.ts` et dépendance `runningEconomyModel.ts`. Modules exacts copiés localement, seuls suffixes d'import .ts explicités pour Node v24. Rejeu du module réel, profil entièrement synthétique de 72 kg, VO2max 55 ml/kg/min, VLamax 0,45, rendement 0,23, P30=576 W, P60≈442 W, P300≈281 W, FTP=246 W, généré par les équations du modèle. La récupération exacte de valeurs générées par soi-même est un test logiciel et non une validation de la physiologie. Variation simulée de rendement et d'entrées : 

| Cas | VLamax | VO2max | RMSE % sur puissances | Convergence | Qualité renvoyée |
|---|---:|---:|---:|---|---|
| efficiency 0.2 | 0.455 | 61.6 | 0.50 | oui | lab |
| efficiency 0.23 | 0.450 | 55.0 | 0.00 | oui | lab |
| efficiency 0.26 | 0.440 | 50.0 | 0.51 | oui | lab |
| p30s_w x0.95 | 0.420 | 54.6 | 1.59 | oui | lab |
| p30s_w x1.05 | 0.475 | 55.4 | 1.41 | oui | lab |
| p60s_w x0.95 | 0.425 | 54.4 | 2.02 | oui | lab |
| p60s_w x1.05 | 0.465 | 55.6 | 1.98 | oui | lab |
| map5min_w x0.95 | 0.455 | 54.2 | 2.04 | oui | lab |
| map5min_w x1.05 | 0.445 | 55.8 | 1.93 | oui | lab |
| ftp x0.95 | 0.465 | 54.0 | 1.56 | oui | lab |
| ftp x1.05 | 0.435 | 55.8 | 1.49 | oui | lab |
| TTE 20 min | 0.450 | 55.0 | 0.00 | non | lab |
| TTE 60 min | 0.450 | 55.0 | 0.00 | oui | lab |

Avec des puissances identiques, modifier l'hypothèse de rendement dans les trois scénarios fait varier la VO2max entre 50 et 61,6 malgré des RMSE ≤0,51 %. La VLamax est relativement stable dans cet exemple parce qu'elle est imposée par les heuristiques W' et Pmax, pas parce que la réalité glycolytique a été mesurée. Perturber P30 de ±5 % donne 0,420–0,475; pas une plage probabiliste. Les résultats renvoient tous la qualité `lab`, même pour un cas non convergent TTE20. Le code fixe les confidences VO2max/VLamax à 0,9 avant propagation, sans référence lactate ou gaz. Ce n'est pas une mesure ni une validation INSCYD; aucune vérification du rendu UI actuel dans cet audit. Le TTE n'entre pas dans la fonction de coût malgré le commentaire; seul un booléen de convergence est modifié par seuil 25 min. Le guard `canRunMaderJointFit` accepte Infinity, P30 inférieur à P60 et rendement 0; à bloquer explicitement dans toute future architecture. Les bornes de recherche VO2 et VLamax ne sont pas une preuve d'identifiabilité; P300 n'est pas MAP mesurée, FTP/MLSS/CP ne sont pas identiques par définition, W' ne mesure pas directement le débit glycolytique.

## 4. Provenance des données historiques internes
- `scripts/generateSyntheticCohort.ts` produit 500 profils synthétiques CAP avec relation imposée entre ratio seuil/VMA, sprint, TTE et VLamax; sa colonne porte le nom `vlamaxMeasured` par compatibilité. Ces valeurs sont à exclure des labels physiologiques; utiles pour tests de cohérence/simulation seulement. 
- Les référentiels JSON CAP et vélo comportent chacun 40 lignes et indiquent `Two For Coaching Lab Internal Dataset` sans provenance individuelle/protocole visible dans l'en-tête et le schéma de ligne; provenance non vérifiée, ne pas les déclarer fausses ni les admettre comme observations.
- `extract-literature-cohort/index.ts` peut construire des moyennes de groupes à partir de connaissances d'un LLM; `auto-extract-recent-literature/index.ts` prévoit recherche web et extraction IA. Les instructions interdisent l'invention, mais ne garantissent pas la vérification des chiffres par source primaire ni une donnée individuelle. Utiliser uniquement pour orienter la recherche; revue par DOI/table/figure/méthode obligatoire. Moyennes de cohortes vérifiées utiles comme repères, jamais labels individuels.
- Le test `calibrateVLamaxFromMLSS.test.ts` précise que ses bornes reflètent la sortie mathématique et non la référence labo de profils-types. La provenance du panel N=44 annoncé et l'existence de preuves individuelles dans Supabase restent à établir; aucune requête Supabase de production ni audit des lignes de la base ici.
- Le nouveau prototype `referenceAdmission.mjs` refuse les sources agrégées, synthétiques, issues de modèles, de montres, de l'IA et opaques; exige source individuelle revue, protocole, sport, unité, trace localisée, méthode t_alac, pic/lactate pré, formule documentée arrondie, identité vérifiée pour partition indépendante. Il est volontairement hors circuit et ne certifie pas la véracité d'une attestation. Les cas limites, contrôle de dates, journal d'audit et revue humaine restent à compléter avant toute intégration.

## 5. Extension rétrospective Nolio (données non labellisées)
Protocole avant lecture cf96d0a26e1d6ddd1810fe59c97f7d229251059f. Période 01/01/2025–17/09/2026, 14 athlètes accessibles + coach. 45/45 requêtes réussies après limitation temporaire respectée, 208 records retournés (27 requêtes non vides, 14 comptes distincts avec ≥1 résultat sur les variantes étudiées). 

| Sport | Requêtes | ≥1 record | 10/15/30/60 s : comptes | 3/7/12 min complètes | 3 séances distinctes | 20/60 min complètes |
|---|---:|---:|---:|---:|---:|---:|
| CAP | 15/15 | 14 | 0 / 0 / 14 / 14 | 14 | 3 | 14 |
| Route | 15/15 | 6 | 6 / 6 / 6 / 6 | 5 | 0 | 5 |
| HT | 15/15 | 7 | 7 / 7 / 7 / 7 | 7 | 1 | 6 |

Aucun record PAR 10/15s même sur cette période étendue. Un seul titre parmi les records faisait référence au lactate (séance de type lactate shuttle, pas de mesure lactate explicite dans le debrief vérifié); ceci ne prouve pas l'absence de bilans labo ailleurs. Les séries temporelles dédiées / tours et la qualité du capteur restent nécessaires pour obtenir les sprints en CAP. Des efforts vieux de 1–2 ans ne sont pas une référence de forme actuelle et ne couvrent pas toute la carrière, ni toutes les séances ou sports. Les trois records critiques peuvent provenir d'une seule sortie; même trois sorties ne prouvent pas la maximalité. Inventaire de disponibilité uniquement, sans reclassification individuelle.

## 6. Prochaine décision de recherche (sans modification app)
- Étendre la recherche de données publiques vélo compatibles avec la durée protocolaire, obtenir les séries de puissance (et si possible lactate, VO2) permettant une comparaison à notre approche conjointe. Geler méthode avant lecture; ne pas mélanger périodes ou protocoles.
- Construire le registre de référence vérifié, effectuer contrôle manuel par source primaire. Demander les bilans existants si le coach en dispose, et recueillir deux références sport-spécifiques en pilote volontaire avec professionnel qualifié et aptitude. L'accès historique seul ne fournit pas de labels.
- Comparer sur une cohorte indépendante du jeu Quittmann : baseline, estimateur sprint parcimonieux et modèle multivarié historique. Définir tolérances de décision avant évaluation, mesurer MAE/biais/accord, répétabilité, largeur/couverture des intervalles et refus. Démontrer l'apport FC/puissance/vitesse par ablation avant de rendre un paramètre prescriptif. Aucun modèle de ce rapport ne peut décider du premier limiteur, des zones ou du plan.
- En absence d'historique admissible : testing TFCL adapté obligatoire; conserver le statut inconnu pour dimensions non validées et demander le contrôle ciblé plutôt que fabriquer un classement. Aucune fusion, publication ou activation sans dossier scientifique et accord explicite de Vince.

Reproduction : `python research/historical-physiology/external_running_pilot.py <original XLSX>`; dépendances numpy/openpyxl; `python -m unittest discover -s research/historical-physiology -p test_external_running_pilot.py -v` (4 tests OK); `node research/historical-physiology/jointFitSensitivityAudit.mjs <copies sources>`; `node --test research/historical-physiology/referenceAdmission.test.mjs` (5 tests OK). Logiciel ≠ validation physiologique. Données individuelles Nolio et données publiques brutes non stockées dans le dépôt TFCL.
