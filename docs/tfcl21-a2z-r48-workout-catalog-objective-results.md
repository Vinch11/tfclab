# R48 — Contrat objectif vers le catalogue de séances : résultats

Date : 30/12/2026  
Branche : `codex/historical-physiology-shadow-v1`  
Périmètre : `normalizeObjectiveKey`, `workoutCatalogBuilder.normalizeGoal`, sport principal, distance Compass et prédicteur. Aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Résultats reproductibles

| Mesure | Résultat |
|---|---:|
| Cas synthétiques | 19/19 |
| Blobs du manifeste | 69 |
| Blob du catalogue extrait | SHA1 Git `a43a0c6585d411322e0cba05cf22fae7fbe1773c` |
| Exécutions stable/branche × répétition | 4 |
| Sorties identiques | 4/4 |
| Non-mutation | 19/19 |
| Autorisation d'écriture/intégration | 0 |
| SHA256 des sorties | `11cddd8dc61569c123ff715386aa20812fec9f8fcf917273bc03bc84c8388285` |

La fonction native `normalizeGoal` a été extraite sans exécuter le catalogue complet; le blob source est contrôlé séparément.

## Divergences

- `70,3` est une cible reconnue par Compass (21,0975 km triathlon), mais devient `goals=[]` dans le catalogue et est routée `bike`. C'est une perte directe d'information avant injection des séances.
- Sprint et Olympic produisent bien des familles catalogue `[sprint, half]` et `[olympic, half]`, mais le sport principal reste `bike` alors que Compass les marque triathlon : quatre cas additionnels de divergence sport/catalogue/référence.
- Total : **1 objectif connu vide** et **5 divergences distance triathlon/sport principal** sur 19 cas.
- `70.3`/ `703`, IM, 5K, 10K, semi, marathon et trail produisent une famille catalogue non vide; cela ne corrige pas la divergence de sport ni la perte de durée du prédicteur constatée en R46.

## Portée

C'est un défaut logiciel P1 de qualité de l'information servant directement à la génération des séances : un coach peut obtenir une distance triathlon, un catalogue de séances triathlon et, simultanément, un sport principal vélo ou un objectif catalogue vide. Aucune séance réelle n'a été générée et aucun effet de plan n'est démontré. Ce test ne valide aucune métrique physiologique, la Signature TFCL ou l'efficacité de coaching.

## Proposition isolée

Avant toute correction, définir un contrat partagé :

- une seule clé objective et un seul résolveur sport utilisés par Compass, catalogue, prédicteur, Brief et IA/DET ;
- normalisation de `70,3`, conservation du libellé original et de la provenance ;
- contrôle obligatoire : distance triathlon ⇒ sport triathlon; catalogue non vide pour toute cible reconnue;
- états `known/missing/ambiguous` pour empêcher les fallbacks silencieux;
- refus contrôlé si les consommateurs divergent.

Le correctif reste un prototype de recherche; aucun changement du Brief, du stable ou des plans n'est autorisé.
