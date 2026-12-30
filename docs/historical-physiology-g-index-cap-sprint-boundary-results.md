# G-Index C0 — dépendance exacte au ratio et discontinuité du sprint 15 s

27/12/2026 — audit de **code natif, pas d'athlètes**. Aucun G-Index admis. Reprise fd1e1035aa06e593e006d04ee4152138c4796967, [protocole gelé avant exécution](../research/historical-physiology/g_index_cap_sprint_boundary_protocol.md) 7f27ddb3 · [runner](../research/historical-physiology/gIndexCapSprintBoundaryAudit.mjs) fbb7ad03 (blob beaa50d84dacf6494b4a6e1a324b69ce34273936). Révision TFCL stable lue, 6921987f ; aucun fichier stable modifié.

## Résultat exact : deux obstacles différents à l'admission

| Question gelée | Résultat | Ce que cela signifie |
|---|---:|---|
| C0 CAP, ratio allure seuil/VMA seul, à deux VMA de calcul | 52/52 identités au centième | Le point est uniquement une transformation déterministe bornée/arrondie du ratio existant. Ce chemin n'ajoute pas une observation physiologique indépendante. |
| C0 avec sprint : 139,99 → 140,00 m, autres entrées fixes | **26/26 diminutions** | La monotonicité directionnelle annoncée du signal mécanique échoue à cette frontière du code. |
| Contrôle 138,99 → 139,99 m | 0/26 diminutions | Rupture localisée à la branche native étudiée. |
| Bandes centrales arithmétiques existantes | 13/26 changements | Même modification minimale de distance peut modifier la bande du point ; aucune catégorie de référence ou physiologique validée. |
| Lecteur local mono/multi-jour | 4/4 et 4/4 points concordants avec le natif, 12/12 scénarios | La rupture se propage à la projection locale, pas un artefact du runner. |

Il s'agit de 26 évaluations du domaine mathématique ciblé, **pas** de 26 sportifs ou d'une fréquence terrain. Sans sprint, le point est l'arrondi au centième de 0,72 (ratio ≤0,70), 0,22 (ratio ≥0,95), ou 0,72 − 2 × (ratio − 0,70). Le ratio est (3600 / allure seuil en s/km) / VMA en km/h. Ce n'est pas CS/VMA si l'allure seuil n'est pas une CS. Il est donc redondant conditionnellement au ratio connu (mais ne prouve pas qu'une présentation synthétique ne pourrait jamais aider le coach ; cela resterait à démontrer indépendamment).

### Cause, sans réinventer l'équation
Dans le composant natif `estimateVLamaxCap`, le sprint 15 s reçoit la branche linéaire en dessous de 140 m, dont la valeur atténuée atteint le plafond 1 ; à partir de 140 m le code retourne le repère brut fixe 0,95 puis l'atténue en 0,71. Pour un ratio et un sprint seuls, poids natifs respectifs 0,65 et 0,20. La limite à gauche et la valeur au point diffèrent donc de (0,71 − 1) × 0,20 / 0,85 = −0,068235… avant arrondi, confirmée par le natif : vingt changements de −0,07 et six de −0,06. Ce sont des points sur l'échelle de l'estimateur legacy, non une différence de flux glycolytique mesuré.

| Ratio de calcul (non individuel) | Distance 139,99 m : point [marge] | Distance 140 m : point [marge] |
|---|---|---|
| 0,80 | 0,63 [0,57 ; 0,69] | 0,56 [0,50 ; 0,62] |
| 0,90 | 0,48 [0,42 ; 0,54] | 0,41 [0,35 ; 0,47] |

Ces quatre plages restent arithmétiquement ambiguës dans le lecteur local ; leurs bornes changent néanmoins, et le mode multi-jour reproduit exactement les points dans ses trois scénarios. La marge n'est pas calibrée. Aucune conclusion sur la fréquence de franchissement de cette limite chez les clients, l'erreur individuelle réelle ou sur la validité biologique d'une relation monotone absolue ; notre critère est la cohérence interne de la composante revendiquée, toutes autres informations figées. **Ne pas remplacer la limite par une autre, exclure automatiquement des sportifs, extrapoler vers d'autres distances ou créer une classe.**

## Reproduction

```sh
node research/historical-physiology/gIndexCapSprintBoundaryAudit.mjs .
```

Node 24.24.0, 336 assertions de vérification du chemin et des verrous, deux exécutions identiques SHA256 `80b065d72be46d8ec8753ff3cdf302e03e401afcc591a2040e4284d36e85ea3f`. Syntaxe OK. Altération locale du blob de l'estimateur refusée exit 1 / stdout 0 octet, restauration SHA confirmée. Trois critères techniques sur quatre vrais, **critère directionnel B faux**. Un tel contrôle numérique ne compte pas comme un test de validation physiologique.

## Décision de recherche
Le chemin C0 ratio seul ne peut pas être présenté comme un nouveau facteur indépendant de ce ratio. La branche sprint native comporte une rupture arithmétique incompatible avec une interprétation naïve du signal. Aucun point ou classe glycolytique ni zone souhaitable à introduire pour les premiers bilans du 01/01 sur ces seules preuves. Conserver le socle TFCL 2.1 tel quel et les observations standard sous leur vrai nom ; aucune modification des facteurs ou plans. La recherche doit privilégier une pièce primaire déjà ouverte, compatible et indépendante pour quantifier le gain par rapport aux observations existantes, notamment tester le sprint sur la référence réservée ; le résultat présent n'est une preuve ni d'impossibilité ni de la nécessité de corriger la formule d'une manière précise. n humain=0 ; sport CAP, route C0 sans mesure labo, population/protocole d'admission non établis, erreur/couverture/reproductibilité et utilité coach indépendantes non évaluées. Ni nouvelle interface ni transfert/contact, Nolio inchangé, aucun changement de stable, classement, zones, plans/séances, IA/DET, intégration, fusion, activation ou déploiement.
