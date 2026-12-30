# Étape 80 — TTF CAP mesuré et sensibilité CS à la familiarisation
20/12/2026, recherche isolée. **Le report du TTF échoue à trois critères sur quatre; accord CS partiellement couplé, pas validation indépendante.**

## Acquisition et préspécification
Micheli L, Grossi T, Pogliaghi S, Lucertini F, Ferri Marini C (2026), *The effect of a familiarization critical speed testing session on critical speed determination during treadmill running*. [Article CC BY](https://doi.org/10.1371/journal.pone.0341141), [S1 XLSX](https://doi.org/10.1371/journal.pone.0341141.s001). Téléchargement effectif via [éditeur](https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0341141.s001), 17 244 octets, SHA256 `e6f1d5994246ebb2ce6fd941ede1d6d31fe35f966f7a0db05607ee58fc0f135a`. Traitement local uniquement; aucun fichier individuel, identifiant ni donnée brute dans Git. [Protocole](historical-physiology-cs-ttf-familiarization-protocol.md) gelé au commit `a91ef45a7f5e936f57e85c0a8931a1e4f5771c1a` avant accès individuel. Résultats agrégés publiés connus avant le gel. 

27 adultes sains, 10 femmes, tapis; J2 familiarisation à défaillance de tâche, J3 même vitesse et protocole, J4–6 trois autres intensités, ordre randomisé. TTF est un effort mesuré mené à défaillance, non une durée planifiée ni une preuve de durabilité. La vitesse est propre à chaque athlète; ni TTE à FTP/CS, ni autre sport. Appariement confirmé par le fichier: 27 identifiants distincts, 27 paires de TTF positives. Le seuil de vitesse pic de rampe n'est pas assimilé à VMA gazeuse.

## Primaire — TTF J2 prédit J3, erreur prédiction − observation

| Métrique | Report identité J2 (s) | Baseline médiane J3 autres sujets, LOO (s) |
|---|---:|---:|
| Paires | 27 | 27 |
| Biais | −57,93 | −25,22 |
| MAE | 78,30 | 213,07 |
| Médiane erreur absolue | 32 | 179 |
| RMSE | 128,22 | 285,51 |
| Limites d'accord descriptives | −286,40 ; +170,54 | −593,26 ; +542,82 |
| Dans ±30 s | 13/27 | 5/27 |
| Dans ±60 s | 17/27 (63,0 %) | 6/27 (22,2 %) |
| IC exact 95 % fraction ±60 s | 42,4–80,6 % | 8,6–42,3 % |
| Couverture d'intervalle prédictif | inconnue | inconnue |

Le report est nettement plus proche que la baseline grossière (différence appariée de MAE −134,78 s) mais **10/27** écarts dépassent 60 s. 1/4 critères de tri préspécifiés passe (27 paires), biais, MAE, fraction échouent. Baseline LOO sans résultat cible mais utilisant la visite 3 des autres participants, donc comparateur descriptif et non chronologie stricte inter-athlètes. Les marges de tri fixées avant lecture ne sont pas des tolérances de coaching validées. 
Contrôle de provenance exploratoire ajouté après première exécution, sans changer l'erreur principale : le champ auxiliaire nommé Delta (s) Day 2-Day 3 est de signe opposé pour 26/27 valeurs non nulles ; 27/27 correspondent à J3−J2 et les 27 valeurs absolues concordent. Les médianes recalculées J2=399 s, J3=495 s et Δ J3−J2=19 s concordent avec l'article. Il faut prendre les deux mesures, pas importer aveuglément le libellé de delta.

## Secondaire — CS ajustée, dépendance de référence conservée
Colonnes CS linéaire en km/h fournies par les auteurs, 23 paires complètes, 4 non fournies sur 27 (article : CS insuffisamment précise). Erreur non familiarisée − familiarisée :
- Biais −0,0054 km/h, MAE 0,1397, médiane absolue 0,07, RMSE 0,2097; limites descriptives −0,4256 à +0,4148.
- 22/23 dans ±0,5 km/h (22/27 du total); 23/23 dans ±1 km/h (23/27 du total); IC exact 95 % de cette dernière fraction 85,2–100 % **conditionnel aux 23**, non couverture d'un intervalle prédictif.
- Les 46 couples d'unités km/h et m/s s'écartent jusqu'à 0,072 km/h (valeurs source précises différemment), utiliser les km/h explicitement nommées; pas de choix d'unité selon accord.
- Les deux CS partagent les mêmes trois efforts J4–6; un seul effort est remplacé, pas une répétition indépendante. La petite erreur des CS ne valide ni une CS historique, ni P5, ni LT2/MLSS, ni règle de classification ou prescription.

Volet conditionnel préspécifié (CS/D' sur J3–5 vers TTF J6) **non exécuté**. Le tableur fournit quatre TTF identifiés par intensité, et J2/J3 explicites, mais ne donne pas l'ordre individuel J4–6. On ne peut pas garantir l'antériorité des trois entrées sans cette information. Aucun ordre reconstruit, aucun modèle ajusté.

## Reproduction et utilisation
Le [runner](../research/historical-physiology/cs_ttf_familiarization.py) est isolé (commit `a3c9fd792cf4fde8a1afdd4f80e80c69c0645bc4`), Python 3, openpyxl et scipy. Télécharger le seul XLSX officiel si licence compatible, hors du dépôt :
```sh
python -m py_compile research/historical-physiology/cs_ttf_familiarization.py
python research/historical-physiology/cs_ttf_familiarization.py /chemin/prive/micheli.xlsx > /tmp/ttf1.json
python research/historical-physiology/cs_ttf_familiarization.py /chemin/prive/micheli.xlsx > /tmp/ttf2.json
cmp /tmp/ttf1.json /tmp/ttf2.json
```
Compilation et deux exécutions identiques réalisées; contrôles d'identité/schéma/empreinte validés sur le vrai fichier. Suppression du fichier temporaire après l'exécution. 
**Conséquence coach :** le TTE/TTF doit rester une observation à son intensité et protocole, avec familiarisation connue et incertitude sur le report; un écart de durée seul ne suffit pas à classer un limiteur, diagnostiquer une adaptation ou conclure à une perte de durabilité. Une CS calculée à partir d'efforts communs ne constitue pas un second argument indépendant. Aucun nouveau rang/plan, aucune modification du moteur ou de la démo : elle distingue déjà axes et provenance. Population unique et petite, ordre J2/J3 fixe, effet de répétition et autres facteurs indissociables, aucun transport vers athlètes endurance ou historique libre. Priorité suivante : paire historique strictement antérieure et sprint/lactate compatible, ou CS/PMA/VO2peak indépendant et ordonné; revue humaine aveugle toujours en attente (0/40 à étape 77). Candidature non acquise.
