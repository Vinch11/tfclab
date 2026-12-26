# Compass recherche — interface consultable et preuves agrégées (19 décembre 2026)

[Démo HTML hors ligne](../research/historical-physiology/compass_tte_durability_demo.html) : télécharger le fichier et l'ouvrir dans un navigateur. Aucun serveur, connexion Nolio ou donnée d'athlète. Choisir l'objectif, la discipline et la qualité des preuves. La démonstration est construite sur le composant de recherche `tteDurabilityProjection.mjs`, incorporé sans changer sa logique. Les entrées et valeurs de ratios sont fictives.

- TTE réellement observé dans le scénario vs arrêt prévu (borne inférieure), jamais une estimation convertie en mesure.
- Durabilité : variation signée à protocole comparable, avec barres à frais/après charge et refus pour durées incompatibles ; découplage affiché comme proxy distinct.
- CAP après vélo vs CAP seule ; les huit objectifs de recherche sont sélectionnables.
- CS/VMA, CP/PMA : illustrations arithmétiques sans référence normative ni rang.
- Deux résultats externes sur TTE et durabilité déjà documentés dans la [revue coach](historical-physiology-coach-review.md) sont affichés séparément des exemples fictifs.

## Vérification
`node --test research/historical-physiology/compass_tte_durability_demo.test.mjs research/historical-physiology/tteDurabilityProjection.test.mjs` : 16/16 tests réussis, dont 3 vérifications nouvelles (intégrité du moteur incorporé, rendu logique des scénarios, verrou pour chaque objectif). Tests du script dans un DOM simulé. **Étape 52 : audit Chromium réel réussi, 100/100 états à 390 et 1280 px, 0 débordement horizontal, 0 erreur JavaScript, 0 requête HTTP(S).** [Résultats et reproduction](historical-physiology-visible-coach-review-results.md). Safari/iPhone reste à tester.

## Limites et prochaine étape
Radars normés, scores, hiérarchie, pondérations et plans demeurent désactivés. Ce prototype ne change pas l'application TFCL ni sa bêta en ligne, et ne lit pas les historiques réels. La validation de la fiabilité et de la valeur incrémentale variant selon l'objectif, ainsi que l'isolation d'un environnement bêta connecté, restent à démontrer. Pas de fusion ou déploiement sans validation de Vince.

Points d'avancement vivants : [revue coach](historical-physiology-coach-review.md), [critères bêta](historical-physiology-beta-candidate-criteria.md), [résultats TTE/durabilité](historical-physiology-tte-durability-results.md).

**Avancement visible (étape 52).** La même interface présente maintenant les résultats agrégés GoldenCheetah et Nolio, VO2peak, TTE et le transfert négatif Porter → Harnish. La VLamax est explicitement indéterminée dans chaque scénario ; aucune décision n'est déverrouillée. Les exemples fictifs sont séparés des résultats réels.
