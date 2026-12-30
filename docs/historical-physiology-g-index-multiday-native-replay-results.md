# G-Index — bilans documentés sur plusieurs jours : rejeu natif local et limites

27/12/2026, recherche isolée. [Gel préalable](../research/historical-physiology/g_index_multiday_native_replay_protocol.md) `107f00be` · [runner](../research/historical-physiology/gIndexLocalCoachReplay.mjs) `813b2f45`, blob `775a24b2871808f59266dfc6cd0cc83c32b1f62d`. Natif stable `6921987f`, 18 blobs inchangés. **Le G-Index n'est pas validé et ce mode ne produit aucun diagnostic.** Échéance coach 01/01/2027 ≠ critère scientifique.

## Ce qui devient testable
L'ancien lecteur ne pouvait pas rejouer ensemble les entrées d'un même bilan déclaré si elles avaient des dates d'observation distinctes. Le nouveau mode explicite `--multiday-audit` garde leurs dates réelles, vérifie les contraintes observation/disponibilité/coupure stricte, exige une référence de batterie concordante et une source documentée par entrée. Le natif exige encore une date de snapshot : pour la recherche, recalcul à chacune des dates observées (scénarios de représentation du même ensemble, **pas** des observations). Aucun choix de « vraie » date ni fenêtre de fraîcheur inventée. Les refs locales ne sont pas retournées et ne sont pas vérifiées en amont ; une déclaration n'établit ni maximalité ni identité ni compatibilité biologique. Pas de suppression du sprint ni interpolation. Si un scénario échoue, aucune valeur candidate ne sort. Si tous passent, points et marges **heuristiques** seulement, jamais classes ou comparaison d'objectif/ambition, test exigé, plan, classement ou export IA.

| Cas technique préenregistré | Ancien mode | Nouveau mode |
|---|---|---|
| CAP C0, 3 dates | Refus de date | 3 scénarios identiques : point 0,53, marge [0,47 ; 0,59] |
| Vélo C1, 4 dates (CP de fixture concordante) | Refus de date | 4 scénarios identiques : point 0,61, marge [0,54 ; 0,68] |
| Vélo C1, puissance courte neutralisée | Refus de date | Refus explicite de la perte de preuve native, zéro point |

Amplitude de point entre scénarios 0 pour les deux contrôles uniquement ; elle ne renseigne ni reproductibilité biologique ni largeur statistique. 15/15 cas de refus prévus, dont le cas natif de perte des efforts courts ; 299 assertions de protection. Ancien self-test 93 assertions octet pour octet identique SHA256 `b66cf20fbd28d74524f0875a8b9a5235b7c96fd9ba9d336fcda2e6081cacefb5`, audit rétention 83 assertions et 7/7 pertes, sortie identique à la précédente SHA256 `82ad13aaf344eee4a7616877955bb9b7eb3c2e4aa11bdda0c76c0431373a2487`. Deux audits multi-jour identiques SHA256 `6b9479fc1f7792bd1ed6e901ac6652109d98a2507fd276deba26842ebd60fc17`, Node 24.24.0, syntaxe, stdin, JSON invalide (exit 2, aucune sortie de scénario), altération du blob C0 (exit 1, stdout vide) puis restauration vérifiée. Le blob Git commité est celui testé. **n humain = 0** ; il n'existe pas ici de preuve de stabilité individuelle empirique, erreur ordinale, couverture, pertinence coach ou validité externe.

## Exécuter localement pour revue hors production

Dans un clone de la branche de recherche avec Node 24, sources natives inchangées :
```sh
node research/historical-physiology/gIndexLocalCoachReplay.mjs . --self-test
node research/historical-physiology/gIndexLocalCoachReplay.mjs . --multiday-self-test
node research/historical-physiology/gIndexLocalCoachReplay.mjs . --multiday-audit < /chemin/prive/bilan.json
```
Le JSON suivant est **artificiel**, pas un bilan ni un protocole de testing recommandé :
```json
{
  "sport":"cap",
  "asOf":"2026-06-01",
  "availableThrough":"2026-05-05",
  "batteryRef":"bilan-local-exemple",
  "metrics":{
    "vma":{"value":18,"unit":"km/h","protocol":"vma_test","observedDate":"2026-05-01","availableDate":"2026-05-01","batteryRef":"bilan-local-exemple","sourceRef":"source-locale-a"},
    "pace_threshold_sec_per_km":{"value":245,"unit":"s/km","protocol":"running_threshold_pace","observedDate":"2026-05-04","availableDate":"2026-05-04","batteryRef":"bilan-local-exemple","sourceRef":"source-locale-b"},
    "sprint_15s_distance":{"value":100,"unit":"m","protocol":"maximal_running_sprint_15s","observedDate":"2026-05-02","availableDate":"2026-05-02","batteryRef":"bilan-local-exemple","sourceRef":"source-locale-c"}
  }
}
```
Mêmes champs obligatoires/optionnels selon sport que le [lecteur local](historical-physiology-g-index-local-coach-replay.md). Ne jamais antidater, regrouper des périodes non comparables, substituer une PMA à P5 ou un seuil non concordant, forcer une entrée manquante. Les observations admissibles existantes priment. Ne pas déposer de JSON réel ni de sortie individuelle dans Git. Pas d'envoi IA externe. Aucun test client générique ni prise de lactate imposée. L'outil ne remplit pas le facteur VLamax du Compass.

## Acquisition recherchée dans la même passe
[Medeiros et al. 2022](https://doi.org/10.3390/biology11050789) [dépôt annoncé](https://doi.org/10.6084/m9.figshare.14005982.v1) : 20 hommes CAP récréatifs, VO₂max et seuils ventilatoires à plat et 7%, dates distinctes, 5 km à plat et vallonné ; pas de référence indépendante sprint/lactate. Hypothèse auxiliaire de concordance de pente des entrées, non validation glycolytique. API officielle figshare version 1 : HTTP 403, licence/fichier non attestés, aucune valeur lue, pas de réanalyse ou substitution du seuil ventilatoire à l'allure seuil. Ne pas contourner ni réessayer sans accès officiel nouveau. Dunst 2026 et modèle CAP bioénergétique 2025 dédupliqués ; aucun nouveau jeu physiologique admissible. 

## Prochain verrou
Nouvelle pièce primaire ouverte avec entrées natives datées, référence glycolytique compatible, indépendante et répétée, puis performance réservée et jugement indépendant; ce nouveau mode pourrait exécuter un bilan multi-jour documenté seulement en tant qu'analyse de date. L'égalité d'un point dans 7 scénarios artificiels n'autorise aucun classement. Pour le lancement du coaching, conserver le socle TFCL 2.1 tel quel ; sur cet axe non admis, aucune nouvelle étiquette ni prescription G-Index. Les critères gelés restent intacts. Aucun contact, aucune donnée privée brute, Nolio inchangé, aucune fusion, activation ou déploiement.
