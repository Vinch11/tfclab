# R46 — Normalisation canonique objectif/sport/split
Pré-enregistrement avant exécution. 30/12/2026. Stable TFCL 2.1 `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`; branche au départ `d3451ae7128b64d4ba8f9b42e698928f1b687473`. Périmètre strict : lecture du normaliseur existant et comparaison de fonctions natives, sans données personnelles, historique Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèses et critères gelés
H1. `normalizeObjectiveKey` doit fournir une clé canonique identique pour les alias objectifs que l’interface peut recevoir. Les alias composés Ironman/Triathlon 70.3 doivent être distingués du texte inconnu; « 70,3 » est testé explicitement.
H2. Une fois la clé canonique appliquée, `goalDistance` du Compass et `predictRaceDurationMin` doivent converger sur distance, statut triathlon et source de repli pour les objectifs supportés. Aucun changement de résultat attendu pour les clés canoniques déjà utilisées.
H3. Le prototype ne modifie pas l’application : il mesure seulement l’effet d’un passage par le normaliseur et signale les alias encore non résolus. Il ne crée ni score, seuil physiologique, correction automatique ou prescription.
H4. Objectif absent/inconnu = état manquant explicite; ne jamais inventer un sport, une durée ou un split. 100% des fixtures non mutées, deux exécutions stable/branche et sorties identiques attendues.

## Fixtures
R1–R14 : `Ironman 70.3`, `Triathlon 70.3`, `70.3`, `70,3`, `IM`, `Ironman`, `Olympique`, `Olympic`, `Sprint`, `Triathlon Sprint`, `10 km`, `5 KM`, `semi-marathon`, `Marathon`.
R15–R18 : inconnus, vide et null; R19–R23 : variantes d’espaces/casse et clés canoniques.
Pour chaque cas : clé normalisée, distance et statut `tri` du Compass, source/durée du prédicteur sans chronos, convergence ou divergence. Les baselines restent des replis logiciels, jamais une capacité physiologique.
