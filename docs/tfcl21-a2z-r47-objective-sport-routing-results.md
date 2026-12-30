# R47 — Routage objectif canonique vers le sport principal : résultats

Date : 30/12/2026  
Branche : `codex/historical-physiology-shadow-v1`  
Périmètre : propagation logicielle de l'objectif vers le sport principal et les consommateurs de référence. Aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Résultats reproductibles

| Mesure | Résultat |
|---|---:|
| Cas synthétiques | 19/19 |
| Blobs natifs contrôlés | 69 |
| Exécutions stable/branche × répétition | 4 |
| Sorties identiques | 4/4 |
| Non-mutation | 19/19 |
| Autorisation d'écriture/intégration | 0 |
| SHA256 des sorties | `55fcb4a39d5a2bbac6bf5102e9f768f01efb53aee98c99e4760a917315bef1b7` |

Le contrôle de non-mutation et de provenance a réussi. Le résultat stable et branche est identique au périmètre inspecté.

## Divergences de routage

| Objectif brut | Clé canonique | Distance Compass | Sport déduit | Problème |
|---|---|---:|---|---|
| `70,3` | `70,3` | 21,0975 km, tri | `bike` | **P1** : distance triathlon mais routage vélo |
| `Triathlon Sprint` | `Sprint` | 5 km, tri | `bike` | **P1** : format triathlon classé vélo |
| `Sprint` | `Sprint` | 5 km, tri | `bike` | **P1** : même incohérence |
| `Triathlon Olympic` | `Olympic` | 10 km, tri | `bike` | **P1** : format triathlon classé vélo |
| `Olympic` | `Olympic` | 10 km, tri | `bike` | **P1** : même incohérence |

Soit 5 divergences de sport sur 19 cas (26,3 %). `Ironman 70.3`, `70.3`, `703`, `IM` et `Ironman` sont routés triathlon; toutefois R46 a déjà montré que la clé `703` ne conserve pas la durée du prédicteur. L'objectif inconnu `unknown event` retombe sur `bike`, ce qui est un fallback silencieux supplémentaire; une absence ou ambiguïté devrait rester explicite.

## Portée

C'est un défaut de transmission de référence P1 : une distance Compass triathlon peut être envoyée aux surfaces de sport vélo, aux badges ou aux moteurs avec une hiérarchie et des contraintes erronées. Il s'agit d'un constat logiciel susceptible de modifier une décision aval; aucune construction de plan n'a été exécutée et aucune efficacité coach n'est démontrée. Ce test ne valide aucune métrique physiologique ni la Signature TFCL.

## Proposition isolée

Un prototype de contrat doit :

- réutiliser la même clé et le même résolveur pour distance, sport principal, prédicteur, Brief et moteurs IA/DET ;
- normaliser `70,3` vers la même représentation que `70.3` sans perdre le libellé original ;
- traiter Sprint/Olympic triathlon comme `tri`, et non comme le fallback vélo ;
- rendre `unknown`, vide et null explicitement `missing/ambiguous`, sans fallback de sport ;
- vérifier la concordance avant toute hiérarchie ou prescription.

Aucune correction n'est intégrée dans ce paquet; la prochaine étape est un test contractuel multi-consommateurs, puis seulement la reprise ciblée des risques R20/R26/R27–R29.
