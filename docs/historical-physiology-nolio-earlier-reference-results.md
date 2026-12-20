# Étape 73 — élargissement de la recherche réelle de bilans existants Nolio

20/12/2026. [Gel principal avant interrogation](historical-physiology-nolio-earlier-reference-protocol.md), commit eef061f18c6ea4f3e6058b315701998cf1bb1e8e. Nouvelle fenêtre non recouvrante 01/06–18/09/2026, avant celle de l'étape 71. Tous les comptes accessibles du roster ; calendrier réel, pas les prescriptions. **0 paire admissible.** Critère d'acquisition non atteint ; pas d'évaluation de l'erreur ou de la couverture.

| Contrôle effectif | Résultat |
|---|---:|
| Comptes autorisés avec pagination complète | 14/14 |
| Pages | 20 |
| Activités réalisées distinctes | 1044 |
| Comptes avec activités | 11/14 |
| Activités accessibles / restreintes (non explorées) | 1037 / 7 |
| Titres lisibles / débriefs non vides | 1037 / 1 |
| Doublons / dates hors fenêtre | 0 / 0 |
| Candidats au crible principal | 0 |
| Fiches génériques lues, concordantes | 2/2 |
| Fiches avec terme lactate / débrief non vide | 0 / 0 |
| Références à des fichiers d'activité non ouverts | 2 |
| Référence compatible / paire | 0 / 0 |

Une voie supplémentaire réellement interrogée : les commentaires coach des deux seules fiches candidates, [complément exploratoire gelé avant lecture](historical-physiology-nolio-earlier-reference-conversations-protocol.md), commit 37b1c09ce500c68bf1c3610b7a294b0ff0e0650c. 2/2 réponses événement réussies et complètes, 0 conversation, 0 message. Aucun accès aux conversations générales, aucun écrit. Ces résultats ne prouvent pas qu'aucun bilan privé n'existe.

A travers les deux fenêtres disjointes 01/06–17/12 (étapes 71 + 73), **1 874 activités, 1 853 non restreintes, 21 restreintes exclues, 6 fiches génériques lues, 0 référence compatible**. Il ne s'agit pas de 28 athlètes, ni d'une cohorte indépendante du moteur. Une activité n'est pas une mesure de lactate. Les champs texte des calendriers sont un crible de disponibilité et ne couvrent pas les comptes rendus papier, fichiers externes ou comptes archivés. Les commentaires coach récents des quatre fiches étape 71 n'ont pas été réinterrogés dans cette passe.

## Reproduction

Utiliser le [reducer exact étape 71](../research/historical-physiology/nolioSprintReferenceScreen.mjs) avec les deux chaînes de date remplacées respectivement par 2026-06-01 et 2026-09-18 (seules adaptations). Le reducer a été exécuté dans le contexte du connecteur sur 20 pages reçues, puis sur les deux réponses fiche. Entrées localement confinées : index éphémère, pagination, lignes, résultats fiche. Liste des candidats = union du crible principal et des titres test/bilan/sprint ; dans cette exécution deux tests génériques seulement. Pour la voie commentaire, appeler read_conversations(event) exclusivement pour les deux fiches accessibles, pagination complète constatée (has_more=false). Aucun flux capteur, pièce jointe, nom, identifiant, texte ou ligne individuelle enregistré dans Git. On ne peut pas reproduire les effectifs si le calendrier historique est modifié après l'audit.

## Admission et prochaine action

Cibles vélo/CAP VLamax version publiée gelée (étape 21) : paire longitudinale indépendante toujours absente ; aucune MAE, couverture, reproductibilité ou décision avec cette cohorte. Il faut récupérer un **bilan individuel existant** hors calendrier : date, sport, sprint 10/15/30 s selon la convention compatible, lactate basal et série/pic post-effort ou taux avec convention alactique, provenance et droit d'usage, lien pseudonyme vers historique strictement antérieur et ancrages exigés par le modèle. Aucun nouveau test imposé pour l'obtenir. Un bilan seulement de seuil ne remplace pas le sprint. Pas de réacquisition GoldenCheetah. Le deuxième besoin non substituable demeure la revue indépendante aveugle des 20 questions sur 10 dossiers déjà scellés ; aucune révélation des réponses ou jugement inventé. Brief local en lecture seule inchangé. Aucune fusion, modification stable, prescription, déploiement, transfert de données ou écriture Nolio.
