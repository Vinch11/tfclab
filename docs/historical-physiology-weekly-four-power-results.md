# Étape 22 — Stabilité des records hebdomadaires nécessaires au recalage vélo

**Six des dix archives GoldenCheetah prédéfinies fournissent les quatre durées de puissance dans chacune de deux semaines successives.** Reporter le record de la première semaine sur la suivante donne une erreur absolue médiane de 23,1 % à 30 s et de 4,0 % à 5 min sur ces six archives. Un record suffisamment documenté pour alimenter la courbe peut donc rester un mauvais prédicteur du record suivant.

| Durée | Archives S1, sur 10 | Archives S2, sur 10 | Erreur relative signée médiane | Erreur relative absolue médiane |
|---|---:|---:|---:|---:|
| 30 s | 8 | 6 | +10,5 % | 23,1 % |
| 60 s | 8 | 6 | +19,6 % | 23,0 % |
| 300 s | 8 | 6 | +1,0 % | 4,0 % |
| 1 200 s | 8 | 6 | +3,1 % | 7,5 % |

Pour chaque durée, les erreurs portent sur les mêmes six archives complètes aux deux semaines. Chaque erreur individuelle vaut 100 × (S1 − S2) / S2. Un signe positif correspond à une surestimation du record suivant. Les quatre durées sont disponibles ensemble dans 8/10 archives en S1 et 6/10 en S2. La règle préenregistrée d’au moins cinq paires complètes est atteinte pour **la disponibilité des puissances**. Les autres combinaisons admises par le logiciel n’ont pas été cherchées.

**Provenance.** Protocole gelé en 856420c5b8c284297d653b7dbe560cf56d83c679 avant la comparaison. L’analyse a relu les dix ZIP locaux d’origine, contrôlé l’ordre et les empreintes des dix archives, l’empreinte du Parquet officiel et l’accord des métadonnées OSF–miroir. Les dix contrôles d’octets ont réussi. Deux exécutions ont produit les mêmes agrégats. La première semaine commence au jour de la première séance cycliste appariée ayant un signal de 180 s admissible ; la seconde commence sept jours plus tard. Une séance chevauchant la coupure est écartée. La cohorte et le choix d’ancrage favorisent des archives avec un signal exploitable. [Protocole](historical-physiology-weekly-four-power-protocol.md) · [Sources CC0 et révision du miroir](historical-physiology-official-mirror-results.md)

**Portée.** Les durées de 30, 60, 300 et 1 200 s satisfont la composante puissance de la grille de la révision 0a680766. Différentes durées peuvent provenir d’une même séance ou de fenêtres imbriquées. Un écart hebdomadaire peut refléter les occasions d’effort, la capture ou les conditions. Il ne chiffre ni un changement physiologique ni la fidélité de la VLamax. Ce petit échantillon de convenance ne justifie pas un intervalle individuel ou un seuil de changement. Aucun appariement à une masse et une VO₂max de bilan datées et à un lactate ultérieur n’a été démontré. Aucune valeur métabolique, priorité ou prescription n’a été produite. [Contrat du calcul stable](historical-physiology-stable-input-match-results.md)

**Reproduction.** Dans le dossier de recherche, avec les fichiers de l’étape 7, lancer `python goldencheetah_weekly_four_power.py osf.json athletes.parquet /chemin/archives` et `python -m unittest -v test_goldencheetah_weekly_four_power`. Trois nouveaux tests réussis, notamment aux limites de semaines et en présence de trous ; les 27 tests précédents des cinq suites GoldenCheetah ont également réussi. [Calcul isolé](../research/historical-physiology/goldencheetah_weekly_four_power.py) · [Tests](../research/historical-physiology/test_goldencheetah_weekly_four_power.py)

**Prochaine validation.** Rechercher en priorité les quatre durées antérieures dans une cohorte indépendante qui comporte aussi une masse, une VO₂max datée et une référence sprint/lactate ultérieure sur les mêmes personnes. La demande HTTP de la notice Porter auprès du dépôt a renvoyé 403 pendant cette passe. Le CSV conforme reste nécessaire pour le stress test Porter–Harnish gelé. Les dix archives sélectionnées restent fixes.