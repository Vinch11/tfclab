# TFCL G-Index — contrat d'observation ASR/APR, v1 recherche (20/12/2026)

**Aucune validation du G-Index ni de Goal Fit, aucun déploiement.** Suite aux résultats des étapes 89–92, ouvrir un chemin descriptif distinct du score expérimental. Le lecteur ne remplace ni VLamax, ni CS/CP, ni VMA/PMA, ni jugement du coach. Il ne propose aucun limiteur, rang, catégorie, zone, séance, probabilité de réussite ou score 0–100.

## Ce qui est calculable

[Sandford, Laursen & Buchheit, 2021](https://doi.org/10.1007/s40279-021-01523-9) définissent la réserve de vitesse/puissance à partir des extrêmes mécaniques maximaux et de l'ancrage aérobie maximal. L'ASR/APR renseigne un écart mécanique; elle ne sépare pas les contributions phosphagène, glycolytique et oxydative, et ne mesure pas un débit glycolytique. Le [travail de Sandford et al. sur les coureurs de demi-fond](https://doi.org/10.1123/ijspp.2018-0163) étudie des profils spécifiques; ne pas en dériver des seuils pour marathon, vélo ou triathlon.

| Discipline | Ancre courte | Ancre longue | Observation |
|---|---|---|---|
| CAP | MSS mesurée radar lors d'un sprint maximal répété et revu | vitesse associée à VO₂max mesurée par échanges gazeux suivant un protocole revu | ASR = MSS − vVO₂max, km/h |
| Vélo | MPP mesurée lors d'un sprint maximal répété et revu, puissance contrôlée | MAP associée à VO₂max d'un test gazeux revu, à frais | APR = MPP − MAP, W |

Le ratio courte/longue décrit les **mêmes** deux ancres; ne pas le compter comme une preuve supplémentaire ni le traiter comme un score. Exemple fictif : MSS 28 km/h, vVO₂max 17 km/h, ASR 11 km/h. Un autre coureur avec MSS 25 et vVO₂max 14 a la même ASR mais des capacités absolues différentes. Aucune conclusion « explosif », « endurant », glycolytique ou d'adéquation à l'objectif ne suit de l'écart seul. MPP 850 W et MAP 350 W donnent APR 500 W dans un exemple fictif; ce n'est pas W' ni une puissance glycolytique.

## Admission descriptive, pas certification

Le prototype `research/historical-physiology/mechanicalReserveObservation.mjs` exige deux tests maximaux distincts avec même sujet, bloc d'évaluation et contexte compatible (attestations appelant), même sport et unités exactes. Deux dates ISO distinctes ou identiques, non futures par rapport à la date d'analyse; le rapprochement de 14 jours maximum est une **convention exploratoire prudente, non validée**, sans prétendre à une péremption physiologique. Des tests anciens peuvent rester affichés avec leur âge exact, jamais traités comme état actuel. L'ancrage long doit être à frais, pas P5, un test après charge, CP/CS/FTP ou une VMA déduite d'un record; le test TFCL 6 min peut rester une observation utile séparée mais ne satisfait pas ce contrat strict de vVO₂max gazeuse. Le sprint doit provenir d'un protocole revu avec répétition; une valeur brute de 815 W/1 s n'est pas admissible. La définition temporelle exacte MPP et la répétabilité de la procédure devront être gelées par appareil avant toute étude de validité.

Le prototype ne vérifie pas la véracité des attestations d'entrée, ni les fichiers originaux, la calibration capteur, la cohérence du choix de contexte ou les permissions. Toujours `evidenceStatus: caller_attested_not_independently_verified` et `uncertainty: not_calibrated`. Sortie limitée aux deux ancres, dates, différence et ratio; aucune clé sujet, séance ou contexte, aucun export IA. Si les preuves sont incomplètes ou incohérentes, abstention explicite sans valeur dérivée. Aucune intégration Nolio, snapshot, Compass, Brief, IA/DET ou zones; le verrou scientifique reste fermé. Les ancres préexistantes ne sont ni effacées ni changées.

## Tests logiciels et limites

```sh
node --test research/historical-physiology/mechanicalReserveObservation.test.mjs
```

39 cas synthétiques : calcul CAP/vélo, unité/sport/sujet/contexte/effort, mauvais types et dates, pic isolé, P5 et rampe après charge, abstention, âge et absence de mutation, refus d'injection d'un score ou de permissions, absence de clés privées dans le JSON. **39/39 réussis localement**, pas une preuve physiologique, pas un audit de serveur ni déploiement. La source et la suite de tests sont autonomes, hors bundle.

## Prochain test scientifique

Avant les données cibles, geler un protocole de sprint et de rampe indépendants, répétabilité des deux ancres par sport/appareil, puis une cible réellement distincte (performance ultérieure comparable). Comparer ancre aérobie seule, ancre courte seule, les deux ancres, et une (seule) représentation ASR/APR; étudier l'apport incrémental et ne pas additionner des transformations redondantes. Réserver athlètes, temps, centres indépendants, vérifier erreur individuelle et intervalles; comparer les décisions d'experts à l'aveugle. Tester à part le signal de Goal Fit lié à une ambition déclarée. L'article de demi-fond ne fournit pas une norme TFCL générale. Aucun seuil pour le G-Index n'est fixé à partir de ces exemples. Les gates des étapes précédentes restent inchangés.
