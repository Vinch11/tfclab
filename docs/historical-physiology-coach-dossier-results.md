# Étapes 24–25 — Dossier coach descriptif sur historique vélo

## Ce que le coach peut lire dans le prototype isolé

Le dossier conserve chaque puissance observée, sa durée, son unité, la séance et sa date. Sur un signal seconde par seconde, il conserve aussi le décalage de début de la fenêtre. Il indique les durées manquantes. La lecture d’une performance sourcée ne demande aucun test. Une question explicite de VLamax ouvre d’abord la recherche d’un sprint/lactate comparable existant. Si la recherche est épuisée, le parcours soumet le besoin d’un test spécifique au coach. Il ne planifie aucune séance. Une erreur de lecture mène à la vérification de la source.

Exemple entièrement fictif et reproductible avec `python historical_coach_dossier.py --demo` : une séance constante de 300 s donne 180 W sur 30, 60 et 300 s, chaque fenêtre commençant à 0 s. La puissance sur 1 200 s reste inconnue. Ce cas illustre pourquoi un dossier peut montrer trois chiffres exacts tout en laissant la VLamax, le TTE et le classement des limiteurs indéterminés. Chaque chiffre peut provenir du même effort. [Prototype](../research/historical-physiology/historical_coach_dossier.py)

## Étape 24 — Relecture du signal sur les archives réservées

Le [protocole](historical-physiology-external-moments-and-coach-protocol.md) réserve les positions paires des dix archives GoldenCheetah fixées. Les dix ZIP ont été revérifiés contre OSF et le miroir officiel à l’empreinte prévue. Sur la première semaine, 8/10 dossiers contiennent les quatre puissances ; 2/10 sont vides avec les règles d’ancrage, ce qui ne permet pas de conclure à l’inactivité. Les cinq archives réservées comprennent quatre dossiers complets et un vide.

Un second calcul par convolution a relu tous les segments de puissance admissibles des séances sélectionnées pour ces cinq archives. Sur **16 observations**, aucun écart supérieur à 0,0000001 W et aucune divergence de durée, de séance, de date ou d’emplacement du maximum. Aucun effort retenu ne franchit la coupure de semaine. Les deux calculs partagent les mêmes fichiers, la sélection de semaine et les règles de source. Il s’agit d’une vérification algorithmique de provenance ; elle ne vérifie pas l’étalonnage du capteur ou la maximalité. Les cas réservés ont déjà contribué aux inventaires antérieurs.

Six demandes ont été exercées pour chaque archive (description, VLamax, TTE, limiteurs, zones, plan). Le contrôle examine le contenu rendu, les champs imbriqués et l’action proposée. Sur 60 projections, **zéro sortie hors du périmètre descriptif**. Le chemin de test ciblé après recherche épuisée a été testé sur scénario synthétique. Ces projections n’ont ni appelé les moteurs de plan ni testé les interfaces déployées. La justesse des décisions coach reste à évaluer sur cas indépendamment annotés.

Reproduction avec les copies autorisées des archives de l’étape 7 : `python historical_coach_dossier.py osf.json athletes.parquet /chemin/archives`. Seuls les décomptes sortent en mode données réelles. [Provenance des archives](historical-physiology-official-mirror-results.md) · [Tests](../research/historical-physiology/test_external_and_coach.py)

## Étape 25 — Données Nolio réellement disponibles

Quatre comptes réservés parmi 14 autorisés, période du 19 septembre au 17 décembre 2026 inclus. Les catalogues sportifs actifs et les fenêtres ont été lus avant requête. Lecture séparée des records de 30, 60, 300 et 1 200 s, corroboration par les fiches de séances réalisées. Les groupes de la table sont des couples compte–discipline et ne doivent pas être additionnés comme des athlètes distincts. [Protocole avant lecture](historical-physiology-nolio-four-power-anchors-protocol.md)

| Discipline | Comptes examinés | Avec au moins une puissance corroborée | Avec les quatre durées | Palmarès vide | Corroboration bloquée | Quatre durées + masse et VO₂max vélo recevables |
|---|---:|---:|---:|---:|---:|---:|
| Vélo route | 4 | 0 | 0 | 3 | 1 | 0 |
| Home trainer | 4 | 1 | 1 | 3 | 0 | 0 |

Quatre fiches distinctes ont été demandées pour le contrôle initial des huit records non vides. Les quatre records routiers renvoyaient à des fiches portant une restriction, confirmée lors de la seconde lecture. Le prototype les a écartés. Le constat porte sur l’accès à une preuve recevable ; il ne signifie pas absence de pratique. Sur home trainer, les quatre durées ont pu être décrites sans nouvel effort.

Une masse datée a été retrouvée sur quatre comptes, trois séries étaient vides. Les quatre catalogues VO₂ présentaient uniquement une définition générique en ml/min/kg. La discipline et le protocole cyclistes n’y étaient pas établis. Aucun besoin d’ouvrir les valeurs génériques pour trancher cette question. **Zéro dossier sur quatre réunit les entrées vérifiées du recalage métabolique** dans ces sources et cette fenêtre. Une VO₂max peut exister dans un bilan antérieur. Avant un éventuel nouveau test, rechercher ce bilan et ses conditions. Le critère de disponibilité pour une prochaine étude de cette cohorte n’est pas atteint.

[Adaptateur de lecture isolé](../research/historical-physiology/nolioFourPower.mjs) · [Tests des données manquantes et restreintes](../research/historical-physiology/nolioFourPower.test.mjs). Le connecteur Nolio et les fichiers GoldenCheetah ont été examinés séparément ; aucune jointure ni export de données personnelles. Le chemin Nolio contrôle la fiche réalisée, pas les échantillons de puissance de Nolio. Huit tests logiciels nouveaux réussis au total pour les étapes 23–25 (six Python, deux Node). Les résultats de terrain et les résultats de transport proviennent des lectures et des calculs décrits.

**Décision et prochaine validation.** Le dossier descriptif est exécutable hors production et conserve la provenance des puissances affichées. Les décisions de coaching, l’intégration des interfaces et l’estimation métabolique restent verrouillées. Deux vérifications peuvent avancer en parallèle scientifique : comparer sur des cas datés les décisions proposées à des décisions de référence déjà documentées avant le suivi ; rechercher pour le recalage vélo des bilans de masse/VO₂ cycliste et des prélèvements sprint/lactate reliés au même historique antérieur, sous droits adaptés. Aucune candidature au déploiement n’est attestée.