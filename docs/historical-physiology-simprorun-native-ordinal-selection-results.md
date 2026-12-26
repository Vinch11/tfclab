# G-Index CAP natif — ordre sélectif, référence lactatée 100 m (26/12/2026)

**Résultat négatif nouveau et actionnable : ni la séparation des plages ni les classes historiques stables ne permettent un tri glycolytique individuel suffisamment fiable ici.** Ne pas afficher un profil certain ni un écart à une zone, même lorsqu'une plage est arithmétiquement séparée. Ne pas modifier le calcul natif, les cinq catégories, l'objectif ou l'ambition sur la base de cet essai.

- [Protocole gelé avant score](../research/historical-physiology/simprorun_native_ordinal_selection_protocol.md) `d6f882ab542af5abc16b14d155e6b2b41373318c`.
- [Runner gelé avant score](../research/historical-physiology/simprorun_native_ordinal_selection.py) `d72a78daa6066569ed6d455bf112be3506524468`.
- Version native stable 6921987fd14c43aa63943d45745623b30e43af8e, quatre blobs vérifiés par l'adaptateur (22fb3b715456b1a1ed510278b39d2da38314d295), chargeur ce84ee9661bb58207ed4cc77ea996cf4e0c17f72. Aucun ajustement, fit, nouveau seuil ni choix post-hoc.
- Source primaire : [Sondermann et al., SimProRun](https://doi.org/10.3389/fphys.2026.1912310), fichiers originaux de dépôt auteurs CC BY 4.0 déjà acquis (empreintes du protocole). 29 clés labo, 28 lignes sprint, aucune clé dupliquée ou sprint non appariée, 25 complètes (19 endurance et 6 sprint, hommes entraînés, âge individuel non attesté), quatre exclusions prédéfinies (3 ancre/groupe invalide, 1 clé sprint absente/ambiguë). Aucun n indépendant nouveau, pas de réacquisition. Pas de lignes individuelles publiées.

## Question et cible
L'essai précédent de prédiction continue et d'incertitude numérique ne répondait pas directement à **« deux candidats dont les plages sont nettement séparées sont-ils réellement dans le bon ordre ? »**. Le nouveau test ordinal sélectif utilise le même sprint 100 m distinct des ancres, avec Y = lactate pic échantillonné entre 0 et 10 min moins pré, mmol/L. H = taux sanguin calculé publié du même effort, sensibilité uniquement, non deuxième mesure indépendante. Ces deux variables dépendent du protocole et ne sont ni flux glycolytique ni VLamax compatible. Le sprint précède les ancres, pas de validation historique. MLSS extrapolé en entrée allure seuil du calcul CAP : adaptation expérimentale, pas une équivalence démontrée. P1 utilise ratio, P2 ratio+économie, B = 1−MLSS/vVO2max, réserve relative (pas ASR au sens MSS−MAS).

300 paires non ordonnées pour 25 personnes, Y 298 comparables et deux égalités ; H 300 comparables, aucune égalité. Les paires ne sont pas indépendantes. Les IC95 descriptifs utilisent 2 000 rééchantillonnages par athlète (graine 595), pondération multiplicative des paires distinctes ; jamais d'inférence de 300 personnes. « Couverture » = proportion de paires comparables prononcées, **pas** couverture probabiliste d'un intervalle de prédiction. Abstention si bornes touchantes/recouvrantes, ou classe ambiguë/identique dans le test de rang strict.

## Résultats agrégés

### Cible primaire Y — delta pic−pré

| Modèle | Politique | Paires prononcées | Concordantes | Inversions | Abstentions | Accord sur toutes comparables | Accord conditionnel (IC95) | Couverture (IC95) | Critères exploratoires satisfaits /5 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| B | toutes | 295 | 189 | 106 | 3 | 63,4 % | 64,1 % [50,5 % ; 76,4 %] | 99,0 % [96,8 % ; 100,0 %] | comparateur |
| P1 | point | 282 | 179 | 103 | 16 | 60,1 % | 63,5 % [50,0 % ; 75,8 %] | 94,6 % [89,3 % ; 98,3 %] | 1 |
| P1 | plages disjointes | 91 | 67 | 24 | 207 | 22,5 % | 73,6 % [52,6 % ; 90,8 %] | 30,5 % [16,5 % ; 44,6 %] | 0 |
| P1 | classes stables ≠ | 0 | 0 | 0 | 298 | 0 % | — — | 0 % — | 0 |
| P2 | point | 294 | 180 | 114 | 4 | 60,4 % | 61,2 % [46,0 % ; 75,3 %] | 98,7 % [95,1 % ; 100,0 %] | 1 |
| P2 | plages disjointes | 138 | 95 | 43 | 160 | 31,9 % | 68,8 % [48,5 % ; 85,8 %] | 46,3 % [30,1 % ; 60,5 %] | 0 |
| P2 | classes stables ≠ | 0 | 0 | 0 | 298 | 0 % | — — | 0 % — | 0 |

| Modèle | Politique | Athlètes contribuant | Fraction individuelle d'inversions médiane / max | Sans comparaison | B/C inversions sur paires communes | B abstentions parmi prononcées | Gain absolu pp (IC95 pp) | Gain relatif |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| B | toutes | 25 | 34,8 % / 70,8 % | 0 | 106 / 106 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P1 | point | 25 | 36,4 % / 68,2 % | 0 | 103 / 103 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P1 | plages disjointes | 25 | 20,0 % / 100,0 % | 0 | 24 / 24 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P1 | classes stables ≠ | 0 | — | 25 | — | 0 | — | — |
| P2 | point | 25 | 41,7 % / 70,8 % | 0 | 103 / 113 | 2 | -3,42 [-11,28 ; 2,19] | -9,7 % |
| P2 | plages disjointes | 25 | 28,6 % / 85,7 % | 0 | 43 / 43 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P2 | classes stables ≠ | 0 | — | 25 | — | 0 | — | — |

### Sensibilité H — taux sanguin calculé

| Modèle | Politique | Paires prononcées | Concordantes | Inversions | Abstentions | Accord sur toutes comparables | Accord conditionnel (IC95) | Couverture (IC95) | Critères exploratoires satisfaits /5 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| B | toutes | 297 | 204 | 93 | 3 | 68,0 % | 68,7 % [57,7 % ; 78,7 %] | 99,0 % [96,8 % ; 100,0 %] | comparateur |
| P1 | point | 284 | 193 | 91 | 16 | 64,3 % | 68,0 % [56,5 % ; 78,4 %] | 94,7 % [89,4 % ; 98,3 %] | 1 |
| P1 | plages disjointes | 92 | 74 | 18 | 208 | 24,7 % | 80,4 % [61,4 % ; 93,9 %] | 30,7 % [16,4 % ; 44,8 %] | 1 |
| P1 | classes stables ≠ | 0 | 0 | 0 | 300 | 0 % | — — | 0 % — | 0 |
| P2 | point | 295 | 192 | 103 | 5 | 64,0 % | 65,1 % [51,4 % ; 77,7 %] | 98,3 % [94,8 % ; 100,0 %] | 1 |
| P2 | plages disjointes | 139 | 104 | 35 | 161 | 34,7 % | 74,8 % [57,2 % ; 89,0 %] | 46,3 % [30,0 % ; 60,4 %] | 0 |
| P2 | classes stables ≠ | 0 | 0 | 0 | 300 | 0 % | — — | 0 % — | 0 |

| Modèle | Politique | Athlètes contribuant | Fraction individuelle d'inversions médiane / max | Sans comparaison | B/C inversions sur paires communes | B abstentions parmi prononcées | Gain absolu pp (IC95 pp) | Gain relatif |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| B | toutes | 25 | 30,4 % / 66,7 % | 0 | 93 / 93 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P1 | point | 25 | 31,8 % / 69,6 % | 0 | 91 / 91 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P1 | plages disjointes | 25 | 16,7 % / 100,0 % | 0 | 18 / 18 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P1 | classes stables ≠ | 0 | — | 25 | — | 0 | — | — |
| P2 | point | 25 | 34,8 % / 70,8 % | 0 | 90 / 102 | 2 | -4,10 [-11,83 ; 1,44] | -13,3 % |
| P2 | plages disjointes | 25 | 25,0 % / 85,7 % | 0 | 35 / 35 | 0 | 0,00 [0,00 ; 0,00] | 0,0 % |
| P2 | classes stables ≠ | 0 | — | 25 | — | 0 | — | — |

Tous IC calculables : 2 000/2 000 répétitions valides. À zéro paire prononcée, couverture factuelle 0/298 (Y), 0/300 (H), accord conditionnel et IC non calculables/supprimés conformément au masque <5 personnes. Ce n'est pas un taux d'erreur de zéro. Pour Y, les deux paires à égalité de référence sont exclues des taux : parmi elles B et P1 point prononcent 2, P1 et P2 plages disjointes et P2 point prononcent 1, classes 0. P2 point : B s'abstient sur deux paires prononcées, la comparaison d'erreur se limite donc aux paires communes (Y 292, H 293), le critère à couverture strictement égale échoue.

## Interprétation et décision de recherche
- Y primaire : P1 sur plages disjointes 67/91 concordantes (73,6 %, IC95 52,6–90,8) mais 207/298 abstentions (69,5 %) ; P2 95/138 (68,8 %, IC95 48,5–85,8) et 160/298 abstentions (53,7 %). **À couverture identique, chacune a exactement autant d'inversions que le ratio B seul (24 et 43).** Certaines personnes cumulent jusqu'à 100 % d'inversions parmi les comparaisons prononcées ; pas de diagnostic ciblé réputé sûr.
- Par points, P1 179/282 et P2 180/294 concordantes ; B sur toutes paires 189/295 (64,1 %). P2 détériore l'ordre sur paires communes (113 vs 103 inversions). H : P1 disjoint atteint 80,4 % conditionnel, mais seulement 74/300 accords au total et aucun gain sur B. Ne pas choisir H après résultats.
- **Aucune paire entre deux classes stables distinctes** pour P1 ni P2 : cela ne démontre ni stabilité temporelle ni absence d'erreur non adjacente. Impossible d'évaluer une vraie matrice ordinale avec classes de référence validées ; aucune frontière Y/H, aucun étalonnage ordinal produit. Aucun des six couples modèle/politique n'atteint la conjonction des cinq conditions exploratoires (sur chaque cible). Les seuils de validation historiques sont inchangés.
- Il ne s'agit pas d'une validation d'historique libre, d'une nouvelle cohorte, d'une référence physiologique parfaite, d'une preuve d'impossibilité universelle ou d'une revue coach. Le test ne porte pas sur le vélo, les femmes, une population externe ou l'effet d'un objectif/ambition. Pas d'estimation de reproductibilité faute de sprint de référence répété dans ce jeu, pas de calibration/largeur d'IC probabiliste, pas de zone souhaitable ni de décision de charge. La règle « non-recouvrement = profil certain » est rejetée ici ; même les comparaisons simples ne suffisent pas à remplacer l'axe VLamax. Conserver un axe indéterminé, sans nouvelle obligation générique de test pour les clients dans TFCL 2.1 ; un bilan sprint/lactate compatible documenté reste distinct.

## Reproduction
Sur un checkout isolé du code de recherche à la version gelée, avec quatre fichiers TS de la version stable hashés, Node 24.24.0, numpy 2.3.5, openpyxl 3.1.5 et les trois fichiers primaires licites hors Git :
```sh
python -m py_compile research/historical-physiology/simprorun_native_ordinal_selection.py
python research/historical-physiology/simprorun_native_ordinal_selection.py --selftest
python research/historical-physiology/simprorun_native_ordinal_selection.py /chemin/prive/originaux /chemin/prive/native > resultat-agrege.json
```
Deux exécutions identiques octet pour octet, SHA256 `239c678a49ff4adc45aaa04b7270bab6de558cbb604dbfcb68860fdf96849028`. Autotest (égalité, contact des bornes, recouvrement, classe stable/indéterminée, inversion, abstention, comparateur, masque n<5), compilation OK. Modification séparée d'un octet/fin de fichier dans source primaire, lecteur et blob natif : chacun refusé, stdout vide. Pas de données personnelles brutes en Git ni export externe. Seul runner isolé et documents destinés à la branche de recherche.

## Prochaine action conditionnelle
Ne pas recycler Cologne ou retuner la grille. Une nouvelle paire ouverte doit établir les entrées exactes natives strictement antérieures, ancre aérobie indépendante, et mesure répétée compatible du lactate sur sprint distinct (sport/protocole/population documentés). Ensuite seulement préparer apprentissage des catégories sur développement, erreur ordinale et non adjacente hors athlète/temps/centre, couverture/largeur, puis adéquation sportive/ambition par performances réservées et décision indépendante. Un ancien objectif nominal ou une zone conventionnelle ne constitue pas cette pièce. Pas de contact ni de demande d'accès. Aucun changement stable, Nolio, classement, zones/plans/séances, envoi IA externe, intégration, fusion, activation ni déploiement.
