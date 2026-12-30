# Étape 84 — paires réelles de lactatémie vélo et 45 min TT (20/12/2026)

**Blocage d'acquisition résolu.** Le fichier source de Heuberger (2018), inaccessible à l'étape 63, a été récupéré par l'API/dépôt officiel sous licence confirmée. Pour la puissance à 4 mmol/L calculée par interpolation linéaire (W4), le report J−14→J11 a une MAE de 16,897 W (8/26 dans ±10), et la substitution directe W4 J−14 à la puissance moyenne d'un TT 45 min J−7 donne une MAE de 30,687 W (5/37 dans ±10). L'intervalle de prédiction interne de la seconde substitution couvre 24/26 réservés, mais son rayon de 53,603 W dépasse de beaucoup la marge préfixée de 10 W. **Aucune substitution individuelle supportée.**

## Source, licence, acquisition et gel
Heuberger et al. (2018), [article](https://doi.org/10.1371/journal.pone.0206846), [données version 1](https://doi.org/10.6084/m9.figshare.7240571.v1), [métadonnées DataCite](https://api.datacite.org/dois/10.6084/m9.figshare.7240571.v1) CC BY 4.0, et [API officielle Figshare](https://api.figshare.com/v2/articles/7240571). XLSX ID 13329071, 173152 octets, MD5 publié et observé `cee129313815629873e53cb626ef122f`, SHA256 `facf18d328c4f9e76af3d82d25b6c368a4b2788704327a5f06ff81024917a145`. Licence confirmée DataCite, champ licence Figshare API nul. Aucun autre fichier (formulaire d'exclusion) ni donnée sensible non nécessaire téléchargé.

Protocole antérieur [étape 63](historical-physiology-lactate-threshold-repeat-protocol.md) gel de3b191d60c674a1e7b9b08f6c5c75967967e071; [contrat d'acquisition et complément de calcul](historical-physiology-lactate-threshold-paired-acquisition-protocol.md) commits 980b753b1cfebff9998753ece364a7f2b5ec2275 et 6ba012c4133e1c16aeceeacba451713592bf9923. Gel avant lecture des valeurs individuelles/calcul des erreurs, constat agrégé de l'article et métadonnées connus. 49 hommes entraînés entrants adultes, 47 completers, cinq GXT +25 W chaque 5 min dès 175 W. 4312 lignes protocole et 14 vides; matrice inclut les valeurs absentes, 0 doublon ID/visite/activité/paramètre. Aucune valeur brute ou ID dans Git. Valeurs des huit méthodes de seuil non fournies; seules courbes lactate, deux TT et race dans le fichier, groupe placebo/intervention absent. Calculer uniquement W4 linéaire (principal) et W4 polynomial degré 3 (sensibilité analogue définition publiée, pas reproduction exacte de l'analyse d'origine ni LT2 physiologique). Ne pas confondre référence à concentration fixe et MLSS, FTP, CP, PMA ou VLamax.

### Admission et chronologie
Sur 49 dossiers source, GXT J−14 : 37 W4 admissibles (6 notes d'activité, 2 notes sur mesure numérique, 4 non encadrés); J11 : 35 admissibles (1 note d'activité, 8 notes sur mesure numérique, 2 moins de 4 échantillons, 3 non encadrés). Les deux méthodes calculables sur les mêmes courbes, 26 paires J−14→J11, 23 non appariables. Tests réalisés avant et après intervention/placebo (écart 25 jours, attribution absente), donc **changement temporel mixte, pas reproductibilité placebo**; ne pas déduire causalité ou bruit seul. TT1 J−7, 49/49 valeurs recevables, 37 appariées à W4 J−14 (avant intervention, chrono strict 7 jours). Le TT1 est une performance de laboratoire indépendante de session, résistance initiale fondée sur 80 % du maximum GXT1 et ensuite modulable par le participant; dépendance de protocole explicite. Ce n'est pas une mesure de MLSS/CP/FTP ni une décision coach indépendante. Les 26 et 37 paires partagent des athlètes, ne pas sommer en n indépendant.

## Erreurs individuelles sur paires réelles
Unités W. Biais = prédiction − référence. LOA descriptives et IC binomial exact de proportion dans ±10. LOAO = leave-one-athlete-out, référent moyen ou ajustement affine sur les autres paires de même cohorte (validation interne, pas centre indépendant; ne pas choisir la méthode a posteriori).
| W4 méthode | Cible | Estimateur | n | MAE | RMSE | Biais | LOA descriptives | Max abs | Dans ±10 (IC95 %) |
|---|---|---|---:|---:|---:|---:|---|---:|---|
| linear | TT1_Jminus7 | identity | 37 | 30,687 | 34,814 | 29,213 | -8,416 à 66,842 | 61,660 | 5/37 (4.5–28.8 %) |
| linear | TT1_Jminus7 | mean_LOAO | 37 | 20,422 | 27,342 | 0,000 | -54,330 à 54,330 | 66,754 | 14/37 (22.5–55.2 %) |
| linear | TT1_Jminus7 | affine_LOAO | 37 | 11,648 | 13,508 | -0,097 | -26,938 à 26,743 | 32,002 | 16/37 (27.1–60.5 %) |
| linear | W4_J11 | identity | 26 | 16,897 | 20,329 | -9,675 | -45,411 à 26,061 | 41,557 | 8/26 (14.3–51.8 %) |
| linear | W4_J11 | mean_LOAO | 26 | 28,403 | 35,305 | -0,000 | -70,568 à 70,568 | 74,303 | 5/26 (6.6–39.4 %) |
| linear | W4_J11 | affine_LOAO | 26 | 14,722 | 17,218 | 0,130 | -34,285 à 34,545 | 40,937 | 9/26 (17.2–55.7 %) |
| poly | TT1_Jminus7 | identity | 37 | 31,386 | 35,401 | 29,477 | -9,479 à 68,433 | 62,607 | 4/37 (3.0–25.4 %) |
| poly | TT1_Jminus7 | mean_LOAO | 37 | 20,422 | 27,342 | 0,000 | -54,330 à 54,330 | 66,754 | 14/37 (22.5–55.2 %) |
| poly | TT1_Jminus7 | affine_LOAO | 37 | 11,622 | 13,879 | -0,102 | -27,680 à 27,476 | 33,707 | 18/37 (31.9–65.6 %) |
| poly | W4_J11 | identity | 26 | 17,257 | 21,468 | -9,471 | -47,981 à 29,040 | 53,913 | 10/26 (20.2–59.4 %) |
| poly | W4_J11 | mean_LOAO | 26 | 27,069 | 34,168 | -0,000 | -68,296 à 68,296 | 69,731 | 6/26 (9.0–43.6 %) |
| poly | W4_J11 | affine_LOAO | 26 | 14,944 | 17,721 | 0,124 | -35,297 à 35,545 | 38,568 | 10/26 (20.2–59.4 %) |

**Critère de tri préfixé** : identité MAE ≤10 W et strictement inférieure moyenne LOAO. A : l'identité fait mieux que la moyenne mais MAE >10 pour les deux méthodes. B : l'identité échoue les deux critères. L'affine LOAO ne satisfait pas non plus MAE ≤10, et son intervalle n'a pas été calibré. Ce n'est pas la validation d'un modèle stable.

### Intervalle prédictif nominal 90 % — identité uniquement
16/49 IDs avant exclusions affectés à calibration par hachage fixé, 33 réservés. Aucun remplacement après refus. Calibrer rayon au quantile score absolu préenregistré. 
| Méthode | Cible | Cal/test admissibles | MAE réservés | Dans ±10 réservés | Rayon | Largeur | Couverture réservés (IC95 %) |
|---|---|---|---:|---|---:|---:|---|
| linear | TT1_Jminus7 | 11/26 | 30,753 | 5/26 | 53,603 | 107,207 | 24/26 (74.9–99.1 %) |
| linear | W4_J11 | 6/20 | 17,017 | 4/20 | non calculable | — | — |
| poly | TT1_Jminus7 | 11/26 | 31,982 | 3/26 | 51,919 | 103,838 | 24/26 (74.9–99.1 %) |
| poly | W4_J11 | 6/20 | 16,617 | 7/20 | non calculable | — | — |

A : 6 calibrations seulement, intervalle à 90 % non calculable, couverture inconnue. B : 24/26 (92,3 %, IC95 % 74,9–99,1 %) mais rayon 53,603/51,919 W, largeur >103 W; échec du critère de largeur ≤20 W. Couverture observée et précision individuelle ne sont pas synonymes. Ce résultat intra-centre et même protocole ne constitue pas un intervalle transférable à Nolio, à d'autres disciplines ou populations.

## Reproduction
[Runner Python isolé](../research/historical-physiology/lactate_threshold_paired.py), commit db8256d587fe26306981a5837ff27d8089cf7c85. Versions Python / NumPy / SciPy / openpyxl : 3.12.16 2.3.5 1.17.0 3.1.5. Télécharger depuis URL officielle https://ndownloader.figshare.com/files/13329071, valider SHA256 et exécuter `python research/historical-physiology/lactate_threshold_paired.py /chemin/prive/threshold.xlsx`. Deux exécutions identiques octet pour octet ; compilation Python réussie. SHA256 du JSON agrégé `24c58baff0dd528051ab02949ea5766682ecfaf7fcb061313daf6458e9df062f`. Tests sur source réelle, pas fixtures, aucun résultat individuel exporté. 

## Effet coach / limites
Ne pas traiter un seuil W4 historique comme mesure actuelle ou puissance soutenable 45 minutes, même avant traitement et à une semaine. Ne pas traiter 45 min TT comme MLSS/CP/FTP ou comme TTE à charge fixe. Pas de nouvelle règle de zones, d'expiration ou de testing automatique, ni de hiérarchie. Les huit méthodes d'origine et la reproductibilité pure placebo restent non scorées, absence de groupes et de VO2/avis juges dans ce fichier; aucune validation VLamax sprint/lactate ou historique libre. Suite : poursuivre acquisition compatible sprint/lactate longitudinale et transfert affine vélo (Trinity official archive à nouveau HTTP 403 durant cette passe, pas de réanalyse), maintenir revue indépendante et candidature verrouillées. Stable, Compass, Brief IA, IA/DET et Nolio inchangés.