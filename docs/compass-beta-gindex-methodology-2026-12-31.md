# G-Index TFCL Bêta — audit de structure, 31 décembre 2026

**Statut :** audit mathématique et traçabilité, pas validation clinique ou
physiologique. La Bêta ne prescrit rien ; la version Stable reste inchangée.
Aucune donnée d'athlète TFCL n'est incluse dans cette note.

## Vélo : séparer la preuve mécanique du modèle historique

Le rejeu historique appelle une régression CP sur des efforts de 30, 60 et
300 s. Le protocole CP/CS de TFCL exclut les efforts vélo de moins de 120 s
et utilise la plage 120–900 s. La littérature CP privilégie des efforts
sévères sur plusieurs minutes, avec le sprint traité séparément [1].
Cela motive une distinction structurelle ; il ne s'agit pas d'une preuve
que toute extrapolation à partir de courtes durées est impossible.

### Stress-test sur marges publiées

Les percentiles par durée de Valenzuela et al. [2], tableau 1, 144 cyclistes
professionnels masculins, ont été assemblés en cinq scénarios mathématiques.
Le FTP du scénario est arrondi à 95 % de P1200 (convention historique),
**pas une FTP mesurée**. Chaque ligne combine des marges indépendantes :
elle ne représente ni un individu ni une distribution conjointe. Ne pas
utiliser ces valeurs comme normes TFCL ou catégories glycolytiques.

| Percentile marginal | P5s W | P30s W | P60s W | P300s W | P1200s W | FTP scénario W | CP court calculé W |
|---|---:|---:|---:|---:|---:|---:|---:|
| 10 | 995 | 707 | 580 | 432 | 369 | 351 | 399 |
| 25 | 1091 | 766 | 617 | 450 | 387 | 368 | 412 |
| 50 | 1202 | 831 | 677 | 472 | 403 | 383 | 428 |
| 75 | 1344 | 947 | 744 | 503 | 426 | 405 | 449 |
| 90 | 1529 | 1040 | 820 | 531 | 453 | 430 | 468 |

Reproductibilité : appeler `computeVLamaxBikeV2Enhanced` avec
`ftp=Math.round(P1200*.95), pmax_5s=P5s, p30s_w=P30s,
p60s_w=P60s, map5min_w=P300s`. Les cinq scénarios déclenchent
`CP_FTP_GAP`, qualité historique `implausible`, écarts 38–48 W. Cet
exercice montre une sensibilité structurelle, pas sa fréquence chez des
athlètes réellement testés.

Conséquence Bêta : les rapports mécaniques P30/FTP et P60/FTP sont
calculés avant la mutation des verdicts CP historiques, seulement avec
des puissances documentées, maximales et de dates compatibles. La CP
historique indisponible ne peut pas obtenir « rejeu strict ». La CP
confirmée d'un dossier reste une preuve distincte et n'est pas injectée
dans l'ancien estimateur. Aucun seuil de profil, classement ou vote
indépendant n'est ajouté.

## CAP : discontinuité de l'estimation historique

Stress-test reproductible via `estimateVLamaxCap` :
VMA = 14, 15, ..., 22 km/h ; vitesse soutenue/VMA = .75, .80, .85, .90,
.95, avec `paceThresholdSecPerKm = 3600/(VMA*ratio)`.
Comparer le sprint 15 s déclaré à 139,99 et 140,00 m. Dans 45/45
scénarios, la valeur native diminue : 36 sauts de -0,07 et 9 de -0,06.
Par exemple à VMA 17 km/h et ratio .85, 0,56 → 0,49.

Le segment linéaire historique (-.5066 + .0142*d) atteint le plateau
.95 vers 102,58 m mais reste appliqué jusqu'à 140 m. Écrêter le segment,
réinterpoler ses bornes ou modifier le plateau sont des corrections
mathématiques différentes, sans calibration physiologique permettant d'en
choisir une. Ne pas modifier arbitrairement les coefficients. Le garde-fou
CAP reste actif.

La Bêta peut néanmoins montrer la vitesse **moyenne** documentée sur 15 s
divisée par la VMA documentée du même bilan, sur dates compatibles. Ce
n'est ni la vitesse maximale instantanée, ni l'ASR, ni un G-Index, ni un
indicateur indépendant de ses entrées. Même si l'allure soutenue manque,
ce ratio descriptif peut être disponible. Pas de norme ou de rang.

## Validité externe et critères avant activation d'un rang

- [1] Leo et al. (2022), revue des protocoles puissance–durée et CP, DOI
  [10.1007/s00421-021-04833-y](https://doi.org/10.1007/s00421-021-04833-y).
- [2] Valenzuela et al. (2022), DOI
  [10.1123/ijspp.2021-0263](https://doi.org/10.1123/ijspp.2021-0263).
  Marges descriptives, pas validation externe individuelle.
- Ferguson et al. (2023), DOI
  [10.1371/journal.pone.0280658](https://doi.org/10.1371/journal.pone.0280658).
  Données de cyclistes de sprint, durées publiées différentes de celles
  du modèle natif ; ne pas interpoler les durées manquantes comme si
  elles étaient mesurées, ni inventer une FTP.
- Quittmann et al. (2019), jeu de données CC BY 4.0
  [10.17632/ftrbvh82f6.1](https://doi.org/10.17632/ftrbvh82f6.1) :
  sprint et accumulation lactique en course. Le catalogue est accessible,
  mais le téléchargement du fichier n'a pas abouti lors de cet audit.
  Aucune conclusion chiffrée individuelle n'en est tirée.

Une validation de construction de la signature exige des paires
individuelles documentées de toutes les entrées, une mesure de référence
adaptée à la question (signature plutôt qu'identité à VLamax), un
échantillon indépendant et des protocoles comparables. Évaluer sa
stabilité, sa robustesse aux données manquantes, sa capacité à
discriminer des profils à FTP/CS équivalentes et, surtout, sa valeur
ajoutée décisionnelle au-delà des ratios existants, W′/D′, durabilité et
Goal Fit. Sans ces preuves, ne pas forcer une place dans la hiérarchie,
une cible selon l'ambition ou une prescription. Ne pas imposer de
nouveaux tests à l'athlète pour ce chantier ni utiliser une cohorte fermée.

La reproductibilité informatique et la fidélité des quatre surfaces
sont des critères distincts de cette validation externe.

## Ajout : discontinuité de pondération vélo au rejeu strict

Un stress-test supplémentaire isole la frontière *existante* de
`computeScoreG` : FTP / puissance 5 min > 0,85 déclenche la pondération
« hybrid », sinon « pure ». Il ne suppose pas de catégorie physiologique.
Grille synthétique reproductible dans `bikeTierBoundary.test.ts` :
FTP 250/270/300 W, P5 s/FTP 3,1/3,8/4,6/5,4 ; P60 s/FTP
1,22 à 1,86 par pas de 0,08 ; P30 s/FTP 1,35 à 2,35 par pas de 0,10 ;
P300 = plancher(FTP/.85) puis +1 W ; arrondir les watts, exclure
les courbes non monotones. Étiquettes de preuve fictives identiques.

- 912 paires restent après contrôle d'ordre. Avant le correctif, 48
  paires ont **deux** sorties de rejeu strict ; les 48 changent entre les
  deux watts adjacents (saut maximal absolu de 0,05).
- Sur ces 48 paires × 16 objectifs/ambitions directs, 65 comparaisons
  historiques passent de « position indéterminée » à « au-dessus des
  deux repères ». Ce sont des cas de stress construits à la frontière,
  non une fréquence des erreurs dans une population.
- Exemple : FTP 250 W, P5 s 775 W, P30 s 563 W, P60 s 425 W.
  P300 294 → 295 W produit 0,46 → 0,51, enveloppes heuristiques
  0,39–0,53 → 0,44–0,58 ; contexte 70.3 / palier interne `elite`.
  La différence est très disproportionnée par rapport à la modification
  numérique d'une seule entrée. Aucune mesure clinique n'est en jeu.
- Autre balayage synthétique (mêmes FTP, P5 s et P300 repris à
  1,10/1,15/1,20/1,25/1,30/1,35 fois FTP ; accroître P30 et P60 de 5 W
  ensemble) : 4 944 paires monotones, seulement 292 avec deux rejeux
  stricts ; 92 hausses, 200 plateaux à la résolution de sortie, aucune
  baisse parmi ces 292. Pas de preuve de discrimination externe.

Le lecteur Bêta conserve le point natif et son enveloppe, mais vérifie
un watt adjacent sur les champs FTP ou P300 quand cette modification
franchit la **branche historique** et change la sortie. À ce voisinage
numérique observé, les comparaisons directionnelles sont neutralisées ;
les ratios mécaniques et toutes les preuves restent intactes.
Le test de sensibilité n'est ni une mesure alternative, ni un intervalle
d'incertitude, ni une tolérance de capteur, ni un nouveau seuil
physiologique. Hors voisinage, le statu quo ne constitue pas une preuve
de stabilité globale. Pas de changement de l'algorithme historique ni des
tables ni de l'autre moteur.

### État des données externes consultées

- Quittmann (2026), revue de 60 articles, DOI 10.1007/s00421-025-06022-7 :
  lien avec la performance de sprint, utilité prédictive à partir d'une
  minute encore incertaine ; aucune validation des pondérations TFCL.
- Dunst et Meixner (2026), « Time-resolved energy-share reconstruction
  of individual glycolytic flux kinetics reveals duration-dependent bias
  in elite sprint cycling », PMCID PMC13751721 : reconstruction sur
  17 pistards élite à partir de sprints isocinétiques de 12 et 60 s,
  puissance, échanges gazeux, NIRS et lactate. Le protocole est très
  différent des champs TFCL et ne justifie ni une correction universelle,
  ni une conversion G-Index → VLamax. Aucun fichier individuel exploité.
- du Plessis et al. (2022), DOI 10.5061/dryad.76hdr7sxv : données de
  tests sévères à charge constante 2/4 min, puissance de sprint avant
  et après l'effort, VO2. Ce protocole ne fournit pas les mesures
  conjointes FTP / P5 s / P30 / P60 / P300 du modèle TFCL.
  Le catalogue consulté indique de se connecter pour télécharger.
  Aucune interpolation ni participation fermée utilisée.

Ces publications confortent la distinction entre preuve mécanique et
signature glycolytique, mais ne permettent pas de sélectionner de
nouveaux coefficients ou de classer selon l'ambition.
