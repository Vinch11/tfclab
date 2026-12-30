# R50 — Provenance des références effectives vers le diagnostic : résultats

Date : 30/12/2026  
Branche : `codex/historical-physiology-shadow-v1`  
Périmètre : `referenceSnapshot` et `effectiveRefs.getEffectiveRefs`, sur sources natives exactes (blobs `d0b3f32932c47c60d2d991d250377205c8cf1500` et `06fa8d02afcdc2329056b6ee8ac756c7153db0cc`). Aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Résultats reproductibles

| Mesure | Résultat |
|---|---:|
| Cas synthétiques | 7/7 |
| Exécutions stable/branche × répétition | 4 |
| Sorties identiques | 4/4 |
| Non-mutation | 7/7 |
| Autorisation d'écriture/intégration | 0 |
| SHA256 des sorties | `eb8a2a107d76e0c8f65a8fe67f4cf573270f4fc8574798d83ab85d24e598a522` |

## Défauts vérifiés

1. **Provenance non propagée (P1)** : avec `field_sources.ftp={source:"lab", protocol:"20min"}` ou `source:"watch"`, `EffectiveRefs` renvoie seulement `sources.ftp:"snapshot"`. La date globale du snapshot reste visible, mais le protocole, l'origine de la mesure et la qualité ne font pas partie de la référence effective par métrique.
2. **Fallback profil hors domaine accepté (P1)** : un FTP de profil à `999 W` est accepté tel quel après absence d'une valeur snapshot, alors que le snapshot applique une borne 50–500 W. Le même asymétrie concerne les autres champs profilés.
3. **Snapshot futur sélectionné (P1)** : avec un bilan au 15/01/2027 et un bilan passé au 15/01/2026, la sélection « plus récent » choisit le futur sans état d'anomalie.
4. **Point positif limité** : le poids repris d'un bilan antérieur conserve une date `carriedFrom` (cas 3/7). Cette conservation n'est pas généralisée aux FTP/VMA/CSS/VO₂max repris depuis le profil.

## Portée

C'est un défaut de qualité de référence en amont : l'entrée du diagnostic peut contenir une valeur numérique sans son protocole, sa source détaillée, son contrôle de qualité ou sa fraîcheur; un profil hors domaine ou un snapshot futur peut donc être traité comme référence exploitable. Cela affecte la sécurité de décision et la restitution aux moteurs, mais ne constitue pas un constat physiologique ni une preuve d'efficacité coach. Aucun plan n'a été généré.

## Proposition isolée

Créer un enveloppe de référence par métrique : `value`, `unit`, `measuredAt`, `source`, `protocol`, `quality`, `status` et `carriedFrom`. Appliquer les mêmes bornes aux fallbacks snapshot/profil, refuser les dates futures/invalides, et transmettre cette enveloppe au diagnostic, au Brief et aux moteurs. Tant que ces garde-fous manquent, un moteur ne doit pas interpréter une valeur comme une référence mesurée fiable.
