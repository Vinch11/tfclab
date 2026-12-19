# Étape 52 — Revue visible du Compass et contrôle navigateur réel

19 décembre 2026. [Protocole avant évaluation](historical-physiology-visible-coach-review-protocol.md), blob Git `eba2e23a650a67751c3d21afc5650c7720b17a17`. [Démonstration HTML autonome](../research/historical-physiology/compass_tte_durability_demo.html). Télécharger et ouvrir dans un navigateur. Les valeurs des sélecteurs sont des exemples fictifs, les résultats empiriques agrégés sont dans une rubrique distincte. Les nombres ont été repris des étapes 4, 7, 17, 24–26, 33 et 51, et les observations TTE/durabilité des étapes 42 et 44–45 ; 11 chemins documentaires distincts ont été vérifiés dans la branche. Aucune nouvelle estimation quantitative ni validation d'un paramètre physiologique.

| Contrôle préenregistré | Résultat |
|---|---|
| 8 objectifs, 10 couples objectif–discipline, 5 scénarios, 2 largeurs (390/1280 px) | 100/100 états conformes (Chromium 158) |
| TTE observé, borne, durabilité, proxy, ratio, contexte post-vélo | 100/100 conformes |
| Verrou classement/plan et VLamax indéterminée avec pièce nécessaire | 100/100 conservés |
| Débordement horizontal du document / erreurs JavaScript / requêtes HTTP(S) de la page | 0 / 0 / 0 |
| Tests Node existants | 16/16 |
| Vérification des liens de preuve dans le dépôt | 11/11 chemins présents |

La première exécution locale des tests Node avait échoué à cause d'un saut de ligne supplémentaire dans la copie locale du composant ; les octets ont été rétablis avant relance. Le lanceur `/usr/bin/chromium` n'avait pas son binaire cible : Chromium 158 réellement disponible dans l'environnement a permis d'exécuter l'audit sans changer les critères. Une capture de la page a été examinée à 1280 px. La CSP du document interdit les ressources réseau ; les liens documentaires nécessitent une navigation volontaire du coach.

Reproduction avec Node, Playwright et Chromium, depuis le dépôt :

```sh
node --test research/historical-physiology/compass_tte_durability_demo.test.mjs research/historical-physiology/tteDurabilityProjection.test.mjs
CHROMIUM_PATH=/chemin/chromium node research/historical-physiology/compass_tte_durability_demo.browser.mjs
```

SHA256 HTML testé : `9ca153a4fd7276cd400439c43a23b459cfa0a358106d9582206ab10e5c8c4a75`. Audit : `2e583cf3d567481c90e5236b1478279085971b09476286f1a540ab85e6082880`.

**Périmètre.** Démonstration isolée sans connexion Nolio, sans données personnelles, sans sauvegarde, sans modifications des séances ou plans, sans déploiement. L'affichage réel n'établit ni la validité scientifique, ni la parité Compass/100 % Lab/Brief IA/IA/DET, ni l'isolation serveur, ni la compatibilité Safari/iOS. Prochaine validation scientifique prioritaire : historique libre strictement antérieur et sprint/lactate comparable appariés par sujet, puis décisions jugées à l'aveugle par évaluateurs indépendants datés. Maintenir le verrou pour toute cible non admise.
