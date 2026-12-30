# R48 — Contrat objectif vers le catalogue de séances
Pré-enregistrement avant exécution. 30/12/2026. Branche au départ `97ce8b68220714cc2c171f808d43e57f924892b3`; périmètre strict : normaliseur central, `workoutCatalogBuilder.normalizeGoal`, sport principal, distance Compass et prédicteur. Aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèses et critères gelés

H1. Une clé issue de `normalizeObjectiveKey` doit être comprise par `normalizeGoal`, le consommateur du catalogue injecté dans le moteur de génération des séances.

H2. Les objectifs supportés (70.3, IM, Sprint, Olympic, 5K, 10K, semi, marathon, trail) doivent produire au minimum une famille de séances non vide et cohérente avec leur sport.

H3. Les alias connus (notamment `70,3`) ne doivent pas devenir un objectif vide; les états inconnus/vides restent explicitement manquants.

H4. Le runner inspecte les blobs exacts, extrait uniquement la fonction native `normalizeGoal` sans exécuter l'application, contrôle la non-mutation et la reproductibilité stable/branche, et n'autorise aucune écriture.

## Cas pré-enregistrés

`Ironman 70.3`, `70.3`, `70,3`, `703`, `IM`, `Ironman`, `Triathlon Sprint`, `Sprint`, `Triathlon Olympic`, `Olympic`, `5 km`, `10 km`, `semi-marathon`, `Marathon`, `Trail Ultra`, `Cycling`, `unknown event`, chaîne vide et null.

Les sorties attendues avant essai sont : non-vide pour les objectifs reconnus; vide explicite pour unknown/empty/null; pas d'inférence physiologique. Toute divergence est documentée et non corrigée dans R48.
