# Un manifeste complet peut être transmis pour revue, sans déclarer la bêta candidate

18 décembre 2026. À la révision 93f0cddd7340441b58814ce0783fee9778482cf1, la fixture synthétique complète renvoyait `candidate:true` dans les sept périmètres non vides formés par la CAP, le vélo et la natation. L’activation restait bloquée. Les onze tests existants réussissaient avec ce comportement. Une personne ou un autre outil lisant seulement le champ de candidature pouvait ainsi prendre des déclarations pour une conclusion scientifique.

Le [protocole](historical-physiology-review-gate-protocol.md) a été gelé en f89536f55e13275a70b6c63b4bfb3b27993d3d1b avant le nouveau rejeu. Le prototype conserve les motifs de refus individuels et indique désormais la seule complétude formelle par `manifestComplete`. Il renvoie `candidate:false` et `activationAllowed:false` dans tous les cas, y compris si toutes les références et tous les booléens attendus sont renseignés. Une revue indépendante peut instruire un dossier complet à partir de ses pièces. Ce contrôle ne lit aucun dossier d’athlète et n’authentifie aucune attestation.

| Contrôle sur le prototype de recherche | Résultat |
|---|---|
| Sept combinaisons de sports, fixtures complètes | Avant : 7/7 déclarées candidates. Après : 7/7 complètes, 0/7 candidates, 0/7 activables. |
| Manifeste manquant ou périmètre invalide | Complétude refusée. |
| Ancrage CP absent, TTE en abstention utilisé pour un limiteur, VLamax en abstention utilisée pour un plan et revue de décision manquante | Les quatre motifs de refus sont présents sur le même dossier. |
| Tests Node de recherche | 12/12 pour ce prototype ; 37/37 en incluant les suites d’admission, de qualité des données, de pilote rétrospectif et de politique d’isolation. |

**Traçabilité des protocoles.** Au commit de départ, dix noms distincts figuraient dans le tableau des empreintes. Les dix SHA256 correspondent aux octets des fichiers à cette révision. La liste des fichiers modifiés dans la PR identifie six autres protocoles antérieurs au présent contrôle. Le registre inclut désormais leurs empreintes au même instantané, puis celle du nouveau protocole à son commit de gel. Aucune empreinte existante n’a été remplacée. La date de gel de chaque analyse doit être vérifiée séparément dans son historique.

**Reproduction.** Sur la branche de recherche, exécuter `node --test research/historical-physiology/*.test.mjs`. Pour vérifier une ligne du registre depuis Git, utiliser par exemple `git show 93f0cddd7340441b58814ce0783fee9778482cf1:docs/historical-physiology-vlamax-repeat-change-protocol.md | sha256sum`. Pour l’audit par connecteur, les octets ont également été vérifiés contre l’identifiant du blob Git avant calcul du SHA256.

**Conséquence pour le coach.** Ce résultat ferme une voie de fausse candidature dans le prototype. L’isolation déployée, les écrans Compass et 100 % Lab, les moteurs IA et DET et les décisions sur des cas réels n’ont pas été testés lors de cette étape. Les décisions qui dépendent d’une VLamax historique ou d’un TTE non calibrés restent verrouillées. L’étape scientifique ouverte est de confronter la version figée aux références de sprint/lactate avec historique antérieur apparié, puis de faire évaluer les décisions sur des cas réservés. [Registre](historical-physiology-evidence-register.md)
