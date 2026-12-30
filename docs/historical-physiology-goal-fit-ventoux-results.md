# Étape 89 — Goal Fit vélo : première évaluation prospective rétrospective sur course réelle

**Verdict : pas de modèle admissible.** Sur 10 cyclistes réservés, ajouter le repère lactate W4 à un test 45 min préalable n'améliore pas la prédiction de puissance moyenne en course (MAE 24,380 W vs 23,123 W, dégradation de 5,44 %). W4 seul a MAE 16,328 W, sans atteindre 10 W et sans intervalle calibrable; ne pas le sélectionner sur ce jeu. Ce résultat est descriptif : le minimum gelé pour calibration a échoué avant analyse. L'objectif est la puissance effectivement enregistrée à Mont Ventoux, pas un chrono, une adéquation globale, une prescription ni une mesure métabolique.

## Protocole et admission
[Protocole](historical-physiology-goal-fit-ventoux-protocol.md), commit e5fe788e726fa64ba514bf01791dac21fbf9ae3a avant toute lecture de la cible individuelle et calcul d'erreurs. Après constat de l'effectif (15/4/10) et arrêt du premier runner sans ajustement, complément descriptif gel 34400000f91a3ed4fcbe4666d4fe18ca3b55566a avant fit. Même partitions, mêmes conditions, aucun remplacement ni réajustement sur test. Code gelé 53ffab508b10cb7452b03773a4aa3aa0adbcc723. Les chiffres ci-dessous ne satisfont pas le gate primaire; ne pas promouvoir un résultat secondaire.

Source : [Heuberger et al. 2018](https://doi.org/10.1371/journal.pone.0206846), [XLSX v1 CC BY 4.0](https://doi.org/10.6084/m9.figshare.7240571.v1), téléchargement https://ndownloader.figshare.com/files/13329071, SHA256 facf18d328c4f9e76af3d82d25b6c368a4b2788704327a5f06ff81024917a145. Hommes cyclistes entraînés adultes, effort de course après une étape collective de 110 km; mélange intervention/placebo sans groupe fourni dans l'archive. Prédicteurs J-14 lactate à concentration fixe (W4 linéaire étape 84) et J-7 TT 45 min, séparés de la course J62, qui fournit puissance moyenne Pioneer. Source W4 n'est ni MLSS, ni LT2, ni CP/FTP. TT1 n'est ni CP ni PMA. Les conditions course et TT diffèrent; aucune mesure directe de durabilité. Le résultat de course n'est pas le chrono ou la performance maximale possible.

| Admission | n |
|---|---:|
| Entrants source | 49 |
| TT1 / W4 / TT2 / course valides | 49 / 37 / 45 / 37 |
| Exclusions course | 7 manquantes/non positives, 5 notes source |
| Exclusions W4 | 6 notes activité, 4 non encadrées, 2 notes mesure |
| Exclusions TT2 | 4 notes source |
| Paires complètes TT1-W4-course | 29/49 |
| Partitions gelées avant exclusions | 23 / 13 / 13 |
| Paires complètes train/cal/test | 15 / 4 / 10 |

Cal <9 : pas d'intervalle conforme au protocole pour aucun modèle; aucun ré-échantillonnage. Test isolé par athlète, temporalité des données respectée, pas de centre indépendant ni reproduction de course. Les personnes exclues, les 7 valeurs de course manquantes/non positives et les notes rendent l'extrapolation à l'ensemble des concurrents injustifiée.

## Erreur individuelle réservée (analyse descriptive, n=10)
Toutes erreurs prédiction moins cible, en W; mêmes 10 paires dans les quatre lignes, IC exacts de proportion dans ±10 W. Les trois affines entraînés uniquement sur 15 athlètes.

| Modèle | MAE | RMSE | Biais | LOA descriptives | Max abs | ±10 W (IC95 %) |
|---|---:|---:|---:|---|---:|---|
| TT1 identité | 23,038 | 26,331 | -3,274 | -57,25 à 50,70 | 43,90 | 3/10 (6,67–65,25 %) |
| TT1 affine (B1) | 23,123 | 26,433 | +1,577 | -52,94 à 56,09 | 42,52 | 2/10 (2,52–55,61 %) |
| W4 affine (B2) | 16,328 | 20,794 | -1,619 | -44,45 à 41,21 | 42,87 | 3/10 (6,67–65,25 %) |
| TT1+W4 affine (M1) | 24,380 | 27,753 | +2,295 | -54,85 à 59,44 | 44,70 | 1/10 (0,25–44,50 %) |

Gain M1 vs B1 -1,257 W (-5,44 %). Les erreurs ponctuelles ne répondent pas aux objectifs exploratoires gelés et le gate primaire est non admissible : la couverture et largeur sont inconnues. L'ajout d'une courbe lactate à une observation de performance n'a pas apporté de gain à ce modèle sur ces cas; **ne pas en déduire que les seuils sont inutiles**. Ni poids des indices ni choix du meilleur modèle d'après ce test.

Contraste secondaire prévu, 9 personnes réservées avec TT2 J46 : MAE TT1 identité 21,492 W, TT1 affine 20,968 W, TT1+W4 22,122 W; TT2 identité 19,314 W (3/9 dans ±10 W), horizon plus rapproché, intervention mélangée, pas d'inférence causale d'ancienneté. Les 9 sont inclus dans les 10, pas un effectif indépendant.

## Reproduction et isolation
Runner de recherche [goal_fit_ventoux.py](../research/historical-physiology/goal_fit_ventoux.py) réutilisant le parseur étape 84. `python research/historical-physiology/goal_fit_ventoux.py /chemin/prive/threshold.xlsx`. NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Compilation réussie et deux exécutions réelles identiques, SHA256 JSON agrégé 2cbd8212253d09c34993ec95519da1cbf89cf10d37f8941dc20f6c01c11be39f. Aucun ID, mesure brute ou modèle de production commité. Pas de connexion Nolio/IA externe, ni changement d'app, ni déploiement. Seuls documents/prototype isolé dans la branche PR #595. Pas un test complet d'isolation serveur.

## D'autres voies G-Index/Goal Fit
- Valencia, [Mendeley CC BY 4.0](https://doi.org/10.17632/fbtbc38fhr.1), 8 261 paires semi→marathon à six semaines annoncées (2022/2023); métadonnées DataCite vérifiées, fichier indisponible (HTTP 403 site/API publique). L'article sélectionne selon résultat marathon (semi plus rapide en allure); pour une validation future, ne pas exclure selon cette issue, vérifier toutes les données d'origine et séparation des personnes entre années sans réidentification. Aucun calcul individuel effectué.
- Ferguson, [S2 XLSX PLOS CC BY](https://doi.org/10.1371/journal.pone.0280658.s002), fichier acquis (SHA256 a50968c686324dacc8bff2cc42c0519658bf454fc3b450095fe25a4f69bf6421). Contrôle structure seulement : 76 lignes non vides avec identifiant, 50 adultes libellés Sprinter, aucun groupe endurance dans cette feuille; MMP 1 s à 2 min sans chronologie d'effort ni PMA; colonne Name non exportée, mineurs non utilisés. Impossible de valider classification sprint–endurance ou APR/G-Index à partir de cette seule pièce; pas de fit ni résultat de performance. Pas de tentative de réidentification.
- Wilkins, [Dataverse](https://doi.org/10.7910/DVN/G2U1HL) 3MT et TT 40 km, accès API HTTP 403, aucun fichier reçu. Pas de contournement ni de contact.
- Prochaine action directe : acquérir jeu licencié de paires antérieures court/long et performance ultérieure mesurée, suffisamment de groupes pour split; dissocier adéquation mécanique et ambition chrono, test incrémental vs ancrages seuls. Conserver le verrou VLamax longitudinale et revue indépendante, pas de nouveau score/poids/rang dans Compass ou Brief avant preuve.