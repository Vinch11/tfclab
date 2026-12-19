# Compass recherche — première interface consultable (19 décembre 2026)

[Démo HTML hors ligne](../research/historical-physiology/compass_tte_durability_demo.html) : télécharger le fichier et l'ouvrir dans un navigateur. Aucun serveur, connexion Nolio ou donnée d'athlète. Choisir l'objectif, la discipline et la qualité des preuves. La démonstration est construite sur le composant de recherche `tteDurabilityProjection.mjs`, incorporé sans changer sa logique. Les entrées et valeurs de ratios sont fictives.

- TTE réellement observé dans le scénario vs arrêt prévu (borne inférieure), jamais une estimation convertie en mesure.
- Durabilité : variation signée à protocole comparable, avec barres à frais/après charge et refus pour durées incompatibles ; découplage affiché comme proxy distinct.
- CAP après vélo vs CAP seule ; les huit objectifs de recherche sont sélectionnables.
- CS/VMA, CP/PMA : illustrations arithmétiques sans référence normative ni rang.
- Deux résultats externes déjà documentés dans la [revue coach](historical-physiology-coach-review.md) sont affichés séparément des exemples fictifs.

## Vérification
`node --test research/historical-physiology/compass_tte_durability_demo.test.mjs research/historical-physiology/tteDurabilityProjection.test.mjs` : 16/16 tests réussis, dont 3 vérifications nouvelles (intégrité du moteur incorporé, rendu logique des scénarios, verrou pour chaque objectif). Tests du script dans un DOM simulé ; pas de validation visuelle dans un navigateur réel, binaire Chromium indisponible sur l'exécuteur. CSS adaptatif prévu mais Safari/iPhone reste à tester.

## Limites et prochaine étape
Radars normés, scores, hiérarchie, pondérations et plans demeurent désactivés. Ce prototype ne change pas l'application TFCL ni sa bêta en ligne, et ne lit pas les historiques réels. La validation de la fiabilité et de la valeur incrémentale variant selon l'objectif, ainsi que l'isolation d'un environnement bêta connecté, restent à démontrer. Pas de fusion ou déploiement sans validation de Vince.

Points d'avancement vivants : [revue coach](historical-physiology-coach-review.md), [critères bêta](historical-physiology-beta-candidate-criteria.md), [résultats TTE/durabilité](historical-physiology-tte-durability-results.md).
