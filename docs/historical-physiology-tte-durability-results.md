# TFCL — TTE et durabilité : résultat de la première étape (19/12/2026)

**NO-GO prescriptif.** Protocole gelé localement avant développement et test, SHA-256 `19a988a1dc70173b91f3d14c1a522b359fc75cd9518cd48c8d123e7d50fcbb87` ([protocole](historical-physiology-tte-durability-protocol.md)).

Contrat exécutable hors application : `research/historical-physiology/tteDurabilityProjection.mjs`. Commande Node 24.24.0 : `node --test research/historical-physiology/tteDurabilityProjection.test.mjs`. Résultat : **13/13 tests synthétiques passés**, 0 échec. Aucun accès utilisateur/donnée individuelle, calcul au serveur, modification de Compass stable, plan, zone, rapport, ou Nolio.

| Axe / chemin | Résultat de test logiciel | Statut scientifique |
|---|---|---|
| TTE à référence indépendante antérieure | 50 min test fictif à FTP 300 W ; arrêt prévu donne seulement borne basse ; type estimé/inconnu, référence non antérieure, mauvaise continuité = refus | Aucune erreur individuelle validée, pas de cible par objectif |
| Durabilité vélo et CAP | paire 300→270 W = 10 % de perte ; gain 300→330 W = −10 % ; durée ou unité différente, même record, charge non documentée = refus | Contrat de comparabilité déclaré ; pas de validation de la référence et pas de norme |
| Découplage | affiche 9,1 % en proxy uniquement, jamais score de capacité | Glissement de VT1 vélo et dégradation CAP ne sont pas équivalents |
| CAP après vélo | contexte obligatoire en 70.3/IM, CAP marathon séparée | Pas de transfert sprint→IM ni seuil de classement |
| Deux axes et dépendance | partage d'un identifiant de preuve ou d'une ancre explicite signalé, pas de preuve d'indépendance par absence de recouvrement ; valeurs manquantes nulles | Aucune pondération ni hiérarchie activée; gain incrémental à mesurer |

Le prototype est une projection de recherche, pas une interface Compass et pas un validateur de l'authenticité des données : comparabilité, continuité et raison d'arrêt sont des déclarations à revoir à partir des séries et du protocole originaux. Les objectifs normalisés de la fixture ne constituent pas encore le routage de l'app. Le test d'absence de double comptage ne valide pas de formule d'impact : le classement est verrouillé et aucune somme d'impacts n'existe. Une vraie fonction d'importance par objectif doit être préspécifiée puis évaluée indépendamment ; ni une simple association avec le résultat de course ni un test logiciel vert ne démontre la valeur causale d'un levier. Prochaine étape : données indépendantes comportant TTE, durabilité et outcome commun (et ancrages), vérifier leur accessibilité, préenregistrer les comparaisons et les tolérances, puis mesurer l'apport incrémental des deux variables par objectif. Pas d'activation, de fusion ou de publication sans revue et accord de Vince.
