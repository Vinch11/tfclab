# Étape 90 — G-Index : contraste court/long et prédiction à 12 semaines, vélo

**Résultat négatif sur l'apport incrémental préspécifié.** Sur 24 cyclistes adultes entraînés du même centre, le ratio mécanique Wpeak/Wmax n'améliore pas la prédiction de Wmax post par rapport à Wmax pré seul. Aucun G-Index ni Goal Fit admis, aucune prescription.

## Protocole, population et provenance

[Protocole gelé](historical-physiology-g-index-temporal-protocol.md), commit `a99577e54f9bb965ca04ea9b16c2a13c9d1359c3`, avant consultation des valeurs individuelles nouvelles, et [runner](../research/historical-physiology/g_index_temporal.py), commit `056f5edf241757531b0fbd742173e4514f3d9212`, avant évaluation. [Hyttel et al., 2022](https://doi.org/10.3389/fspor.2022.1027787) ; [fichiers primaires v1](https://doi.org/10.6084/m9.figshare.22102322.v1), licence CC BY 4.0 confirmée dans Readme. Site Aalborg; 30 entrants, 24 hommes entraînés compléteurs (12 contrôle, 12 intervention, allocation non aléatoire), 24/24 dossiers communs, zéro valeur manquante dans les quatre colonnes admises. Cohorte de l'étape 81 réutilisée pour une question **nouvelle**, non validation externe de celle-ci ; résultats agrégés de persistance Wmax déjà connus. Aucun nouvel ajustement des critères après calcul.

- Wpeak : maximum sur 0,5 s dans sprint assis isocinétique 7 s (80 rpm), pas puissance moyenne 7 s.
- Wmax : puissance terminale de rampe (paliers 25 W/min) après sprint et 70 min à 170 W, pas PMA fraîche, CP/FTP, ni mesure indépendante de durabilité.
- R = Wpeak/Wmax, contraste relatif de ce protocole et de cette population, **pas** APR, VLamax, débit ou proportion glycolytique. Les deux efforts diffèrent mais partagent contexte et charge préalable.
- Prédicteurs pré, cibles post à 12 semaines. LOAO imbriqué : un athlète complet réservé, 23 autres pour l'ajustement, 22 dans chaque fit interne jackknife+. Les autres sujets' post entrent comme cibles d'apprentissage; il ne s'agit pas d'une séparation calendaire de toute la cohorte ni d'un transfert sur centre extérieur. Aucun effet de groupe estimé ni utilisé.

## Résultats agrégés, cible principale Wmax post (W)

Erreurs prédiction moins mesure; limites d'accord descriptives = biais ±1,96 écart-type des erreurs. Intervalles individuels jackknife+ (alpha 0,05, rangs finis), couverture empirique de 24 sujets et largeur totale, non intervalle externe calibré.

| Modèle gelé | MAE | RMSE | Biais | LOA descriptives | Max abs. | ±25 W | Couverture | Largeur médiane / max |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| I : Wmax pré, report | 21,453 | 30,963 | −15,363 | −69,19 / 38,46 | 79,00 | 18/24 | 24/24 | 158,00 / 158,00 |
| B : Wmax pré, affine | 19,082 | 24,926 | −0,465 | −50,36 / 49,43 | 58,91 | 18/24 | 23/24 | 119,40 / 126,13 |
| R : ratio seul, affine | 28,072 | 34,680 | −1,028 | −70,43 / 68,38 | 70,73 | 14/24 | 23/24 | 146,04 / 166,44 |
| **M : Wmax pré + ratio** | **19,489** | **25,505** | −0,787 | −51,83 / 50,25 | 56,57 | **16/24** | **23/24** | **113,83 / 140,07** |
| A : Wmax pré + Wpeak pré | 19,681 | 25,806 | −0,635 | −52,29 / 51,02 | 57,41 | 17/24 | 23/24 | 115,91 / 138,15 |

M−B = +0,407 W d'erreur MAE (gain −2,13 %). Pour M, 8/24 hors ±25 W ; fraction 66,7 % (IC95 % exact descriptif 44,68–84,37 %). Couverture 95,83 % (IC95 % exact descriptif 78,88–99,89 %); la largeur est trop grande. Sous échangeabilité le jackknife+ alpha 0,05 offre une borne marginale théorique de 90 %, pas une garantie individuelle ou ici externe. Les folds d'apprentissage se recoupent, le mélange des deux groupes peut rompre l'échangeabilité ; les IC binomiaux ne sont présentés que comme description, sans inférence confirmatoire.

| Critère gelé pour M | Constat | Tri |
|---|---|---|
| n ≥20 | 24 | satisfait |
| MAE ≤12,5 W | 19,489 | échoue |
| Gain absolu ≥2,5 W | −0,407 | échoue |
| Gain relatif ≥10 % | −2,13 % | échoue |
| Meilleur que report | 19,489 vs 21,453 | satisfait |
| ≥90 % dans ±25 W | 16/24 | échoue |
| Couverture ≥90 % | 23/24 | satisfait |
| Largeur médiane ≤50 W | 113,83 | échoue |

**5/8 critères échouent, dont les deux critères d'apport incrémental.** Les marges sont des critères de tri justifiés dans le protocole, pas des normes physiologiques ni cliniques.

## Secondaire Wpeak post (W), même population

| Modèle (ancre Wpeak pré) | MAE | RMSE | Biais | LOA descriptives | Max abs. | Couverture | Largeur médiane / max |
|---|---:|---:|---:|---|---:|---:|---:|
| I : report | 61,917 | 79,535 | −0,917 | −160,15 / 158,31 | 217,00 | 23/24 | 434,00 / 434,00 |
| B : affine | 60,991 | 79,349 | 0,185 | −158,68 / 159,05 | 204,54 | 23/24 | 411,23 / 475,02 |
| R : ratio seul | 64,583 | 91,820 | −0,616 | −184,45 / 183,22 | 307,94 | 23/24 | 616,37 / 626,43 |
| M : ancre + ratio | 63,923 | 85,936 | −1,903 | −173,92 / 170,11 | 252,19 | 23/24 | 505,41 / 573,21 |
| A : ancre + Wmax pré | 64,021 | 84,298 | −1,198 | −169,96 / 167,56 | 236,05 | 23/24 | 472,66 / 528,72 |

Aucun seuil d'admission secondaire ni sélection sur ces résultats. Le ratio contient déjà Wpeak et Wmax : représentation alternative, aucune preuve indépendante ajoutée par construction. Pour le report de R pré vers R post : MAE 0,22785 (sans unité), RMSE 0,31735, biais +0,11667, LOA −0,47423 / 0,70756, max 0,75907, erreur relative absolue moyenne 9,17 %. 53/276 paires d'ordre inversées (19,20 %), 223 concordantes, zéro égalité. Ces paires ne sont pas indépendantes et les variations sur 12 semaines mêlent adaptation et erreur de mesure ; ce n'est pas une ICC ni une étude test-retest de reproductibilité.

## Reproduction et intégrité

Licence et empreintes des fichiers originaux contrôlées :
- `Results.xlsx` SHA256 `8368bab49bc025e88b57082cbfe457bfc5acc960a73b37cb1f524c96f9225813`
- `Readme.txt` SHA256 `4671e9b99316a17df9484d8c3c4f3dce69848fccc6a4aac95b7c082f346d7810`

Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Depuis un environnement isolé et un dossier hors Git contenant les deux fichiers autorisés :
```sh
python -m py_compile research/historical-physiology/g_index_temporal.py
python research/historical-physiology/g_index_temporal.py /chemin/prive/Results.xlsx /chemin/prive/Readme.txt > /chemin/prive/result.json
python research/historical-physiology/g_index_temporal.py /chemin/prive/Results.xlsx /chemin/prive/Readme.txt > /chemin/prive/result2.json
cmp /chemin/prive/result.json /chemin/prive/result2.json
sha256sum /chemin/prive/result.json
```
Compilation et deux exécutions réelles réussies, comparaison octet à octet identique, SHA256 sortie `8cc3ebaf1286044b125eca99d7218adff376f3a31959eb21f34284aca3d7c72f`. Sortie agrégée, aucune valeur par sujet/ID dans Git. Aucun test logiciel n'est invoqué comme preuve physiologique.

## Limites, prochaines décisions

Le contraste testé n'est ni un indice G-Index général ni Goal Fit : pas de réserve APR réelle, de VLamax, de liste d'activités libres antérieures, de performance de compétition, de cible chronométrique ou d'avis de coach indépendant. Aucun rang/score 0–100, aucun changement de plan. Ne pas recalibrer ce ratio sur ces 24 cas pour tenter de passer les critères. Conserver les deux observations et leurs conditions séparément. La recherche d'un gain incrémental pour un autre sport/protocole/population reste ouverte ; les conclusions ne s'étendent pas à un vrai APR ou ASR.

Acquisition parallèle : McGregor, [Abertay](https://doi.org/10.57995/3dw0-d534), CC BY 4.0, piste de mesures Wingate, rampe et TT 15 min ; accès au fichier 403 dans cette exécution, aucune paire confirmée. Gintoro, [Zenodo](https://doi.org/10.5281/zenodo.19393810), CC BY 4.0, métadonnées 100 échantillons agrégés issus de 16 coureurs, fichier non acquis (403), chronologie individuelle non vérifiée. Aucune de ces pistes n'est comptée comme donnée acquise ou preuve. Chercher des données de sprint/ASR/APR avec référence de performance distincte et ultérieure, pas des agrégats. VLamax longitudinale indépendante et revue humaine aveugle toujours ouvertes. Le Brief local ne reçoit aucune nouvelle hypothèse prescriptive. Aucun accès Nolio, contact, transfert, fusion, activation ou déploiement.
