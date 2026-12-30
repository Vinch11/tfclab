# R49 — Préservation des alias objectif entre forme brute et canonique

Date : 30/12/2026  
Branche : `codex/historical-physiology-shadow-v1`  
Périmètre : comparaison brute/canonique pour Compass, sport principal, prédicteur et catalogue de séances. Aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Résultats reproductibles

| Mesure | Résultat |
|---|---:|
| Alias synthétiques | 17/17 |
| Blobs du manifeste | 69 |
| Source catalogue embarquée et contrôlée | SHA1 Git `a43a0c6585d411322e0cba05cf22fae7fbe1773c` |
| Exécutions stable/branche × répétition | 4 |
| Sorties identiques | 4/4 |
| Non-mutation | 17/17 |
| Autorisation d'écriture/intégration | 0 |
| SHA256 des sorties | `2dcf43e0efd0744828d7a2b3dff1346fe2a445fb8cedfb9ba8ae6ffb272bced3` |

## Résultats de non-régression

- **3 pertes de prédiction** lors du passage brut → canonique : `Ironman 70.3`, `Triathlon 70.3` et `70.3` renvoient une durée avec leur texte brut, puis `source:null/duration:null` après conversion en `703`.
- **3 divergences distance/sport** sur la forme canonique : `70,3`, Sprint et Olympic restent distance triathlon mais sport principal `bike`.
- Le catalogue conserve ses familles pour ces trois formats sauf `70,3`, qui reste vide (constat R48). Les alias course gagnent parfois un routage CAP après canonicalisation, mais cela confirme que le texte brut n'est pas un contrat stable.
- Les objectifs inconnus, vides et null ne produisent pas de prédiction; aucun nouveau fallback n'a été ajouté.

## Portée

C'est un défaut logiciel P1 de contrat amont : la canonicalisation n'est pas idempotente vis-à-vis des consommateurs. Elle peut retirer une référence chrono disponible et modifier le sport routé, donc changer les informations que les moteurs reçoivent. Aucun plan ni décision coach n'a été généré dans ce test; aucune validation physiologique ou efficacité de coaching n'est démontrée.

## Proposition isolée

Traiter l'objectif comme un objet contractuel, pas comme une chaîne seule : clé canonique, libellé original, source, date, sport résolu, distance, état `known/missing/ambiguous` et références disponibles. Ajouter une table de compatibilité exécutée pour chaque consommateur; si la forme canonique perd une information par rapport à la forme brute, bloquer la transmission et afficher l'anomalie au coach. Ne pas intégrer avant correction et non-régression.
