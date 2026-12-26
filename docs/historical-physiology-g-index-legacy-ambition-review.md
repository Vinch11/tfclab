# G-Index — reprise fidèle des grilles TFCL : revue coach hors production

26/12/2026 · PR #595 · [Protocole gelé avant exécution](../research/historical-physiology/g_index_legacy_ambition_translation_protocol.md) commit 9725437691faaa0a156171ea05686a04b54faa04 · [Prototype exécutable](../research/historical-physiology/gIndexLegacyAmbitionReview.mjs) commit 9619935447c4306ed2f9fe95c5523bc7407320c0.

**Décision de Vince :** conserver le calcul de VLamax estimée existant comme candidat G-Index; retrouver l'ancienne grille objectif/ambition comme base de travail sans la considérer comme validée. Pas de nouveau modèle ni de score 0–100. Aucun remplacement en production ni calcul de plan.

## 1. Résultat concret

Les 32 cellules directes de l'ex-table TFCL ont été retrouvées dans le blob Git `d2efff28...` (pas réestimées, pas de révision de seuil). Comparaison au repère canonique actuellement appelé par TFCL : **0/32 identiques, 12/32 plages strictement disjointes** (2/16 CAP, 10/16 vélo). 16 recouvrements partiels, 1 contact de bord, 2 anciennes plages contenues dans le canonique, 1 canonique contenu dans l'ancienne. Pour chaque objectif, les quatre plages historiques distinctes descendent avec l'ambition (24/24 transitions adjacentes, toutes se recouvrent). Il existe donc une différence arithmétique réelle de la grille ancienne selon l'ambition ; **cela ne prouve aucune différence physiologique ou utilité individuelle**.

## 2. Grille réellement retrouvée

Toutes les valeurs sont des **repères historiques non calibrés**, sur l'échelle numérique héritée de l'estimateur. Les quatre colonnes sont extraites sans transformation des clés internes `finisher`, `age_group`, `competitor`, `elite` ; les libellés de ces clés sont ceux de TFCL 2.1. La colonne canonique exécute la source actuelle et ne distingue pas l'ambition.

| Sport / objectif | Découverte | Confirmé | Compétiteur | Qualifiable | Canonique actuel |
|---|---:|---:|---:|---:|---:|
| CAP 5 km | 0,65–0,90 | 0,55–0,82 | 0,48–0,72 | 0,40–0,62 | 0,35–0,70 |
| CAP 10 km | 0,60–0,85 | 0,50–0,75 | 0,42–0,65 | 0,35–0,55 | 0,35–0,60 |
| CAP semi | 0,55–0,80 | 0,45–0,70 | 0,38–0,58 | 0,32–0,50 | 0,35–0,48 |
| CAP marathon | 0,45–0,70 | 0,35–0,55 | 0,30–0,48 | 0,25–0,40 | 0,28–0,42 |
| Vélo tri sprint | 0,65–0,95 | 0,60–0,90 | 0,55–0,82 | 0,50–0,75 | 0,28–0,49 |
| Vélo tri olympique | 0,60–0,85 | 0,55–0,75 | 0,48–0,68 | 0,42–0,60 | 0,25–0,40 |
| Vélo 70.3 | 0,40–0,65 | 0,35–0,55 | 0,30–0,48 | 0,26–0,42 | 0,22–0,38 |
| Vélo IM | 0,35–0,60 | 0,30–0,50 | 0,28–0,45 | 0,25–0,38 | 0,20–0,34 |

- Pas de cinquième cellule directe « Elite » (`world_class`) : le multiplicateur hérité n'est **pas** appliqué. Ni interpolation ni déduction du chrono; l'ambition est un choix explicite. Les intervalles ne sont pas des normes par âge/sexe/niveau.
- Triathlon : lecture historique du repère comme vélo dans le code (convention, pas preuve d'une calibration vélo) ; pas de transfert vers CAP en triathlon ni natation. Pas de vélo pur ou trail dans ce périmètre.
- Le point idéal historique est exclu. Écart signé à la plage : négatif en dessous, positif au-dessus, nul dedans. Aucun conseil de faire varier le G-Index sur la base de cet écart.

## 3. Exemple de fonctionnement fidèle, sans changer l'athlète

**Deux fixtures arithmétiques** (aucun athlète réel, aucune erreur empirique). Le module V2 natif inchangé est appelé une fois par fixture, sans facteurs ni historique précédent, pour produire sa plage heuristique d'estimation.

- CAP 0,67, plage 0,61–0,73 → la classe native « Explosif » reste unique dans cette plage; traduction de travail « Très élevé ». La classe ne change jamais quand l'objectif ou l'ambition change.
- Vélo 0,45, plage 0,39–0,51 → « Profil équilibré » natif. Le vélo ne comporte que quatre catégories; pas de cinquième inventée.
- Si une plage franchit un seuil de catégorie, le profil est indéterminé; si elle franchit une borne du repère historique, la position est « recouvrement ambigu ». Les classifications et positions ci-dessous n'ont **aucune valeur normative ou décisionnelle**.

| Contexte | Ambition | Ancien repère | Position de la plage de l'estimation | Écart signé possible au repère ancien | Position au repère canonique |
|---|---|---:|---|---:|---|
| CAP 5 km | Découverte | 0,65–0,90 | recouvrement ambigu | -0,04 à 0,00 | recouvrement ambigu |
| CAP 5 km | Confirmé | 0,55–0,82 | dans la plage | 0,00 à 0,00 | recouvrement ambigu |
| CAP 5 km | Compétiteur | 0,48–0,72 | recouvrement ambigu | 0,00 à 0,01 | recouvrement ambigu |
| CAP 5 km | Qualifiable | 0,40–0,62 | recouvrement ambigu | 0,00 à 0,11 | recouvrement ambigu |
| CAP semi | Découverte | 0,55–0,80 | dans la plage | 0,00 à 0,00 | au-dessus |
| CAP semi | Confirmé | 0,45–0,70 | recouvrement ambigu | 0,00 à 0,03 | au-dessus |
| CAP semi | Compétiteur | 0,38–0,58 | au-dessus | 0,03 à 0,15 | au-dessus |
| CAP semi | Qualifiable | 0,32–0,50 | au-dessus | 0,11 à 0,23 | au-dessus |
| CAP marathon | Découverte | 0,45–0,70 | recouvrement ambigu | 0,00 à 0,03 | au-dessus |
| CAP marathon | Confirmé | 0,35–0,55 | au-dessus | 0,06 à 0,18 | au-dessus |
| CAP marathon | Compétiteur | 0,30–0,48 | au-dessus | 0,13 à 0,25 | au-dessus |
| CAP marathon | Qualifiable | 0,25–0,40 | au-dessus | 0,21 à 0,33 | au-dessus |
| Vélo 70.3 | Découverte | 0,40–0,65 | recouvrement ambigu | -0,01 à 0,00 | au-dessus |
| Vélo 70.3 | Confirmé | 0,35–0,55 | dans la plage | 0,00 à 0,00 | au-dessus |
| Vélo 70.3 | Compétiteur | 0,30–0,48 | recouvrement ambigu | 0,00 à 0,03 | au-dessus |
| Vélo 70.3 | Qualifiable | 0,26–0,42 | recouvrement ambigu | 0,00 à 0,09 | au-dessus |
| Vélo IM | Découverte | 0,35–0,60 | dans la plage | 0,00 à 0,00 | au-dessus |
| Vélo IM | Confirmé | 0,30–0,50 | recouvrement ambigu | 0,00 à 0,01 | au-dessus |
| Vélo IM | Compétiteur | 0,28–0,45 | recouvrement ambigu | 0,00 à 0,06 | au-dessus |
| Vélo IM | Qualifiable | 0,25–0,38 | au-dessus | 0,01 à 0,13 | au-dessus |

Exemple concret : même CAP 0,67, semi Découverte = plage de l'estimation entièrement dans l'ancien repère; semi Qualifiable = entièrement au-dessus. Le canonique actuel place les deux au-dessus. Même vélo 0,45, IM Découverte = entièrement dedans, IM Qualifiable = au-dessus; le canonique place les deux au-dessus. C'est l'effet recherché d'un contexte séparé, exécuté **avec les nombres retrouvés** ; pas une validation des deux verdicts.

## 4. Reproduction et contrôle d'isolation

Depuis le checkout de recherche au commit du runner, Node 24 (24.24.0 dans la passe) :

```bash
node --check research/historical-physiology/gIndexLegacyAmbitionReview.mjs
node --experimental-strip-types research/historical-physiology/gIndexLegacyAmbitionReview.mjs . > /tmp/gindex-review.json
```

Le runner vérifie les six blobs source avant lecture et extrait la table historique (pas de copier-coller des valeurs dans le prototype). 120 vérifications techniques réussies, trois sorties identiques (SHA256 `19a32ecad758e4af2ccaa0fd65a1779408edfd82eeaa0d343f68b51dcba360d1`). Blob altéré : exit 1, zéro octet de résultat. Lecture d'une sortie native cohérente, invariance du profil sur 20 combinaisons-exemples, absence de comparaison y compris contexte non répertorié, world_class, sport incohérent, labo verrouillé, estimation manquante/contradictoire ou warning de variation. L'entrée chrono explicite dans une fixture ne modifie ni profil ni repère (non calibré). La VLamax de laboratoire reste distincte. Les verrous sont constants, le module autonome n'est appelé par aucun fichier produit. Seules additions dans research et docs; aucun fichier stable ou produit modifié.

## 5. Portée scientifique et suite

Le calcul n'a pas été refait. Le repère ancien et le repère actuel sont deux hypothèses historiques substantiellement différentes, pas deux validations concurrentes. L'[audit source du 18/11](https://github.com/Vinch11/tfclab/blob/6921987fd14c43aa63943d45745623b30e43af8e/docs/target-calibration.md) l'établit explicitement. Les références [Quittmann et al. 2021](https://doi.org/10.1055/a-1273-7589) (18 triathlètes, protocoles répétés distincts vélo/course) et [Quittmann 2025/2026](https://doi.org/10.1007/s00421-025-06022-7) justifient notamment la distinction par sport/protocole et la prudence sur l'application, pas les coupures numériques par objectif et ambition. La marge native n'est pas un intervalle probabiliste validé.

**Statut :** 0 individu nouveau, aucune calibration, aucune classe ou zone admise scientifiquement, aucune revue coach indépendante. Résultats négatifs antérieurs du modèle inchangés. Cette étape donne un comparateur historique désormais directement exécutable, et non une candidature de diagnostic. Prochaine action scientifique : utiliser cette transposition sur une nouvelle source licite appariée, protocole compatible et ancre strictement antérieure ; mesurer erreur individuelle, abstention, couverture, reproductibilité et décisions réservées par contexte/ambition. Pas de nouveaux seuils ni répétition des grilles sans données. Toute intégration Compass/Brief sera autorisée séparément selon preuves, aucun changement classement, IA/DET, plans, zones, séances, Nolio, stable, fusion, activation ou déploiement.
