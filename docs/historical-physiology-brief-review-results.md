# Étape 54 — Brief IA local : projection et quarantaine de l'export
19 décembre 2026. **NO-GO scientifique / pas de déploiement.** [Protocole préalable](historical-physiology-brief-review-protocol.md) gelé au commit `21f024ab286bc068fe7d2270e6d49561f2a4ee8c` avant le code. C'est l'étape d'architecture demandée par Vince, pas une nouvelle cohorte ni une preuve de décision pertinente.

## Ce qui est désormais exécutable

[Démo HTML autonome](../research/historical-physiology/brief_review_demo.html) à télécharger et ouvrir localement. Le coach choisit objectif, discipline, état des preuves et revue fictive. Le classement fictif préexistant est copié dans son ordre reçu, jamais recalculé. Il reste séparé des observations et hypothèses non classées. TTE et durabilité reprennent le moteur descriptif Compass existant (blob identique vérifié). Date de coupure, sources fictives datées, référence, unités, statut, contexte de CAP après vélo et recouvrement des preuves sont contrôlés. Des sources identiques datées différemment déclenchent un rejet des axes concernés. Absence, proxy et incohérence conduisent à chercher les pièces existantes avant d'envisager un test ciblé ; aucune séance prescrite. VLamax et ratio restent indéterminés. Aucune valeur inventée de limiteur, pas de poids.

La revue notée est une simulation locale, sans signature. Elle ne modifie aucun droit. L'objet retourné a toujours `externalPayload:null`, `exportAllowed:false`, `activationAllowed:false`, `prescriptiveRanking:null`, `plan:null`, `zones:null`, `loadChange:null`. L'unique aperçu externe est la chaîne constante « Module de recherche non intégré. Aucun contenu de recherche transmis. » Aucun bouton de copie/export, pas de réseau ni d'IA. Les liens ne sont que des références aux documents GitHub (navigation manuelle éventuelle, non appelée par la démo). Le contenu ne doit pas être copié manuellement vers une IA externe.

## Résultats logiciel selon protocole

| Critère | Résultat |
|---|---|
| Comparaison différentielle avec projection Compass pour 10 couples objectif/discipline × 5 cas | 50/50, mêmes valeurs et statuts des deux axes ; ordre existant inchangé, entrée non mutée |
| Tests Node (dont comparaison ci-dessus) | 12/12 |
| 50 cas × 2 états de revue × 2 largeurs (390,1280 px) | 200/200 états navigateur |
| Fuite vers aperçu externe, décision/plan/zones/charge/export activable dans ces états | 0/200, texte invariant ; aucun contrôle de formulaire/export |
| Débordement horizontal, erreur JS, requête HTTP(S) | 0 / 0 / 0 lors de l'audit final |

Premier essai navigateur : échec de démarrage (délai de sélection, collision de noms lors de l'intégration inline des deux modules). Corrigé par une portée locale pour le moteur Compass, contrôle syntaxique puis audit complet rejoué sans modifier les critères. Le test négatif vérifie les dates égales/futures/invalides, référence future, ordre dupliqué, sport/objectif discordants, recouvrement et conflit de provenance, injection de texte libre et référence non fictive, déclarations d'acceptation et revue coach falsifiées. Test différentiel et navigateur partagent le même module descriptif ; ne sont pas une référence physiologique indépendante.

Reproduction (Node, Playwright, Chromium) depuis `research/historical-physiology`:
```sh
node --test briefCoachReview.test.mjs
node build_brief_review_demo.mjs
CHROMIUM_PATH=/chemin/chromium node brief_review_demo.browser.mjs
sha256sum brief_review_demo.html
```
SHA256 HTML testé : `38e8ab57066127efd60625c4b2b44491c097f304e721e507d4ee5c2c693be2ed`. Fichier récupéré après commit identique au contenu généré. Comparaison du point de départ `f7a9b927c17889fb585dff13157cc27770b87e82` au code `d4a6af0df1894d1daabf63d895b43898635be64d` : seulement 7 fichiers ajoutés sous docs/research, aucun fichier stable modifié. La branche avait des modifications historiques hors de ces dossiers ; elles ne sont pas une preuve d'isolation et n'ont pas changé dans cette passe.

## Limites / prochaine validation

Les recherches de code par nom du Brief stable n'ont renvoyé aucun résultat via le connecteur ; son contrat réel et le classement actuellement exposé n'ont donc pas été vérifiés. La démonstration n'est pas connectée à l'ancien Brief, à Compass stable, à IA/DET ni à Nolio, et n'est pas une preuve des droits serveur. Aucun arbitre indépendant, aucun historique réel, aucun nouveau résultat de calibration VLamax, aucune référence de coaching datée. Les critères bêta restent fermés. Une prochaine étape utile doit vérifier le véritable point de consommation du Brief (lecture seule), la parité, la minimisation, l'absence de fuite avec un test d'intégration isolé et l'accord de Vince ; continuer à rechercher historiques antérieurs avec références sprint/lactate et revues de décisions datées indépendantes. Ne jamais activer le canal prescriptif sur la base de ces tests. Aucun contact, aucune donnée transférée, aucune fusion ou mise en service.
