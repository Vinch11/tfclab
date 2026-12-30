# G-Index candidat vélo — épreuve de falsification du chemin inverse MLSS natif (Poffé 2024)

26/12/2026, reprise 3d0f33d8d943da79abcff44499e25972c97dc905. [Protocole gelé](../research/historical-physiology/poffe_native_mlss_inverse_protocol.md) commit 481805a3fdf7d73c17a62ecd6d986089bd7d71dc avant lecture des valeurs pour cette analyse, correctif technique extraction 46630b3b + 76a45ae0 avant calcul; adaptateur de résolution dépendance sans modification native de20310b; sérialisation booléenne da32da9a. Résultat **négatif primaire**, pas une calibration ni une nouvelle cohorte, pas un jugement sur la fusion vélo complète.

## Source, provenance et indépendance
Poffé et coll. (2024), [DOI 10.3389/fspor.2024.1376876](https://doi.org/10.3389/fspor.2024.1376876), [article officiel](https://www.frontiersin.org/journals/sports-and-active-living/articles/10.3389/fspor.2024.1376876/full), méthodes §§2.3–2.5. Supplément auteur CC BY, Datasheet1.pdf, acquisition licite confirmée et SHA256 `2ce3b5b0443f00c23087cfce2510408265b71a6b167e775c3113a779062f1953`. 31 adultes documentés dans 2 cohortes historiques (19 Weber 2003 hommes, 12 Kleinschmidt 2004 femmes), 28 exploitables : Weber 19/19, Kleinschmidt 9/12 (1 conflit de cellule requise enveloppée, 2 données manquantes/non numériques); aucune imputation. Référence publiée vLAmax par sprint isocinétique nominal 15 s, prélèvements avant et pic après, temps alactique estimé par baisse de puissance de 3,5 %. MLSS observée en efforts constants distincts (20 min Weber, 30 min Kleinschmidt, augmentation lactate <0,2 mmol/L sur les dix dernières minutes), VO₂max par rampe avec gaz respiratoires, masse. **Aucune utilisation de MLSS_INSCYD**, dérivée notamment de la référence; aucun MAP_Ramp assimilé à P5min, ni FTP substituée. Dates individuelles et répétitions non attestées; pas de démonstration historique, ni de flux glycolytique direct, ni d'équivalence de tous les protocoles VLamax. Ce n'est pas le test précédent du delta lactate pré/pic à partir de la mécanique du même sprint.

Chemin exact `calibrateVLamaxFromMLSS` (inverse analytique alpha 1,98, efficacité native 0,23, sans MAP observée) puis `computeVLamaxV2` source estimation vélo sans antécédent, code stable lu à 6921987fd14c43aa63943d45745623b30e43af8e, empreintes imposées (y compris dépendance Economy). **Le code indique Weber 2003 comme une source parmi ses 44 profils de recalage.** Cet ensemble masculin n'est donc pas indépendant garanti du modèle, et l'amélioration éventuelle n'est pas une validation. Kleinschmidt est l'épreuve primaire, mais l'inventaire exact des 44 profils n'est pas attesté, donc ce groupe n'est pas non plus prouvé externe. Les deux groupes viennent de la même publication/source de recherche, le sexe et le protocole sont confondus. L'ancrage lactaté du sprint est distinct des entrées, pas de fuite directe par l'équation du sprint. 

Contrôle de qualité publié : concordance de vLAmax tabulée à ±0,02 avec (pic–pré)/(durée effectivement tabulée–t_alac) : **9/9 Kleinschmidt mais 2/19 Weber** (durée fixe 15 s : 2/9 et 4/19). Seulement 1/9 et 2/19 durées dans 15±0,1 s. La divergence de Weber n'est pas résolue; la référence tabulée reste exactement celle préenregistrée, aucun recalcul/substitution, mais la qualité de Weber est incertaine, donc même les comparateurs appris dessus restent exploratoires et ne sont pas un standard fiable. Le résultat primaire natif sans ajustement n'en dépend pas. Pas de test additionnel de sous-groupe strict à ces effectifs.

## Résultats agrégés
MAE, RMSE, biais (estimé − référence), maximum absolu en mmol/L/s sur référence tabulée, bandes vélo héritées 0,35/0,55/0,75. La plage est une **marge native heuristique**, pas un intervalle probabiliste. Comparateurs simples B0 médiane, B1 MLSS/kg, B2 VO₂abs, B3 MLSS/MAP théorique, B4 VO₂abs + MLSS/MAP théorique, OLS hors groupe; aucune estimation dans le propre groupe, mais référence d'apprentissage Weber incertaine.

### Primaire Kleinschmidt (n=9; apprentissage des seuls comparateurs sur Weber n=19)
| Modèle | MAE | RMSE | Biais | Max abs. | Exact/adjacent/non adjacent (centre) |
|---|---:|---:|---:|---:|---:|
| B0 | 0,140 | 0,165 | +0,102 | 0,280 | 4/5/0 |
| B1 | 0,203 | 0,238 | +0,203 | 0,422 | 1/6/2 |
| B2 | 0,299 | 0,332 | +0,299 | 0,550 | 0/4/5 |
| B3 | 0,068 | 0,094 | +0,068 | 0,213 | 6/3/0 |
| B4 | 0,065 | 0,092 | +0,065 | 0,210 | 6/3/0 |
| P natif | 0,153 | 0,176 | −0,149 | 0,340 | 4/4/1 |

P MAE brute avant V2 0,151; effective 0,153. Gain relatif face à B4 −134,68 % (erreur 2,35 fois plus grande), seulement 2/9 individus améliorés (seuils +10 % et ≥70 % : échec). Important : ce comparateur a appris sur des références de qualité incertaine; **aucune proposition de remplacement B4**. Le biais et couverture du modèle natif sont observés indépendamment de ce benchmark. Plage : **1/9 (11,1 %) couverts**, IC95% binomial descriptif [0,28%; 48,25%], largeur médiane 0,12. Aucun cas clampé aux bornes, ni fraction hors domaine; le résultat ne s'explique pas par une saturation. **2/9 classes mathématiquement déterminées, 0 exactes, 2 adjacentes, 7/9 indéterminées**. Même abstention stricte aux frontières ne suffit pas à rendre les catégories correctes. Centre 1/9 non adjacente. Distribution référence : 0/5/4/0, pas d'épreuve des classes extrêmes.

Matrice centre (référence lignes, prédiction colonnes, ordre faible → élevé) : `[[0,0,0,0],[2,3,0,0],[1,2,1,0],[0,0,0,0]]`.

### Weber (n=19; comparateurs appris seulement Kleinschmidt n=9; diagnostic potentiellement contaminé)
| Modèle | MAE | RMSE | Biais | Max abs. | Exact/adjacent/non adjacent (centre) |
|---|---:|---:|---:|---:|---:|
| B0 | 0,137 | 0,165 | −0,083 | 0,335 | 6/10/3 |
| B1 | 0,174 | 0,203 | −0,169 | 0,381 | 6/10/3 |
| B2 | 0,124 | 0,159 | +0,042 | 0,373 | 8/9/2 |
| B3 | 0,094 | 0,110 | −0,069 | 0,242 | 10/9/0 |
| B4 | 0,101 | 0,116 | −0,077 | 0,251 | 10/9/0 |
| P natif | 0,070 | 0,087 | +0,023 | 0,218 | 11/8/0 |

P brut MAE 0,0703. Face à B3, +25,68 % gain, 13/19 améliorés (68,4 %, seuil ≥70 % non atteint). Couverture **11/19 (57,9 %)** IC95% [33,50%; 79,75%], largeur 0,12; 7/19 classes déterminées, 4 exactes, 3 adjacentes. Matrice centre `[[0,2,0,0],[0,3,3,0],[0,1,6,1],[0,0,1,2]]`. Pas de clamp ni fraction hors domaine. Même le groupe aux sources potentiellement communes au recalage ne satisfait pas tous les seuils exploratoires, et la QA de sa référence ne permet pas de revendiquer l'avantage. 

## Reproduction et contrôle
Python 3.12.16/NumPy 2.3.5, SciPy, Node 24.24.0, pdftotext -layout. Deux sorties agrégées byte-identiques SHA256 `5a92ff5485f7d3d25ff315d6bea11f9ece8963cf82a5475b1872ab6c1273e1e9`. Compilation Python, syntaxe Node, mauvais hash PDF rejeté, dépendance native modifiée rejetée. Le premier parse (0 éligibles) a échoué car l'absolu VO₂ débordait dans la zone en-tête relative; échec d'import extensionless avant évaluation, puis erreur de sérialisation booléenne avant sortie; correctifs mécaniques enregistrés, aucun seuil/calcul changé, aucun résultat post-hoc sélectionné. Valeurs et clés en mémoire privée, aucun brut dans Git. 
```sh
python -m py_compile research/historical-physiology/poffe_native_mlss_inverse.py
node --check research/historical-physiology/poffeNativeMlssAdapter.mjs
python research/historical-physiology/poffe_native_mlss_inverse.py /prive/Datasheet1.pdf /prive/native > /prive/result.json
# native = arborescence src/lib/v2 des trois sources exactes, voir adapter
sha256sum /prive/result.json
```

## Décision de recherche
Le chemin inverse MLSS/VO₂/masse **seul** n'est pas admissible pour un profil individuel G-Index catégorisé ou pour une direction de correction, même avec vraies entrées de laboratoire. Ne pas élargir à la CAP, ni conclure contre la fusion native complète avec véritables P5min, sprint et FTP compatibles non testée ici. Pas de réajustement alpha, efficacité, classes, marge ni choix opportuniste. Le modèle inverse est une transformation déterministe des entrées : pas de preuve additionnelle indépendante autorisant de le compter comme autre limiteur à côté des mêmes ancrages. Ne pas interpréter le contraste homme/femme comme causal (protocole/source/recalage et QA confondus). Une voie utile suivante : trouver une cohorte ouverte distincte offrant P5min vrai, FTP/MLSS bien identifiés, puissance sprint, mesures répétées et lactate d'un effort indépendant, avec inventaire des sources du recalage pour exclure contamination; idéalement données strictement antérieures. Pas de substitut de MAP_Ramp. 

Adéquation objectif/ambition : aucune cible normative ne peut être calibrée ici, ni écart signé à une plage souhaitable, sans performance ultérieure réservée d'objectif précis, ambition datée et avis coach indépendant. Aucun seuil d'admission abaissé. Conservation de la VLamax documentée distincte et du G-Index estimé comme candidat. Pas de prescription, hiérarchie, transfert, contact, fusion, activation, modification du stable/Nolio/plans/zones/séances ni déploiement.
