# R47 — Propagation objectif canonique vers le sport principal
Pré-enregistrement avant exécution. 30/12/2026. Stable TFCL 2.1 `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`; branche au départ `5271440ee6232c84224edb509386cc68656bf6e1`. Périmètre strict : lecture de `normalizeObjectiveKey`, `deduceSportMainFromGoal`, `goalDistance` et `predictRaceDurationMin`, sur cas synthétiques; aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèses et critères gelés

H1. Une clé objective canonique produite par `normalizeObjectiveKey` doit conduire à un sport principal cohérent avec Compass pour les objectifs triathlon, course et vélo supportés.

H2. Les objectifs Sprint/Olympic, 70.3 et IM doivent conserver un routage triathlon; les objectifs course (5K, 10K, semi, marathon, trail) doivent conserver un routage CAP.

H3. Les divergences de référence chrono ou de distance restent des états explicites; aucune valeur ni sport ne doit être inventé par fallback.

H4. Le runner contrôle les blobs exacts par SHA1, ne mute pas les fixtures, produit des sorties reproductibles stable/branche et n'autorise aucune écriture.

## Cas pré-enregistrés

- Alias triathlon: `Ironman 70.3`, `70.3`, `70,3`, `703`, `IM`, `Ironman`, `Triathlon Sprint`, `Sprint`, `Triathlon Olympic`, `Olympic`.
- Course: `5 km`, `10 km`, `semi-marathon`, `Marathon`, `Trail Ultra`.
- Vélo/unknown/missing: `Cycling`, `unknown event`, `""`, `null`.

Pour chaque cas : clé canonique, sport déduit, distance Compass, présence de prédiction et exception éventuelle. Critères avant essais : 100 % non-mutation; 0 autorisation; sorties stables et identiques; toute divergence canonique/sport est rapportée comme défaut, non corrigée dans ce paquet. Ce test n'est ni validation physiologique ni preuve d'efficacité coach.
