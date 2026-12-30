# TFCL · lecture croisée des limiteurs (recherche isolée)

Demande Vince, 29–30 décembre 2026 : conserver le workflow Testing Days et la fonction de limiteur à part entière de la dominante glycolytique, améliorer la lecture différentielle et rendre l'évolution comparable au stable. A terme, deux modes de la même application doivent partager le même dossier athlète et les mêmes actions ; le mode sélectionné ne doit jamais dupliquer les dossiers ni altérer les observations. La bêta doit présenter Compass, hiérarchie, rapports et Brief enrichis.

## Livrable de recherche, pas une intégration stable

- Module `differentialLimiterReview.mjs`: G-Index toujours visible comme piste distincte, lecture séparée de la réserve mécanique, capacité aérobie, CP/PMA ou CS/VMA, TTE et durabilité ; borne inférieure et découplage proxy restent distincts.
- Projection commune de l'aperçu coach et affichage HTML / harnais React existant, textes coach et athlète dans l'aperçu Brief local. Rien n'est ajouté au Testing.
- `differentialGIndexReplay.mjs`: utilise le calcul natif épinglé via `gIndexLocalCoachReplay.mjs`, sans modifier ses coefficients. Conserve les écarts signés aux deux repères historiques; seul un intervalle heuristique entièrement au-dessus ou en dessous des deux repères donne une piste directionnelle expérimentale. Un désaccord, une frontière, une entrée refusée ou un contexte incomplet reste indéterminé. Ni seuil, ni score, ni poids ni classification ajoutés.
- Pas de classement prescriptif : la hiérarchie stable reste intacte, un G-Index non admis ne peut occuper un rang calculé. Il reste potentiellement rang 1, 2 ou 3 à terme quand la validité et la pertinence pour le but seront établies.
- N'exécute pas de nouveau test obligatoire ni de saisie supplémentaire dans l'app. Pas d'appel réseau ni de données réelles ou de plan exporté. Les vues de rapport sont des extraits de recherche, pas des modifications des rapports de production. L'interface de comparaison stable/bêta réelle doit être testée indépendamment ; ce commit ne crée pas une route de production.
- Aucun déploiement, fusion, modification des zones, rangs ou plans. La PR de recherche reste non admise.

## Validation logicielle

9 tests ciblés nouveaux/partagés réussis, 20 tests de non-régression de projection existants réussis, 0 échec. Contrats testés sur cas fictifs uniquement. Compilation React complète, rendu navigateur, persistance, environnement bêta réel, critères scientifiques et activation non vérifiés ici. Le lecteur de comparaison ne prouve pas l'aptitude individuelle et ne s'applique pas aux résultats réels sans validation.

## Sources de la démarche

Quittmann et al. 2025, PMID 41171430 (validité de la VLamax non établie pour la prédiction ≥1 min); Sitko et al. 2022, PMID 35835698 (temps à FTP estimée variable, mesurer séparément); Maunder et al. 2021, PMID 33886100 (durabilité distincte des caractéristiques à frais); Kolsung et al. 2020, DOI 10.3389/fphys.2020.01098 (effort variable différent de l'effort constant, sans diagnostic de glycolyse individuelle).


## Contre-vérification du calcul natif du brouillon Lovable — 30/12/2026

Rejeu JavaScript/TypeScript local (Node 24) des fonctions natives extraites du **commit de brouillon `fcb1c260679504254c9159cf88954e30f84e29c2`**, sans modifier leurs coefficients ni leurs branches exécutables. Seuls import type-only et résolution d'extensions ont été adaptés au moteur Node. Ce sont des cas artificiels d'arithmétique et non des mesures d'athlètes ou une validation scientifique. Le C1 vélo a le même blob que la branche épinglée (`0127f08527eae65784d56f64e36577c6cd35d588`), le C0 CAP est une version différente (`bd932a34627e15ad117fef40da66dc1fa10e4c1f`).

### Bike Day sans P60 ni Pmax5s présumée

FTP 300 W, puissance 5 min 350 W, qualité protocole fixée à 3 pour le rejeu, pas de TTE, VO₂max ni poids. Aucune conversion 10 s → 5 s.

| P30 (W) | Sortie native | Enveloppe heuristique | Qualité CP native |
|---:|---:|---:|---|
|450|0,34|0,24–0,44|implausible ; P30 écartée du Score G|
|550|0,34|0,24–0,44|implausible ; P30 écartée du Score G|
|650|0,39|0,29–0,49|suspecte ; poids réduit|
|750|0,43|0,33–0,53|suspecte ; poids réduit|
|850|0,47|0,37–0,57|suspecte ; poids réduit|
|950|0,50|0,40–0,60|suspecte ; poids réduit|

La présence de `components.r30` ou `S30` **ne suffit pas** à prouver que le signal est utilisé : lorsque la qualité CP est « implausible », la formule supprime les indices courts malgré la présence de leurs ratios. À FTP 300 W et P5 420 W, la sortie native est 0,79 pour P30 de 470 à 1020 W par pas de 100 W, avec qualité CP implausible dans les sept cas : preuve logicielle que le résultat numérique ne démontre pas à lui seul une distinction de profils. Pour P5 330 W, la sortie passe de 0,35 à P30 730 W à 0,20 à P30 830 W (CP implausible, exclusion de P30). **Refus d'interprétation dans la bêta** : aucune catégorie ou adéquation quand P60 manque ou un signal est écarté ; ne pas demander de test supplémentaire. Les P30 et P5 observées restent visibles indépendamment, sans prétendre mesurer la glycolyse.

### CAP : anomalie toujours présente dans la version du brouillon

VMA 18 km/h, allure seuil 240 s/km, pas d'autres entrées, sprint 15 s : 85 m → 0,47 ; 115 m → 0,55 ; 130 m → 0,58 ; 139,99 m → 0,58 ; 140 m → 0,51 ; 145 m → 0,51. Le saut descend de 0,07 lorsque le sprint augmente de 0,01 m. La valeur est impropre au classement glycolytique dans cette version. Maintenir le sprint et la fraction d'utilisation comme observations distinctes ; ne pas modifier la formule au hasard.

### Conséquence pour le développement

Un nouveau Compass peut exposer ces différences, la provenance, la couverture partielle, les contraintes et les données écartées sans rendre le diagnostic prescriptif. Le G-Index doit rester une piste autonome et potentiellement prioritaire après admission ; aucun résultat arithmétique ne justifie à lui seul une hiérarchie. Les mêmes contrôles doivent être partagés par Compass, limiteurs, rapports et Brief. Aucun test supplémentaire, aucune écriture de dossier, aucune fusion/publication.
