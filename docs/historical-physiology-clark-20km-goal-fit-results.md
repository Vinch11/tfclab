# Goal Fit vélo 20 km — contribution incrémentale des repères labo (Clark 2014)

**Le précédent TT reste le comparateur le plus précis en MAE.** Ajouter PPO terminale, OBLA et rendement mesuré à 220 W n'améliore pas l'erreur de ce pilote. Aucun nouveau test de physiologie à demander pour cette seule projection sur la base de cette étude. Cela n'invalide pas les ancrages physiologiques en tant que mesures de leurs cibles respectives.
[Protocole avant évaluation](historical-physiology-clark-20km-goal-fit-protocol.md) commit `9cf754a2ecc80c18cacf46831d2967f98fd699e8`, [runner gelé](../research/historical-physiology/clark20km_goal_fit.py) commit `bcdb3865dd96ff2b6c6f7e34bfcf024e1933451b`.
Clark et al. 2014 [article CC BY](https://doi.org/10.1371/journal.pone.0115308) · [S1](https://doi.org/10.1371/journal.pone.0115308.s001). PDF officiel 186114 octets, SHA256 2645bf86505f32908e43e044095720d30391fa9189b527978b0603ebeae2d2d8. 19 hommes compétiteurs entraînés (9 HIT court, 10 HIT long), deux bilans distincts sur Velotron, TT20km virtuel, pré test2 et final test4. Exclusion préspécifiée des contrôles : 10 lignes publiées vs 9 analysées dans l'article, impossible d'identifier le sujet exclu. Ne pas généraliser à la cohorte entière. Les contrôles de schéma/identifiants, cohérence des unités, valeurs requises finies et positives réussissent pour les 19/19 cas; aucun rejet post hoc. Identifiants publiés conservés seulement en mémoire, jamais dans Git.

## Résultat réservé individuellement par LOAO

I moyenne train, S persistance du TT pré, B affine TT pré, P PPO terminale du GXT paliers 4 min, L puissance OBLA 4 mmol/L, E rendement brut à 220 W. PPO terminale ≠ MPP, ni preuve MAP associée à VO2max; L ≠ LT2/MLSS universel; E mesuré par calorimétrie indirecte ≠ déduit du capteur. Cible puissance moyenne W, non chrono, pas d'ambition déclarée.

| Modèle | MAE W | RMSE W | Biais W | ±20 W | ±40 W | Couverture | Largeur médiane W |
|---|---:|---:|---:|---:|---:|---:|---:|
| I | 19,345 | 22,249 | 0,000 | 9/19 | 18/19 | 18/19 | 80,59 |
| S | 16,368 | 20,577 | −12,474 | 14/19 | 18/19 | 18/19 | 110,00 |
| B | 11,939 | 15,538 | −0,040 | 16/19 | 19/19 | 18/19 | 78,19 |
| B2 (T+P) | 12,491 | 15,519 | −0,462 | 15/19 | 19/19 | 18/19 | 65,77 |
| B3 (T+P+L) | 13,526 | 16,829 | +0,341 | 15/19 | 18/19 | 18/19 | 85,25 |
| M (T+P+L+E) | 14,000 | 17,068 | +0,447 | 16/19 | 19/19 | 18/19 | 77,73 |

Gain M vs B3 −0,474 W (−3,50 %), avec M vs B erreur +17,26 %. Ajouts préspécifiés secondaires B→B2 −0,552 W (−4,62 %) et B2→B3 −1,035 W (−8,29 %). B2 réduit largeur vs B mais pas MAE, aucune sélection. M erreur relative moyenne 4,804 %, LOA [−33,91 ; +34,80] W, 3/19 hors ±20 W. Les intervalles jackknife+ alpha .1 utilisent 17 sujets par refit, couverture descriptive 18/19, aucune garantie nominale ni conditionnelle; la précision des proportions est faible. Critères gelés M : n≥25 **échoue**, MAE ≤15 passe, ≥90 % dans ±20 **échoue**, couverture ≥90 % passe, largeur ≤80 passe, gain ≥3 W ET ≥10 % **deux échecs**, meilleur que B **échoue**, meilleur que S et I passe. **5/10 gates échouent.** 
Les post-tests des autres personnes entrent dans le train, donc aucune séparation temporelle inter-sujets; bras non prédicteur, intervention et échantillon peuvent créer un décalage d'adaptation. Aucun effet de plan démontré, pas de revue indépendante de coach, pas de reproductibilité physiologique standardisée déduite d'un pré/post entraînement.

## Reproduction
Python 3.12.16, NumPy 2.3.5, Poppler pdftotext 25.03.0. Deux exécutions depuis le runner gelé, sorties agrégées identiques : SHA256 `525b7fdbe4e1933762d928081707b1ab3f681b7201bc34bd92f088bdc056c792`.
`OPENBLAS_NUM_THREADS=1 python research/historical-physiology/clark20km_goal_fit.py /private/path/tt.pdf`
Aucune donnée individuelle dans Git, aucune permission nouvelle, aucun accès Nolio. Le bloc Goal Fit du Brief reste verrouillé; aucun changement du classement, plans, moteurs ou stable. Prochaine recherche : réplication sur épreuve réelle avec ancres sprint et MAP indépendantes, données originales, centre/temps séparés, objectifs déclarés et appréciation coach aveugle.