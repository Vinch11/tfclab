# Étape 88 — Vpeak CAP piste et tapis : 20 paires individuelles réellement analysées

20/12/2026. **Résultat négatif sur la substitution du même chiffre entre les deux protocoles.** [Gel préalable](historical-physiology-manoel-track-agreement-protocol.md) cffa7e64b58b32586bd54310f194b7cf6f649168 ; mapping masqué 0e84fa1320b3a2fd4b10bc47a8066f4ece520203 ; runner 6d3752c56f810e0e5280c09837474c7854be1b71. Source primaire : Manoel, Peserico, Machado (2022), [article DOI 10.1371/journal.pone.0260338](https://doi.org/10.1371/journal.pone.0260338), [S1 XLSX](https://doi.org/10.1371/journal.pone.0260338.s001), CC BY. Acquisition effective depuis l'[éditeur](https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0260338.s001), SHA256 `41ee6cb72b8999e92b50b6997feb53e51e41408fe0a32d8e7244c8b073499dfd`. Identifiants numériques distincts, 20/20 paires table 2 concordantes avec figure 2 (contrôle multiensemble, pas deux cohortes).

20 hommes coureurs entraînés (Brésil), tests incrémentaux indépendants sur tapis incliné 1 % et piste, même progression 8 km/h +1 km/h par 3 min, une semaine entre séances, températures différentes. Vpeak terminale avec fraction du palier, pas vVO2max mesurée ; sans gaz sur ces deux tests selon discussion. Le premier test piste est une familiarisation non fournie dans le fichier, donc 0 paire de répétition piste. L'ordre tapis/piste individuel n'est pas attesté. Analyse d'accord de protocoles, non validation temporelle ou terrain libre.

| Comparateur à la Vpeak piste (km/h) | MAE | RMSE | Biais | LOA descriptives | Dans ±1 km/h et IC exact 95 % |
|---|---:|---:|---:|---|---|
| Report direct Vpeak tapis | 1,1153 | 1,2053 | +1,1153 | [0,1964 ; 2,0342] | 7/20 (35 %, 15,39–59,22 %) |
| Moyenne piste des 19 autres (LOAO) | 1,1136 | 1,2276 | 0,0000 | [−2,4687 ; 2,4687] | 7/20 (35 %, 15,39–59,22 %) |

20/20 paires ; la MAE du report est pire de 0,00171 km/h malgré 12/20 erreurs individuelles plus petites, 8 plus grandes. 13/20 au-delà de la marge ±1. **Quatre critères de tri sur cinq échouent** : MAE, couverture de la tolérance (pas couverture prédictive), biais et gain de MAE. Seul effectif minimal atteint. Cohérent avec le biais positif ~1,1 km/h rapporté par l'article malgré corrélation élevée. Ne pas ajuster de correction de 1,1 sur ce jeu puis réutiliser les mêmes données comme validation. Limites d'accord ne sont pas un intervalle individuel calibré. Les différences de conditions, charges, mécanismes d'arrêt et familiarisation ne permettent ni causalité ni généralisation à une autre rampe, à VMA 6 min ou à CS. Ne pas compter les résultats comme preuve de hiérarchie. 

## Action du coach
Pour ces protocoles, conserver Vpeak tapis et Vpeak piste comme deux observations contextualisées, pas un ancrage interchangeable. Si la décision requiert un ancrage piste indépendant et qu'il manque, vérifier d'abord une mesure existante concordante puis, uniquement si nécessaire, proposer un testing spécifique en revue humaine. Pas de changement de zones, rang, charge ou plan. Le parcours descriptif existant du Brief est compatible ; aucune promotion de cible.

## Reproduction
```sh
python research/historical-physiology/manoel_track_agreement.py --selftest
python research/historical-physiology/manoel_track_agreement.py /prive/S1.xlsx
```
Python 3.12.16, openpyxl 3.1.5, scipy 1.17.0, 3 assertions analytiques/intégrité réussies ; deux exécutions identiques octet pour octet par cmp ; les tests ne sont pas une preuve physiologique. Aucun résultat individuel dans Git. 

Autres tentatives de la même passe : [Figueiredo v1 CC BY](historical-physiology-track-peak-persistence-protocol.md) métadonnées fichier vérifiées mais HTTP 403 challenge, 0 fichier ; [Lanferdini CC BY](historical-physiology-oxygen-cost-transfer-protocol.md) Figshare HTTP 403, Europe PMC timeout, asset éditeur HTTP 404, 0 fichier. Aucun score ni attribution d'échec physiologique à ces sources indisponibles. Ne pas réitérer les calculs, éventuellement acquérir le fichier exact par voie officiellement disponible. VLamax longitudinale toujours non appariée, demande Cologne étape 87 non envoyée (pas d'autorisation de contact), revue humaine indépendante toujours ouverte 0/40. Pas de passage candidature.