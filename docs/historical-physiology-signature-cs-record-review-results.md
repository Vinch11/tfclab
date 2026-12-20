# TFCL Signature — test CAP existant : résultat du contrôle (21/12/2026)

[Protocole avant lecture](historical-physiology-signature-cs-record-review-protocol.md). Un seul dossier déjà signalé par le coach pour un doute de cohérence, lecture seule. Pas de nouveau roster, test, modification Nolio ni export de données individuelles.

## Résultat source selon les critères préfixés

| Contrôle | Résultat |
|---|---|
| Fiche réalisée unique du protocole ciblé | 1/1 |
| Tours déclarés par le dispositif et durée/distance numériques | 17/17 |
| Candidats par distance dans une tolérance d'identification ±1 % | 2/3 distances nominales |
| Rôle maximal des tours explicitement documenté/revu | 0/3 |
| Compétition visée sur calendrier spécifique complet | aucune ligne |
| Calendrier alternatif entraînements | réponse paginée/incomplète : arrêt selon protocole |
| Contraste vitesse de course/tour long | non évaluable |
| Ajustement descriptif distance–temps | non évaluable |
| CS/D′ sélectionnées par ce contrôle | 0 |
| Statut | revue de source nécessaire |

Un identifiant de tour numérique n'est pas la preuve du rôle maximal. La tolérance de 1 % est un choix de **contrôle d'identification du protocole**, fixé avant accès aux tours, pas une marge d'erreur scientifique de la CS. Le candidat intermédiaire hors tolérance n'a pas été reconstruit, arrondi ou choisi a posteriori. Aucun jugement sur l'effort, aucun constat de performance contradictoire: comparaison impossible (pas de chrono de compétition vérifié dans ce périmètre). L'existence historique de la course n'est pas infirmée par la réponse incomplète. Les actions restantes sont revue des tours/protocole et vérification de la référence par le coach, pas prescription d'un nouveau test.

## Garde local et intégration des vues

- `signatureCriticalTestReview.mjs`: contrôle de distance, unicité, rôle attesté, indices, unités, périmètre, recherche complète et référence unique nommée. Contraste purement arithmétique si le 3000 m est relié; ajustement secondaire uniquement sur trois tours admissibles et non chevauchants. Aucun résultat n'est nommé CS/D′ admis. Une course plus rapide est seulement un signal de revue. Un contraste absent ou non positif ne prouve rien sur la maximalité. Les attestations ne vérifient pas elles-mêmes le capteur ou le protocole.
- Rejeu en mémoire des données source minimales, références opaques, sans fichier individuel ni valeurs spécifiques sauvegardées dans Git: 1/1 revue nécessaire, 2/3 correspondances numériques potentielles, 0/3 rôles revus, aucun fit/contraste/CS/D′. Il n'y a pas de dénominateur de validation de la physiologie.
- Profils Compass/testing/Brief local/hiérarchie partagent la revue. Les entrées CS/D′ dépendantes du test ciblé sont mises en conflit, sans écrasement des autres preuves. Une référence distincte admissible à titre descriptif n'est pas remplacée. En absence de valeur, action de revue de source plutôt qu'une demande automatique de test. L'intégration au pont durée empêche une CS en conflit de servir d'ancre TTE ou de durabilité basée sur TTE; une observation de durabilité indépendante reste distincte.
- 19 nouveaux tests synthétiques du garde, 2 tests de composition, 221/221 validations logicielles locales sur les fichiers `research/historical-physiology/*.test.mjs`. Fixtures fictives, aucune donnée individuelle en Git. Pas d'essai navigateur, d'app déployée ni de CI distante ici. Aucun score, rang, seuil DQI, prescription, dispense, règle IA/DET, écriture, activation ou payload externe autorisé.

## Suite

Ce dossier n'est pas une validation externe et ne montre pas que l'athlète a été sous-maximal. Ne pas relâcher le protocole selon le résultat. Utiliser une référence documentée du coach et une revue indépendante; d'autres dossiers de test déjà existants pourront servir aux contrôles ciblés CP/CS/PMA/VMA, VO₂peak/CSS et TTE/durabilité. Le G-Index et Goal Fit gardent leurs statuts non admis. Toujours commencer par les sources réellement existantes; discuter un test ciblé uniquement après revue des preuves.


## Complément : pagination achevée et liaison calendrier/détail (21/12/2026)

Le complément gelé en `9941a54671ad1a9642158721c360c1b245eb202e` avant accès aux tours/chronos a permis d'achever la pagination du calendrier réalisé dans la **même** fenêtre et sur le **même** dossier : deux pages complètes sans doublons d'identifiant, 46 activités CAP, aucun libellé répondant au critère retenu (terme du lieu ET terme semi/half ou distance nominale dans le titre). Ce résultat plus étroit ne clôt pas la recherche plus large du premier complément (terme du lieu OU variante de nom avec distance concordante). Ne pas assimiler absence de libellé à absence de course. Aucun contraste calculable.

Sur la fiche cible, correspondance exacte calendrier/détail pour sujet interne, sport, identifiant, date/heure, distance, durée et totaux, sans restriction indiquée. 17 tours source dispositif, champs distance/durée en mètres/secondes (distance globale calendrier en km convertie en m), indices numériques ; deux candidats uniques non chevauchants, comptes par nominal `[1,0,1]`, rôles maximaux revus `0/3`. La réponse API n'établit pas à elle seule une couverture exhaustive des efforts ni la qualité du capteur.

**Un seul moteur conservé** : ajout de `linkCriticalTestCalendarDetail` au garde intégré existant, blob `cf3a6fbb00041f55985b8440e6989302be389dd7` (commit `ca0341fd58171d25cf53e8003d87b67cede3a56e`). Il vérifie la concordance des champs normalisés réalisés et non restreints ; n'importe que les champs de tours nécessaires et ne promeut aucun rôle, capteur, maximalité ou protocole en preuve. Le prototype concurrent redondant de cette passe a été retiré. Rejeu des blobs en mémoire sur ces réponses réelles (références opaques, ni fichier brut ni valeurs individuelles sauvegardés) : `review_required`, `[1,0,1]`, 0/3 rôles, aucun fit/contraste, CS et D′ nulles, action `review_source` plutôt qu'un test automatique ; 4/4 vues mêmes objets canoniques et verrous actifs. Pour ce rejeu, la recherche nommée est marquée complète seulement pour le critère étroit ci-dessus. L'attestation de réalisation vient du filtre calendrier réalisé et non d'un identifiant de séance planifiée associé.

Deux tests nouveaux de liaison et de non-promotion du contenu brut, exécutés avec les suites profil/durée/test critique relues de la branche dans un répertoire temporaire : **105/105 Node**, 0 échec (`349d3db60ea77b027661b7c5bc862cb80796ba1f` pour tests). Pas de nouvelle validation scientifique, comparaison ou évaluation indépendante (n=1 dossier, 0 paire complète) ; pas de test d'application, serveur ou déploiement. Avant tout test supplémentaire, rechercher le bilan/chronométrage existant explicitant l'effort manquant et la référence datée, si accessible légalement ; ne pas effacer d'autre valeur existante. Aucune écriture Nolio, donnée personnelle brute Git, publication externe, activation ou modification du stable.
