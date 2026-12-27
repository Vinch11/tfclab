# G-Index — rejeu coach local du calcul historique et de l'ambition

26/12/2026 — Recherche isolée, **non admise scientifiquement, non prescriptive**.
[Protocole avant évaluation](../research/historical-physiology/g_index_local_coach_replay_protocol.md) `705fcaca` ; [runner](../research/historical-physiology/gIndexLocalCoachReplay.mjs) `595f9b61`. Révision native stable épinglée 6921987f (18 blobs), lecteur des plages gelé à b60e333c. Ne modifie pas TFCL 2.1.


> **Mise à jour 27/12 :** [audit de rétention des entrées vélo](historical-physiology-g-index-native-evidence-retention-results.md). Le tableau ci-dessous décrit la révision du 26/12, conservée pour reproduction historique ; ses deux sorties vélo sont **désormais refusées** car le natif neutralisait P30/P60. Le lecteur actuel ne renvoie ni profil ni comparaison si un ratio obligatoire est éliminé, P5s déclaré est éliminé ou la CP interne est explicitement `implausible`. 7/7 cas ciblés refusés, 2 contrôles vélo algébriques + CAP inchangés, 83 assertions de l'audit et 93 du self-test actuel ; n humain=0. Aucune modification du stable et aucun droit de prescription. La commande locale ci-dessous utilise la version protégée.


> **27/12 — bilans sur plusieurs jours :** [mode local de recherche `--multiday-audit`](historical-physiology-g-index-multiday-native-replay-results.md), avec dates originales et références de batterie concordantes déclarées. 299 assertions, 15/15 refus prévus, n humain=0 ; précédent mode inchangé. Le mode multi-jour retourne exclusivement la sensibilité arithmétique du candidat à la date du snapshot, **sans catégorie, adéquation, test prescrit ou droit d'usage coach**. Il permet de préparer le rejeu de bilans existants sans les antidater, pas d'établir la compatibilité des mesures sur plusieurs jours. Ne pas importer les entrées/sorties réelles dans Git. Voir le rapport pour les commandes et les limites.

> **27/12 — nouveau résultat natif CAP :** [audit de la dépendance ratio / rupture du sprint](historical-physiology-g-index-cap-sprint-boundary-results.md). 52/52 transformations redondantes du seul ratio allure seuil/VMA ; 26/26 diminutions du point au passage mathématique 139,99 → 140 m (13/26 changements de bande centrale conventionnelle), propagation dans les deux lecteurs. Critère directionnel technique échoué, aucune personne évaluée. Ne pas utiliser cette formule comme diagnostic; ne pas retirer automatiquement le sprint, inventer une autre frontière ou réadmettre une classe. Les sorties restent uniquement inspectables pour recherche et **ne sont pas un bilan coach validé**. Le G-Index est facultatif; aucune introduction en TFCL si le gain supplémentaire et la justesse ne sont pas démontrés. Le ratio brut reste distinct d'une CS/VMA si l'allure seuil n'est pas CS.

## Pourquoi ce rejeu change ce que le coach peut contrôler

Les deux précédents prototypes étaient séparés : le calcul natif peut perdre de la largeur heuristique en vélo, tandis que le lecteur d'ambition reçoit un résultat V2 déjà construit. Le nouveau parcours accepte **les entrées des estimateurs** et non un G-Index ou une VLamax saisis, calcule le wrapper natif à sport explicite, sans objectif, puis lit la table existante. En vélo il exige l'accord du point et du protocole entre wrapper et composant C1 ; la plage visible est l'enveloppe des deux marges heuristiques. En CAP C0 aucune marge amont indépendante n'existe dans cette voie. Aucune équation, coefficient, classe ni zone inventés. Le chrono est transmis en secondes pour la revue locale uniquement, **non utilisé** par les tables historiques. Pas de plage souhaitable validée.

### Résultat de la vérification composée (cas artificiels, pas des athlètes)

| Contraste gelé | Avant (wrapper aval seul) | Rejeu complet |
|---|---|---|
| Vélo, C1, comparaison canonique 70.3, cas ciblé à J+1 | Plage 0,22–0,32 ; intégralement dans la plage conventionnelle | Plage 0,20–0,34 : frontière franchie, **indéterminé** |
| Même cas, ancienne table ambition Qualifiable | Indéterminé | Indéterminé |
| CAP, cas de contrôle, C0 | Point natif 0,53 | 0,53 ; 0,47–0,59, catégorie indéterminée |
| Vélo, cas de contrôle, C1 | Point natif 0,55 ; marge aval 0,50–0,61 | 0,55 ; enveloppe 0,48–0,62, catégorie indéterminée |

103 assertions, 16 entrées explicitement rejetées, deux replays identiques SHA256 `8330f6192134b3e7a34de3bd11216c6b7ede3c72802b85c8d60c3ffe0674c5a9`, vérification syntaxique, deux tests d'altération de blob (natif et lecteur) chacun exit 1 / stdout vide ; un appel réel stdin et un JSON de forme invalide contrôlés. Le cas ciblé est une **nouvelle perte de certitude de position**, pas une preuve de fréquence ou d'erreur clinique. Le protocole est volontairement restreint : réussite technique, n humain = 0, ni couverture statistique ni amélioration du jugement coach établie.

## Comment exécuter hors production

Dans un clone de la branche brouillon avec les sources inchangées et Node 24 (testé 24.24.0) :

```sh
node research/historical-physiology/gIndexLocalCoachReplay.mjs . --self-test
node research/historical-physiology/gIndexLocalCoachReplay.mjs . < /chemin/prive/observation.json
```

Ne pas déposer ce fichier JSON dans le dépôt. La commande ne fait aucune requête ni écriture. Elle renvoie une projection JSON locale ; éviter de la partager si valeurs personnelles. Exemple **artificiel**, pas une recommandation de test (les données réelles doivent être déjà documentées) :

```json
{
  "sport": "cap",
  "asOf": "2026-06-01",
  "snapshotDate": "2026-05-01",
  "availableThrough": "2026-05-01",
  "metrics": {
    "vma": {"value": 18, "unit": "km/h", "protocol": "vma_test", "observedDate": "2026-05-01", "availableDate": "2026-05-01"},
    "pace_threshold_sec_per_km": {"value": 245, "unit": "s/km", "protocol": "running_threshold_pace", "observedDate": "2026-05-01", "availableDate": "2026-05-01"}
  },
  "context": {"objective": "semi", "ambition": "finisher", "chronoSeconds": 5400}
}
```

Sortie technique de cet exemple : point 0,49, plage heuristique 0,42–0,56, comparaison ancienne indéterminée, chrono non utilisé et diagnostic refusé. Ne jamais présenter le point comme une valeur physiologique mesurée.

| Sport | Champ obligatoire | Unité / protocole déclaré |
|---|---|---|
| CAP | vma | km/h · vma_test |
| CAP | pace_threshold_sec_per_km | s/km · running_threshold_pace |
| Vélo | ftp | W · ftp_assessed |
| Vélo | p30s_w | W · maximal_cycling_30s_mean |
| Vélo | p60s_w | W · maximal_cycling_60s_mean |
| Vélo | map5min_w | W · maximal_cycling_5min_mean (P5, **pas PMA**) |

Optionnels seulement : CAP sprint_15s_distance (m · maximal_running_sprint_15s) ; vélo pmax_5s (W · maximal_cycling_5s_mean) ; masse weight_kg (kg · body_mass) dans les deux sports. Chaque champ est daté et déclaré disponible, exige une observation le jour du snapshot et au plus tard disponible à availableThrough, elle-même strictement avant asOf. C'est une restriction de ce premier port d'entrée, pas une preuve d'inadmissibilité d'historiques à dates multiples et pas une obligation de refaire les tests. La qualité vélo est le défaut 3 du moteur natif, sans déduction de qualité clinique ; pas d'authentification de la provenance, maximalité, protocole, étalonnage ni unités au-delà de la déclaration. Pas de données ou de tests réels injectés dans cette passe.

Contextes CAP : 5k, 10k, semi, marathon. Vélo tri : sprint_tri, olympic_tri, 703, im. Ambitions directes finisher, age_group, competitor, elite. Omettre context lorsque non connu ; aucune inférence à partir du chrono. Ces chaînes désignent les anciennes conventions du code, **pas** des catégories validées. 
## Prochain verrou scientifique

Le jeu Quittmann 5000 m et les autres sources trouvées dans le crible bref (Lara, runrgetics, du Plessis) sont déjà écartés au registre ; ne pas relancer. Aucune nouvelle paire indépendante, licite, compatible et strictement antérieure n'a été acquise dans cette passe. Il faut une nouvelle pièce primaire avec entrées natives exactes, dates et référence glycolytique distincte répétée compatible, puis épreuve individuelle indépendante et contexte objectif/ambition attesté, performance réservée et avis coach daté. Aucun seuil d'admission modifié. Pas de preuve d'impossibilité, aucune demande automatique de lactate aux clients. Aucun effet sur classement, plans, zones, séances, IA/DET, Nolio, stable, intégration ou déploiement.
