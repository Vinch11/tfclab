# R46 — Normalisation canonique de l'objectif : résultat d'audit

Date de l'évaluation : 30/12/2026  
Branche : `codex/historical-physiology-shadow-v1`  
PR : #595  
Périmètre : qualité logicielle de l'information de référence avant génération de plan; aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèse et protocole

R45 a montré que `goalDistance` (Compass) et `predictRaceDurationMin` (référence chrono) ne reconnaissaient pas les mêmes libellés. R46 a pré-enregistré quatre contrôles :

1. `normalizeObjectiveKey` est-il réellement une source centrale exploitable ?
2. La clé produite conserve-t-elle les mêmes résultats chez Compass et le prédicteur ?
3. Les cas composés, décimaux et manquants restent-ils explicites ?
4. Le prototype est-il non mutatif, reproductible et sans autorisation d'intégration ?

Le runner charge les blobs natifs exacts, vérifie leurs SHA1 Git, transpile hors application, exécute 20 cas synthétiques et sérialise les résultats.

## Résultats reproductibles

| Mesure | Résultat |
|---|---:|
| Cas synthétiques | 20/20 |
| Blobs natifs contrôlés | 69 |
| Exécutions (stable/branche × répétition) | 4 |
| Sorties identiques | 4/4 |
| Non-mutation des fixtures | 20/20 |
| Autorisation d'écriture/intégration | 0 |
| SHA256 des sorties | `a0cb99f9cbf5d9271f48fa38ac6cc8956928a0cc20b5bc6fce5a7a91f930e856` |

### Anomalies qui changent la référence transmise

- `Ironman 70.3`, `Triathlon 70.3`, `70.3`, `70,3` et `703` ne forment pas un contrat commun.
- Le normaliseur transforme `Ironman 70.3` et `70.3` en `703`. Compass reconnaît ensuite `703` comme 21,0975 km triathlon, mais le prédicteur appelé avec `703` renvoie `source:null`, `duration:null`. Une baseline 70.3 auparavant accessible avec le libellé direct n'est donc pas conservée par la canonicalisation.
- `70,3` reste `70,3` : Compass donne 21,0975 km triathlon, tandis que le prédicteur renvoie explicitement aucune durée.
- `IM` et `Ironman` convergent vers `IM` et conservent la baseline triathlon (581 min dans ce contexte). Ce cas positif ne corrige pas la branche 70.3.
- Les objectifs inconnus/vides restent sans prédiction; aucun repli silencieux n'a été ajouté.

## Interprétation et portée

C'est un défaut de contrat logiciel P1 en amont : la fonction annoncée comme « single source of truth » ne fournit pas encore une clé compatible avec tous ses consommateurs. Une intégration naïve pourrait supprimer une référence chrono disponible ou laisser Compass et le prédicteur décrire des objectifs différents. Cela affecte la qualité de l'information de référence et peut ensuite modifier une hiérarchie, un Brief consommé ou une décision de moteur; aucun effet de plan n'a été exécuté ni démontré ici.

Ce résultat ne valide ni une métrique physiologique, ni la Signature TFCL, ni l'efficacité de coaching. Il ne justifie aucune modification du Brief, du stable ou des plans.

## Proposition isolée, non intégrée

Avant toute intégration, spécifier un contrat unique avec :

- une clé canonique et un adaptateur explicite vers la clé effectivement acceptée par le prédicteur (ou l'inverse) ;
- la normalisation de la virgule décimale et des libellés composés ;
- la conservation du libellé original, de la source, de la date et de l'état `known / missing / ambiguous` ;
- une vérification par consommateur : Compass, prédicteur, `sportMainDeduction`, Brief et moteurs IA/DET ;
- refus explicite si les consommateurs ne convergent pas, sans inventer distance, chrono, sport ou ambition.

Le correctif reste un prototype de recherche à tester sur de nouveaux cas synthétiques; aucun déploiement ou changement de référence n'est autorisé.
