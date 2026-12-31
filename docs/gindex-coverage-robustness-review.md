# G-Index : expérience de robustesse et garde-fou de couverture (30/12/2026)

## Résultat expérimental, pas validation biologique

Candidat local isolé à partir du candidat de l'étape compatibilité des observations, avant le garde-fou de couverture (blob nativeGIndex.ts `9d3e25f62e18996c23ceadf3a47445db592ead28`). Les données ci-dessous sont **100 % synthétiques** ; aucune donnée d'athlète et aucun accès Nolio. Même date, FTP 270 W, P5 min 310 W, source déclarée Bike Day/CP, objectif 70.3 Compétiteur. Variation des seuls efforts courts à niveau mécanique long identique. Les perturbations ±3 % / ±5 % sont des hypothèses déterministes de stress (pas des erreurs de mesure empirique, ni des probabilités, ni des intervalles de confiance).

| Profil | P5 s | P30 s | P60 s | G complet (enveloppe heuristique) | Sans 60 s |
|---|---:|---:|---:|---:|---:|
| A | 850 W | 550 W | 420 W | 0,41 (0,34–0,48) | 0,31 |
| B | 950 W | 655 W | 460 W | 0,50 (0,43–0,57) | 0,39 |
| C | 1050 W | 760 W | 500 W | 0,56 (0,49–0,63) | 0,47 |

Les trois sorties sont ordonnées pour ces profils ; les enveloppes nominales A/C ne se recouvrent pas, mais A/B et B/C se recouvrent. Ce résultat établit une capacité discriminante **arithmétique** dans ce scénario, et non une variation de flux glycolytique mesurée. Suppression du 60 s : décalage sur les mêmes profils de −0,09 à −0,11. Suppression du 5 s seul : 0,47 / 0,54 / 0,57, au lieu de 0,41 / 0,50 / 0,56. Suppression 5 s et 60 s : 0,34 / 0,38 / 0,42. Les poids effectifs changent avec les entrées disponibles.

### Perturbations sur l'ensemble des entrées

Tous les produits cartésiens par champ (−p, 0, +p), arrondis au W, y compris le seuil FTP et P5. 243 variantes par profil complet et par amplitude ; 81 pour chaque profil sans P60. En plus, le même test à ±3 % sur efforts courts seuls, FTP/P5 strictement fixes (27/9 variantes). 2052 lectures perturbées au total. Les bornes ci-dessous sont les minima/maxima des sorties retenues par le lecteur actuel (rejeu strict ou exploratoire selon couverture), non les bornes d'un intervalle de confiance.

| Profil complet | ±3 % : rejeu strict / 243 | Points min–max (strict) | Enveloppe union | ±5 % : strict / 243 | Points min–max |
|---|---:|---:|---:|---:|---:|
| A | 93 | 0,35–0,46 | 0,28–0,53 | 45 | 0,39–0,49 |
| B | 189 | 0,43–0,59 | 0,36–0,66 | 99 | 0,43–0,63 |
| C | 96 | 0,51–0,65 | 0,44–0,72 | 78 | 0,50–0,65 |

À ±3 %, le profil C complet nominalement « au-dessus » des repères 70.3 compétiteur n'est dans cette relation que pour 64/243 points de grille ; 32 indéterminés et 147 non évalués. Ces fractions sont des comptes de scénarios déterministes, jamais des chances de classification. À FTP et P5 fixes (courts seuls ±3 %), A 18/27 strict (0,40–0,43), B 27/27 (0,48–0,52), C 18/27 (0,55–0,57) ; unions des enveloppes respectives 0,33–0,50 / 0,41–0,59 / 0,48–0,64. Les enveloppes A/C peuvent donc se rejoindre même à niveau aérobie mécanique fixe. Sans 60 s, aucune comparaison historique dans les variantes du lecteur (81 par amplitude et profil, et 9 variantes courts seuls). 

Course : VMA 17 km/h et allure seuil 250 s/km fixes, sprint 15 s 90 à 150 m. Point 0,46 à 90 m, 0,56 à 139,99 m, puis 0,49 dès 140 m : discontinuité de l'estimateur existant confirmée, garde-fou maintenu. Aucun changement de coefficient, aucun nouveau seuil ou index.

## Correctif et vérification

`research/historical-physiology/beta-gindex-coverage.patch` (commit e802de0b3d6597d6fb1bf7c6fb36bee52b1a7d6e ; SHA-256 8e4117fd447199b077e94b60056b9548e0c5d2f1147173283df16874eaa5d7e7). Dépend du patch préalable observation-compatibility. Appliquer sur le candidat isolé au bon SHA, pas main. Le lecteur vélo classait la sortie « rejeu strict » même si P5 s était absente et pouvait déclencher une piste directionnelle. Désormais P5 s, P30, P60, P5 min, FTP doivent être retenues pour le rejeu strict, sans modifier l'arithmétique. Si P5 s et/ou P60 manque, sortie exploratoire visible (si entrées restantes permettent un calcul), motifs explicites, comparaison historique suspendue et phrase interdisant de comparer des couvertures différentes. Aucun nouveau test exigé : ne pas substituer P10 s à P5 s ; une puissance maximale moyenne réelle 5 s issue d'un sprint 10 s peut être documentée comme telle. Aucun effet sur le stable, le classement, le Testing Day, les moteurs ou les plans.

Trois cas de non-régression échouaient avant (3/3), réussissent après (3/3), dont transmission de l'avertissement au Brief et rapport coach. **90/90 tests dédiés Bêta (11 suites)** après correctif sur la copie indépendante (base observation-compatibilité 87/87), git diff --check et git apply --reverse --check réussis. Patch et script relus octet pour octet via GitHub. Pas de modification du candidat partagé en cours de travail ni du brouillon Lovable, aucune publication ni fusion. Pas de validation physiologique, ni build complet, ni recettes navigateur sur ce nouveau patch à cette étape.

Reproduction : copier `research/historical-physiology/gindex-coverage-stress.ts` (commit 2085c84fdaf599e777db84ba3f2cbc3de370e560) au même chemin dans la reconstruction exacte **avant** le correctif de couverture, puis depuis sa racine lancer `TSX_TSCONFIG_PATH=tsconfig.app.json node --import ./node_modules/tsx/dist/loader.mjs research/historical-physiology/gindex-coverage-stress.ts > results.json`. Le script n'ajoute pas de dépendance et n'utilise aucun réseau.

## Décisions proposées pour la suite

1. Ne pas traiter une évolution numérique du G-Index comme une adaptation physiologique si un des champs ou le protocole change, ni convertir l'enveloppe heuristique en marge d'erreur statistique. 
2. Ne pas exiger d'effort 60 s supplémentaire pour le Testing Day : conserver la lecture descriptive et les observations natives P30, P5, réserve et puissance relative. Valider séparément une version restreinte sur le protocole **réellement pratiqué** avant de recourir à des catégories spécifiques ou un Goal Fit.
3. Priorité scientifique : calibration/validation externe avec données ouvertes documentant les efforts et conditions de répétabilité ; vérifier gain d'information au-delà de FTP/CS, robustesse et biais avant classement. Ne pas substituer un nouveau score arbitraire.
4. CAP : résoudre la discontinuité et démontrer apport du sprint indépendamment du ratio seuil/VMA avant d'autoriser une classification. Pour l'instant, aucun classement CAP.
5. Validation opérationnelle : appliquer les patches dans le bon ordre au SHA courant si autorisé, tester les 4 surfaces et PDFs, garder la version stable et la prescription inchangées.

Contrôle complémentaire terminé : `tsc --noEmit -p tsconfig.app.json` sur la copie indépendante, code de sortie 0.
