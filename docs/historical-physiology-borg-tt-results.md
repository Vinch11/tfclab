# 21/12/2026 — Vélo, parcours 20 km : puissance par kilomètre et apport indépendant de PPO

**Résultat négatif sur l'apport incrémental, nouvelle preuve de garde de source seulement.** [Protocoles et amendement pré-évaluation](historical-physiology-borg-tt-protocol.md). Aucune candidature scientifique ni admission de décision.

## Acquisition licite et provenance
Borg & Osborne, Mendeley Data V3 (2019), [DOI 10.17632/zxrdvwp6yr.3](https://doi.org/10.17632/zxrdvwp6yr.3), licence **CC BY 4.0** explicitement indiquée par le dépôt, [article Borg et al. JSAMS 2020 DOI 10.1016/j.jsams.2019.12.024](https://doi.org/10.1016/j.jsams.2019.12.024). Le fichier désidentifié `20TT_Deidentified.csv` est authentifié par l'API du dépôt (public, 79941 octets, SHA256 `3ab4e13cf238c96ea89137bf4b7ed79734a864c21748b513551c196b6697f277`). Téléchargé via ZIP officiel `https://data.mendeley.com/public-api/zip/zxrdvwp6yr/download/3`, jamais stocké dans Git. Table 1 du manuscript [accessible](https://pure.port.ac.uk/ws/files/18071798/The_availability_of_task_specific_feedback.pdf) confirme minimum d'âge adulte dans les deux groupes; 30 cyclistes de club australiens, 15 feedback/15 sans feedback. Visite 1 rampe (Lode +25 W/min, départ sexospécifique) et familiarisation, TT1 puis TT2 sur deux jours distincts (Velotron, parcours plat simulé, pas de vent, pas de refroidissement/boisson). Mêmes groupes, mais calendrier individuel et contexte terrain non documentés. Les champs par km sont ceux de puissance, cadence et FC ainsi que PPO et FC pic de rampe; pas de durée segmentaire/chrono, sprint isolé, lactate ou VLamax. Cible = moyenne **arithmétique égale-distance** des 20 valeurs Power, pas puissance moyenne temporelle ni CP/PMA/FTP.

## Exécution gelée
- Protocole initial 196deaea, runner v1 683f9da3. V1 a refusé la cohorte avant tout ajustement/score (19/30 complets selon contrat commun : 12 FB/7 sans feedback). Dix sujets HR absente (70 lignes) et un Max_HR absent (40 lignes), total 11 sujets ; aucun PPO/Power absent ni non constant pour PPO. Tous les 30 étaient mécaniquement admissibles.
- Amendement **pré-évaluation** f3d3ff3d et runner v2 79ade973, sans modifier échantillon, cible, modèles mécaniques, partitions ou critères. Enlever FC du seul contrat B0/B1/M2 (ces modèles ne l'utilisent pas). M3 et reproductibilité du contraste P/FC **non exécutés**, aucune imputation, aucune conclusion durabilité. Pas de recalibrage après les résultats.
- 30/30 participants, 60/60 TT, 1200 bins. 10 entraînement, 10 calibration, 10 test, 5 de chaque groupe par partition. V2 a été exécuté deux fois : fichiers JSON agrégés identiques (cmp 0). Mauvaise empreinte SHA rejetée. Audit arithmétique agrégé : Power_relative_to_PPO = pourcentage à erreur absolue moyenne 0,002505 point (1200 lignes) ; HR_percent_max = pourcentage à 3,02e-9 point (1090 lignes disponibles), aucun de ces champs dérivés utilisé en prédiction.

## Erreur individuelle, jeu test (10 sujets réservés, cible W égale-distance)
| Méthode standard/baseline | MAE W | RMSE W | Biais préd.-obs. W | Max abs. W | ±10 W | Couverture nominale 90% | Largeur W |
|---|---:|---:|---:|---:|---:|---:|---:|
| B0 report TT1 | 6,695 | 7,488 | +4,371 | 13,181 | 8/10 | 10/10 | 35,985 |
| B1 affine TT1 seul | 5,458 | 6,611 | +0,846 | 11,914 | 8/10 | 10/10 | 41,263 |
| M2 TT1 + PPO de rampe | 6,564 | 7,703 | +0,601 | 13,564 | 8/10 | 10/10 | 49,474 |

IC exact 95% de 8/10 à ±10 W : 44,39–97,48%; de la couverture 10/10 : 69,15–100%, donc insuffisant pour affirmer une couverture de 90% dans une population externe. B1 MAE FB/sans feedback 4,405/6,511 W ; M2 4,965/8,164 W. Aucun sous-groupe sélectionné. M2 vs meilleur comparateur B1 : **+1,106 W d'erreur, +20,27% (gain négatif)**, bénéfice individuel seulement **1/10** ; 2/7 critères exploratoires (MAE et couverture) satisfaits, 5/7 échouent, notamment largeur. B0 intervalle plus étroit mais encore bien supérieur à 20 W. Une couverture complète dans ce petit test ne démontre ni précision suffisante ni décision fiable.

## Répétabilité effectivement observée (30 paires)
- TT2 moins TT1, moyenne distance-bin : biais −1,335 W, MAE 7,817 W, SD différences 9,632 W ; limites descriptives −20,213 à +17,543 W.
- Ratio puissance distance-bin / PPO rampe : biais −0,459 point, MAE 2,042 points ; limites −5,189 à +4,271 points. **Repère mécanique spécifique, pas CP/PMA.** La PPO est identique par construction (une seule rampe), aucune répétabilité PPO mesurée. Aucun seuil causal.
- Le modèle affine B1 n'est pas admis ni proposé comme prédiction stable, et PPO ne démontre pas de plus-value pour cette cible précise. Ce résultat prolonge Clark sur la priorité d'un historique de parcours approprié, mais **ne constitue pas une réplication quantitative du modèle Clark** (pondération et protocole différents). Ne pas généraliser à la PMA, sprinteurs, Ironman, ni conclure qu'une rampe est inutile à d'autres objectifs.

## Parcours coach : preuve réelle de garde, pas de justesse
Gel 7c52e36b, module `signature-course-performance-v3` 5dcfcaa4, tests 75d1f700, replay ebba1bc2. Les données réelles TT1 montrent une double pièce manquante/incompatible : date calendaire et moyenne temporelle de parcours (une moyenne égale-distance pourrait différer). La revue v2 masquait cette seconde raison derrière la date. La v3 expose les deux sans sélectionner ni convertir les watts, sans imposer de nouveau test automatique. 30/30 cas réels : double motif, 0 scalaire, quatre projections du même profil, revue source, zéro dispense, rang/plan/export/activation/candidature bloqués, métriques métaboliques inchangées. Fichier TT2 non transmis au module, calcul préalable de TT1 local uniquement. 366/366 tests mjs ciblés (3 nouveaux synthétiques : double motif, date fictive valide ne corrige pas la méthode, hors scope n'expose pas le nouveau motif). Tests ne valident pas la décision. [Démo statique fictive](../research/historical-physiology/signature_source_demo.html) actualisée (586a1ece); pas une UI intégrée, aucun déploiement.
 
## Reproduction
```bash
# Télécharger le ZIP public officiel sous licence, extraire en répertoire privé hors Git.
python research/historical-physiology/borg_tt_bin_power.py /chemin/prive/20TT_Deidentified.csv
# V1 doit sortir 2 (11 sujets avec FC incomplète).
python research/historical-physiology/borg_tt_bin_power_v2.py /chemin/prive/20TT_Deidentified.csv
python research/historical-physiology/borg_tt_review_replay.py /chemin/prive/20TT_Deidentified.csv
node --test research/historical-physiology/*.test.mjs
```
Python + NumPy/SciPy, Node, aucune requête réseau du runner. Les scripts ne sortent que des agrégats. Tests locaux limités aux suites disponibles dans la copie de recherche; pas CI, app ou serveur.

## Prochain verrou
Aucune source VLamax longitudinale compatible acquise ici ; ni sprint maximal ni vraie référence lactate appariée ni performance chronométrée. VO2peak, CP/CS, PMA/VMA, LT1/LT2/MLSS, CSS, économie, TTE, durabilité, DQI et hiérarchie restent ouverts; pas de score G-Index/Goal Fit. Autre piste repérée, Malaga PhysioNet 992 tests tapis : [licence](https://physionet.org/content/treadmill-exercise-cardioresp/view-license/1.0.1/) et [DUA](https://physionet.org/content/treadmill-exercise-cardioresp/view-dua/1.0.1/) imposent notamment certifications de recherche/HIPAA et GCP non attestées; **aucune donnée accédée**, pas de demande/contact. Chercher sources adultes ouvertes compatibles (particulièrement sprint + ancre aérobie indépendante + résultat futur, ou sprint/lactate + historique strictement antérieur), et résultats de parcours datés avec durée réelle. Critères d'admission inchangés, revue humaine indépendante de décisions toujours absente. Aucun stable, Nolio, zones, plans, transfert de données, publication, fusion ou déploiement.
