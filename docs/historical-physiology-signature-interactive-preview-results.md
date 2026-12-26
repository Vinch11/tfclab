# Jalon A — aperçu coach interactif, résultats du contrôle local
21/12/2026. [Protocole avant implémentation](historical-physiology-signature-interactive-preview-protocol.md), commit 777e4bc97217f91576b6b089880eec75ba9a3efd. Pas de donnée réelle, de contact, d'accès Nolio, d'autorisation de déploiement ou d'admission.

## Livrable
[HTML autonome interactif](../research/historical-physiology/signature_coach_preview.html) à télécharger et ouvrir localement (six scénarios fictifs, sélecteur et quatre onglets). Contrairement à la maquette statique, les chiffres et états sont générés par le composite `buildSignatureShortPowerReview` sur les six entrées fictives prévues au protocole ; le générateur refuse toute divergence d'identité des quatre projections ou déverrouillage d'un score, classement, plan, dispense, export, activation. Le navigateur n'effectue ni import d'athlète ni requête au moteur. L'HTML est un instantané calculé, non une intégration TFCL. Les vues sont volontairement non décisionnelles : Compass observations, testing priorité de lecture des actions, Brief observations développées, hiérarchie inchangée. Les quatre vues conservent les mêmes métriques et états, sans recalcul client.

## Résultat logiciel
| Contrôle | Résultat |
|---|---:|
| Scénarios construits, parité identité des quatre vues | 6/6 |
| États de rendu exécutés en DOM minimal simulé (6 × 4) | 24/24 |
| Cartes métriques vérifiées dans ce DOM pour état, scalaire exact, action, nombre d'observations et textes | 420/420 |
| Tests Node de ce nouveau lot | 19/19 |
| Ensemble ciblé `node --test research/historical-physiology/*.test.mjs` | 427/427 |
| Générations identiques | 2/2 (couvert in test) |
| Audit Chromium 390 et 1280 px | **0/48 — navigateur indisponible** |
| Captures inspectées | **0/2** |

Cas réels du moteur sur fixtures : CS/VMA 85 %, CS contestée et accès VMA à vérifier, 10 records vélo et 3 groupes d'activité, CP/PMA 75 %, borne TTE ≥35 min et découplage 7,2 % sans scalaire de durabilité, CSS 98 s/100 m, TTE 40 min et variation appariée de 10 % après vélo. **Chiffres fictifs exclusivement**. Aucune valeur G-Index, VLamax ou Goal Fit, aucun seuil coloré de faiblesse. Pas d'usage limiteurs/plan. La couverture 24/24 est une exécution du script inline dans un DOM simulé minimal, pas un navigateur réel, et ne démontre ni ergonomie ni absence de débordement/navigations réseau dans un navigateur. CSP hash du script et connect-src none, aucun lien/formulaire/ID sujet natif dans le fichier, contrôlés statiquement (pas un audit de sécurité serveur).

## Reproduction
```sh
node research/historical-physiology/signatureCoachPreview.mjs research/historical-physiology/signature_coach_preview.html
node --test research/historical-physiology/*.test.mjs
CHROMIUM_PATH=/chemin/chromium node research/historical-physiology/signatureCoachPreview.browser.mjs
```
SHA256 HTML : 978aa232036d06ecb6743bd476828d0dfed8687bcc574499f913cdace79611f3.
Le lancement Playwright a échoué avant chargement (binaire chromium_headless_shell absent). Le lanceur système Chromium pointe également sur un binaire absent. [Audit navigateur exécutable](../research/historical-physiology/signatureCoachPreview.browser.mjs), conservé pour environnement équipé. Pas de report d'un succès navigateur fictif, ni affirmation iOS/Safari. La prochaine étape est l'audit navigateur complet, puis le branchement authentifié en environnement coach séparé avec autorisation et garde serveur; pas de fusion, export, Nolio ou modification des versions stables. Aucun nouveau résultat physiologique ou validation empirique de décision.


## Actualisation v6 — 21/12 (fraîcheur des sprints)
Suite au [résultat Chang](historical-physiology-chang-repeated-sprint-results.md) et à son gel de garde, le scénario fictif records vélo contient désormais explicitement une source de MPP après fatigue. Les quatre vues affichent le motif de revue, pas une preuve fraîche ni une réserve. Le HTML est régénéré depuis le composite, les 24 états DOM simulés et les 475 tests ciblés de cette passe réussissent. SHA256 des deux générations c6335f8d6006ddade18e740ba58833bcd097f9e6bdf6db21288c1ecf9cd002ef. Nouvel essai Chromium système, échec avant chargement (binaire cible absent) ; aucun audit navigateur supplémentaire réussi. Limites initiales inchangées. Aucun score, aucune prescription, aucun export.
