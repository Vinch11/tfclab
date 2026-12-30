# Goal Fit CAP 5 km — deux nouvelles cohortes, ancrages historiques et coût oxygène (20/12/2026)

**Résultat négatif sur l'apport incrémental. Aucun droit de prescription, aucune candidature.** Deux sources individuelles externes licites acquises et analyses sur athlètes réservés. Au total 35+30 paires exploitables par les règles gelées, mais la seconde source présente un conflit d'effectif avec l'article. Ne pas traiter les 65 comme une cohorte homogène ni comme une validation indépendante d'un même modèle.

[Protocole avant évaluation](historical-physiology-5km-anchor-economy-protocol.md), commit `ca4c3331d46e26c44178bf295519d38b32cf54b6`. Runner exact `research/historical-physiology/goal_fit_5km_anchor.py`, gel `0c20ca34216e02eb01910498ab1f013a76ecbfcf`. Aucune réestimation sur les résultats réservés, tous les résultats gelés rapportés. Les seuils restent des critères de tri de recherche, non des normes TFCL ou des critères de candidature modifiés.

## A — Le second 5 km antérieur aide-t-il à prévoir le 5 km suivant ?

Ueberschlag et al. (2016), [article](https://doi.org/10.1371/journal.pone.0160559), [S1 Data SAV](https://doi.org/10.1371/journal.pone.0160559.s002), [correction](https://doi.org/10.1371/journal.pone.0241520), CC BY. 38 sujets adultes, deux séances baseline à ~7 jours d'écart, piste à Louisville, suivi ~90 jours ultérieurement, intervention mélangée placebo/supplément, non étudiée ici. 38/38 doubles baselines positives et plausibles, 35/38 paires complètes selon protocole (3 absences de chrono final). Aucun marqueur biologique, caractéristique personnelle ou groupe utilisé. Les prédictions sont des reports, sans ajustement, et les rayons empiriques proviennent exclusivement des athlètes autres que le sujet réservé.

| Report de chrono | MAE s | RMSE s | Biais s | LoA s | Médiane erreur abs. s | ±45 s | Couverture nominale 90% | Largeur médiane s |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| Premier (baseline) | 26,966 | 35,247 | 15,137 | −48,16 à 78,44 | 20,0 | 27/35 | 32/35 | 126 |
| Moyenne des deux (primaire) | 27,023 | 34,316 | 13,794 | −48,69 à 76,28 | 18,5 | 28/35 | 32/35 | 127 |
| Dernier (secondaire) | 28,280 | 35,215 | 12,451 | −53,05 à 77,96 | 22,0 | 27/35 | 32/35 | 144 |
| Meilleur (secondaire) | 26,451 | 33,214 | 7,651 | −56,62 à 71,92 | 22,0 | 29/35 | 32/35 | 110 |

Gain primaire baseline moins moyenne = −0,057 s (−0,21%), IC bootstrap apparié descriptif −2,443 à +2,343 s. Wilson 95% pour ±45s primaire 64,11–89,96%; couverture 77,62–97,04%. 4/8 critères échouent (largeur, gain absolu, relatif et borne bootstrap). Le meilleur est secondaire, aucun choix rétrospectif; son écart MAE au premier seulement 0,514 s. Répétition courte sur les 38 doubles baselines : MAE 14,421 s, biais −2,105, erreur typique issue des différences 13,920 s, LoA −40,69 à +36,48 s, 33/38 dans ±30s (Wilson 72,67–94,25%). Il ne s'agit pas d'une estimation du changement minimal individuel TFCL universel.

**Implication expérimentale :** ne pas ajouter un second 5 km uniquement pour cette projection à 90 jours, en l'absence de gain démontré. Un second test peut rester justifié pour d'autres motifs de provenance, qualité, familiarisation, changement individuel ou diagnostic; ce pilote ne tranche pas. Le report unique lui-même ne satisfait pas tous les objectifs de précision (27/35 dans ±45s et largeur médiane 126s). Cela ne valide pas un objectif chronométrique réel.

## B — Le coût oxygène mesuré à 10 km/h apporte-t-il plus qu'un chrono antérieur ?

Finatto et al. (2018), [article](https://doi.org/10.1371/journal.pone.0194057), [S2 XLSX](https://doi.org/10.1371/journal.pone.0194057.s002), [correction auteurs](https://doi.org/10.1371/journal.pone.0196509), CC BY. Jeunes hommes adultes, CAP, un centre brésilien, entraînement 12 semaines CAP avec/sans Pilates. Chronos 5 km pré et post sur piste, bilan gazeux pré (VO2000, course 7 min à 10 km/h, derniers 3 min), uniquement colonne explicitement pré. Le fichier contient 31 lignes avec ID, dont 30 complètes et plausibles d'après critères gelés. L'article rapporte 32 entrants et 28 compléteurs avec en outre des comptes par groupe incohérents. La moyenne chrono pré 25,499 min est cohérente avec l'ordre de grandeur table 3. **30 n'est pas réconcilié avec 28** : aucune imputation, aucun compte artificiellement aligné, aucune exclusion post hoc; résultat limité aux lignes du supplément, admissibilité de la cohorte scientifique non établie. Pas de preuve de stabilité gazeuse individuelle sous seuil à 10 km/h; observation VO2 à charge fixe, pas économie validée ni causalité. Aucune valeur post gazeuse, groupe ou autre caractéristique utilisée. OLS leave-one-athlete-out et calibration imbriquée, variables standardisées sur train seulement.

| Modèle | MAE s | RMSE s | Biais s | LoA s | Médiane erreur abs. s | ±45 s | Couverture nominale 90% | Largeur médiane s |
|---|---:|---:|---:|---|---:|---:|---:|---:|
| Chrono pré direct P | 105,220 | 118,206 | 102,780 | −13,61 à 219,17 | 114,90 | 4/30 | 27/30 | 360 |
| Affine chrono pré B | 46,557 | 54,774 | −0,330 | −109,52 à 108,86 | 45,32 | 14/30 | 27/30 | 184,917 |
| B + VO2 10 km/h M | 46,949 | 55,035 | +0,107 | −109,61 à 109,82 | 52,94 | 13/30 | 27/30 | 173,151 |

Gain primaire −0,391 s (−0,84%), IC bootstrap −4,130 à +3,311 s. Wilson 95% ±45s M 27,38–60,80%, couverture 74,38–96,54%. 6/9 critères échouent (MAE, proportion dans tolérance, largeur, gain absolu/relatif/borne bootstrap). Ni ajout de ce bilan pour cette projection, ni conclusion générale sur l'intérêt de l'économie de course. L'entraînement commun et l'ajustement à la cohorte expliquent potentiellement une partie de l'avantage du modèle affine sur simple persistance; modèle non transférable tel quel. Pas de recalage sur ce jeu.

## Reproduction et intégrité

Les suppléments sont obtenus via `https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.<article>.s002&type=supplementary`. Vérifier SHA256 selon le protocole. Exécution Python 3.12.16, NumPy 2.3.5, pyreadstat 1.3.8, openpyxl 3.1.5 :
```sh
python research/historical-physiology/goal_fit_5km_anchor.py /chemin/prive/source.sav /chemin/prive/source.xlsx
```
Deux exécutions depuis le runner récupéré à la révision gelée, sorties strictement identiques via cmp ; SHA256 JSON agrégé `247c6e513c09d05948e2328a1cddf4f6bce9dac42f817f5916969696313b8fb9`, script `eade563a5480e8330ef349920cb61acd664d58b034a911fd1eb1d2acfa95569e`. Deux essais fichier invalide (un par source) refusés code 1, zéro octet stdout. Openpyxl signale extension inconnue ignorée; lecture valeurs seules, aucun changement de source. Tests de reproductibilité calculatoire uniquement, pas de tests physiologiques nouveaux. Source pseudonyme locale, aucun identifiant, fichier brut ou prédiction individuelle en Git. 

## Limites d'admission et prochaine action

Un résultat hors athlète n'est pas un test externe de chronologie calendaire ou de centre (autres suivis peuvent être contemporains). Les intervalles sont empiriques et leur précision limitée; bootstrap sans réentraînement descriptif. Le test biologique de Finatto ne valide pas l'économie, le second chrono ne valide pas le TTE/durabilité. Aucune preuve nouvelle de VLamax, ASR/APR, G-Index, CP/CS, PMA/VMA, VO2peak, seuil, hiérarchie, DQI ou jugement coach indépendant. Maintenir séparation G-Index, Goal Fit et niveau absolu; aucune action décidée, testing complémentaire uniquement ciblé sous critères existants. Poursuivre acquisition de cohortes avec sprint maximal (vitesse/power vérifiée), mesure aérobie indépendante, puis performance distincte et historique strictement antérieur; obtenir des données de répétition et d'autres centres; maintenir revue indépendante aveugle. Pas de modification de TFCL stable, Brief prescriptif, IA/DET, zones, plans ni Nolio.
