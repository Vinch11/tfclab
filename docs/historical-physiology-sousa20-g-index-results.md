# G-Index — Sousa 2017 : comparaison mécanique sur deux efforts distincts
21/12/2026. [Protocole gelé](historical-physiology-sousa20-g-index-protocol.md), commit 53f9ca427ea9d8b1b3643adaad7b76423fdc3148. [Runner](../research/historical-physiology/sousa20_g_index.py), commit e416e23ed5a99e28c75b0c8864c8292a2a04fad3. Source originale Sousa FAB, Vasque RE, Gobatto CA, *Anaerobic metabolism during short all-out efforts in tethered running*, PLoS ONE (2017), [DOI](https://doi.org/10.1371/journal.pone.0179378), [S1](https://doi.org/10.1371/journal.pone.0179378.s001), CC BY. XLSX obtenu depuis PLOS, SHA256 f1a3ef0a2c7fac99282e01273cd133b7f2b275b3c1345bf5df1c1b464f290820. 12/12 adultes hommes, appariements vérifiés, 36/36 efforts cohérents (rapports absolus/relatifs). Ordre des essais randomisé, pas de chronologie individuelle. Évaluation **transversale inter-effort**, LOAO interne, pas validation historique/externe.

### Résultats primaires : part énergétique glycolytique estimée sur AO30 s (points de pourcentage)
| Modèle | MAE | RMSE | Biais | Dans ±10 pp (sur 12) | Couverture interne | Largeur médiane de bande |
|---|---:|---:|---:|---:|---:|---:|
| M0 moyenne entraînement | 6,69 | 8,83 | 0,00 | 8 | 11 | 32,11 |
| M1 puissance moyenne AO20 | 8,04 | 9,21 | +0,30 | 8 | 11 | 30,68 |
| M2 + puissance maximale AO20 | 8,92 | 10,24 | +0,15 | 8 | 11 | 35,34 |
| M3 + rétention second/premier 10 s | 8,52 | 10,36 | −0,61 | 7 | 11 | 36,75 |
| LAB20 part glycolytique AO20 mesurée/estimée, transférée directement | 6,85 | 8,51 | +1,90 | 8 | — | — |

M3 vs M2 : gain MAE **4,48%** (seuil gelé 10% non atteint), 7/12 améliorés, moins précis que M0/M1 et LAB20, RMSE même défavorable vs M2. 7/12 (58,3%) à ±10 pp, 0 prédiction hors bornes ; 11/12 bande interne, mais largeur 36,75 pp (>20). Seuls 2/7 critères exploratoires franchis (bornes et couverture interne). Ne pas retuner ou choisir un modèle selon ce résultat. Des intervalles très larges ne prouvent pas la calibration ou l'utilité. Le comparateur LAB20 n'est pas accessible depuis l'historique Nolio sans mesure existante.

**Décision :** ne pas utiliser cette rétention comme G-Index, ne pas déduire une VLamax, un flux musculaire ou un profil glycolytique individuel d'une puissance/sprint. L'absence de VO2max indépendante et de masse individuelle dans le fichier rend impossible le test de l'apport vs ASR/APR ou le contrôle complet de la taille. Il s'agit de tapis non motorisé instrumenté, pas de puissance Garmin ou sprint piste. Pas de généralisation aux femmes, cyclistes, athlètes élites ou objectifs de distance. Ne pas combiner cette cohorte avec une autre sans prouver l'indépendance. **Aucune admission ni modification des plans ou du Compass.**

### Reproduction
```sh
python research/historical-physiology/sousa20_g_index.py --selftest
python research/historical-physiology/sousa20_g_index.py chemin_local_S1.xlsx
```
Deux exécutions réelles JSON identiques ; contrôle synthétique positif, petit n et singularité bloqués, compilation Python réussie. Fichier individuel conservé uniquement en local ; dépôt uniquement agrégats et code.

### Voie accélérée demandée par Vince
Priorité exclusive aux paires sprint/aérobie du même sport, référence énergétique indépendante et possibilité de date ultérieure, performance ou décision réservée. Si une méthode préexistante rend déjà compte de l'orientation mécanique (ASR/APR), garder son nom ; ne pas créer un indice signature redondant. Le G-Index garde une ambition physiologique distincte et doit ajouter un signal utile et reproductible. Éviter les sources à la demande : Gjerløw 2026, Bellinger (2021, 2026), Wackwitz (2025) et typologie musculaire MRS sont des pistes de triangulation ; ici aucune donnée appariée ouverte individuelle de ces études ni validation de glycolyse. Pas de contact. L'historique existant doit passer avant testing, mais sans en tirer une conclusion non étayée. Le suivi horaire est recentré G-Index, autres travaux non nécessaires temporairement en attente.