# G-Index C1 vélo : l'échelle absolue des watts modifie le calcul natif à ratios identiques — 27/12/2026

**Résultat technique nouveau, sans sujets**. [Protocole gelé](../research/historical-physiology/g_index_c1_absolute_scale_protocol.md) (`3710c621243d9774d315dee5e4bbf6a62506e56b`) avant calcul ; [runner](../research/historical-physiology/gIndexC1AbsoluteScaleAudit.mjs) (`08cdba6ce1a98267f8ccd7ab40a3bd150e551494`). Reprise `f5201a0ba183eb66bfc47ef5062620119cc59bd0`, version stable épinglée `6921987fd14c43aa63943d45745623b30e43af8e`. Aucun fichier du moteur modifié. Contrôle distinct de l'audit de transport de marge, des pertes de preuve C1 et de la rupture sprint CAP. Le candidat est facultatif : le nom G-Index, la justesse physiologique, la classification et l'utilité de coaching ne sont pas acquis.

## Résultat principal et mécanisme

C1 (`scoreG_only`, `tfcl_v2_enhanced`) utilise P30/FTP, P60/FTP et FTP/P5 ; mais aussi W′ en kJ **absolus**. Le modèle CP/W′ natif ajuste Travail = CP × durée + W′ sur les trois points de puissance 30, 60 et 300 s, et exclut FTP du fit (overlay). À exactement trois durées et avant arrondi, le calcul algébrique de l'intercept est :

`W′(J) = (1380 × P30(W) + 2370 × P60(W) − 3750 × P5(W))/73`.

Il s'agit des mêmes efforts, pas d'une preuve métabolique indépendante ; la présence simultanée des ratios et de W′ ne démontre aucun gain incrémental. En multipliant tous les watts et la masse par le même facteur, P/kg et tous les ratios sont identiques, mais W′ absolu et les poids effectivement utilisés peuvent changer. Le modèle n'emploie pas W′/kg dans sa composante W ; W′/kg intervient dans un avertissement séparé, lorsque la masse est connue. Le contrôle numérique ne signifie **pas** que deux athlètes de masses différentes auraient nécessairement une VLamax identique.

48 paquets synthétiques calculés selon le gel (24 proportionnels, 24 témoins où seule la masse déclarée change). CP/kg=4, FTP/kg=3,9 ; courbes hyperboliques mathématiques, effort non mesuré, pas de Pmax5s, TTE ni VO₂max. Trois valeurs de W′/kg, huit masses par famille : toutes les observations conservées.

| W′/kg (J/kg), famille mathématique | W′ absolu (kJ), 50→120 kg | Point natif min–max (amplitude) | qualité CP bonne/suspecte/implausible | rejeu accepté / refusé / accepté ambigu | changements adjacents point / bande centrale / qualité / refus (sur 7) |
|---|---|---|---|---|---|
| 150 | 7,5→18 | 0,43–0,59 (0,16) | 7/1/0 | 8/0/7 | 6/1/1/0 |
| **220 (primaire)** | 11→26,4 | **0,65–0,77 (0,12)** | **8/0/0** | 8/0/6 | 7/1/0/0 |
| 400 | 20→48 | 0,74–0,91 (0,17) | 4/3/1 | 7/1/0 | 5/1/2/1 |

Chiffres sur l'échelle arithmétique native historique, pas des valeurs mesurées de VLamax ni un G-Index clinique. Les classes centrales sont les anciennes coupures du code, non validées. Le rejeu local sur l'enveloppe conserve les verrous ; même une bande arithmétique non ambiguë n'est pas une catégorie physiologique admise.

Détail points natifs, masses croissantes fixées 50, 60, 70, 80, 90, 100, 110, 120 kg :

| W′/kg | Points |
|---|---|
| 150 | 0,43 ; 0,53 ; 0,53 ; 0,55 ; 0,56 ; 0,57 ; 0,58 ; 0,59 |
| 220 | 0,65 ; 0,67 ; 0,68 ; 0,70 ; 0,72 ; 0,74 ; 0,75 ; 0,77 |
| 400 | 0,83 ; 0,86 ; 0,89 ; 0,91 ; 0,88 ; 0,88 ; 0,88 ; 0,74* |

*Dernier point brut du moteur, le rejeu de recherche refuse de le transmettre : `native_short_efforts_suppressed`. À 110→120 kg, W′=44→48 kJ, franchissement du garde-fou natif ; P30/P60/W′ cessent d'avoir leur contribution nominale. À 50→60 kg (famille 150), W′=7,5→9 kJ, transition suspect→bon, point +0,10 sans changement de ratios. Dans la famille primaire 220, tous les états CP restent bons et la composante W normalisée passe de 0,05 à 0,82 : le score dépend de la puissance absolue même sans déclenchement de garde-fou. Les témoins à watts constants donnent 24/24 points constants au sein de leur famille (0,55 ; 0,70 ; 0,91), aucun changement de qualité/refus, 16/24 plages ambiguës et 24/24 rejeux acceptés. Ce contrôle montre que la cause principale est la dépendance de l'algorithme à l'échelle de puissance (W′ absolu), et non un ajustement explicite et calibré de la masse.

**Critère d'invariance arithmétique réfuté :** 18/21 différences adjacentes de point, 3/21 changements de bande centrale, 3/21 de qualité et 1/21 d'état de refus alors que ratios et P/kg sont invariants. 47/48 rejeux ont concordé avec le résultat natif ; 1 refus documenté, 29/47 plages acceptées ambiguës. Ce résultat ne permet pas de quantifier fréquence ou erreur chez les femmes, hommes, masses ou catégories réelles et ne démontre pas une injustice empirique. L'inclusion du W′ de régression dans un facteur supplémentaire du Compass ne doit pas compter comme une seconde preuve. Un éventuel gain prédictif d'une transformation déterministe des entrées demeure une question empirique et doit être comparé directement aux ancrages standard.

## Reproduction et isolation

```sh
node research/historical-physiology/gIndexC1AbsoluteScaleAudit.mjs .
```

Node 24.24.0, 18 blobs natifs et lecteur épinglés, 1102 assertions, préconditions 48/48 vérifiées avec CP/W′ aux arrondis prévus. Deux sorties strictement identiques SHA256 `decad7becad15898672e793d8f357f6522fe7df1a566d1f2824775a86480b02b`. Syntaxe OK. Mutation contrôlée du blob `criticalPowerModel.ts` refusée exit 1, stdout 0 octet ; restauration SHA `51338634dbb8e51b7d2510111f6c8c72ea94e77d`. Code et données synthétiques hors production, aucun effet sur les moteurs, Nolio, classement ou plan. N'humain = 0 ; aucun MAE individuel, couverture statistique, reproductibilité biologique, test hors athlète/temps/centre, zone d'ambition ou jugement coach indépendant.

## Décision de recherche et prochaine action

Ne pas renommer aveuglément le calcul natif, inventer un correctif/poids, imposer de nouveaux tests sanguins, ni introduire un score propriétaire pour le 01/01 sur ces résultats. Les P30/P60/P5, FTP et CP/W′ valides restent des observations distinctes ; le W′ imputé par les mêmes points ne constitue pas un quatrième effort. La seule voie de preuve est maintenant l'erreur individuelle et le gain incrémental sur **une nouvelle pièce primaire licite** : mêmes ancres natives datées, référence glycolytique distincte, répétée et réservée, avec masse/protocole/population, puis décisions jugées à l'aveugle. Tester l'apport conditionnel de W′, et dans quel périmètre (si aucun bénéfice démontré, non-admission du G-Index), sans conserver une catégorie mécanique artificielle. Pas de nouvelle paire acquise dans cette passe, pas de garantie de validation au 01/01. Aucun changement de TFCL2.1, VLamax de bilan distincte, aucun transfert, contact, intégration, fusion, activation ou déploiement.
