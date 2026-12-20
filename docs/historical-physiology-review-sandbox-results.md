# Étape 72 — les vrais dossiers peuvent être soumis à un réviseur local sans lui exposer les prédictions

20 décembre 2026, [protocole gelé](historical-physiology-review-sandbox-protocol.md), commit e004cd6ab31f21dd02d3e6821936450e1a0edb87 avant audit du paquet. Même lot réservé de 10 cas / 20 questions, SHA256 12dfe30f7d8ef6c1e522905bded1a9a048dc46aa1308a30696cea2191474247f. Aucun dossier nouveau, aucun accès au contenu scellé (seulement tests de chemins avec O_PATH, pas de lecture).

**Nouveau :** le parcours de revue ne dépend plus d'un navigateur ni de la seule séparation HTTP. Le script [sandboxedCoachReview.py](../research/historical-physiology/sandboxedCoachReview.py) lance une console interactive dans Bubblewrap, avec montage du seul fichier aveugle en lecture seule et d'un nouveau répertoire privé d'avis, runtime système en lecture seule, espace de noms PID et utilisateur, environnement vidé, filtre seccomp de sockets. Il ne contient pas les prédictions, n'appelle aucun moteur et ne choisit aucun avis lui-même. L'opérateur indépendant conserve le scellé hors du bac à sable.

| Test sur le paquet réellement réservé | Résultat |
|---|---:|
| Digest vérifié et nombre de cas / champs attendus | oui, 10 / 20 |
| Tentatives d'accès de chemins hôte/scellé/proc refusées (sans lecture) | 7/7 |
| Création de socket AF_INET / AF_UNIX refusée | 2/2 |
| Écritures racine, runtime et paquet refusées | 3/3 |
| Écriture de sonde dans sortie isolée puis retrait | 1/1 |
| Arrêt par EOF sans avis enregistré | 1/1 |
| Avis réel indépendant | 0/20 |

Premier essai : racine éphémère inscriptible, 2/3 contrôles d'écriture, rejet de l'audit et du démarrage, 0 fichier d'avis. Correction : remontage racine en lecture seule et test O_WRONLY sans troncature du paquet. Deux nouvelles exécutions, audit code retour 0, revue interrompue code 2, zéro fichier de sortie restant. La racine hôte n'est pas montée ; les répertoires techniques /tmp, /proc et /dev du sandbox restent techniques/éphémères. Pas un test complet contre tout code malveillant, ni un serveur bêta, ni une garantie contre une personne disposant d'un autre accès au compte hôte. Le mode console n'a pas été parcouru jusqu'au dernier choix faute de réviseur ; aucun avis fictif. Chromium reste indisponible (wrapper sans binaire).

## Exécution locale (Linux, bwrap/libseccomp/Python)

Depuis `research/historical-physiology`, avec le paquet conservé de l'étape 69 et deux répertoires qui n'existent pas encore :
```sh
python sandboxedCoachReview.py audit /chemin/prive/revue69/reviewer/packet.json /chemin/prive/audit72
python sandboxedCoachReview.py review /chemin/prive/revue69/reviewer/packet.json /chemin/prive/avis72
```
Si le paquet est régénéré **localement** depuis les mêmes cinq archives autorisées ([étape 69](historical-physiology-direct-review-results.md)), ses codes aléatoires et digest changeront : utiliser `--sha <packet_sha256 imprimé à la préparation>` et sceller la nouvelle instance avant sa revue. Ne pas confondre cette future exécution avec celle testée. L'opérateur donne uniquement l'interface de la console, sans accès hôte ni résultats ; le réviseur lit et saisit les 20 avis, confirme la fin ; l'opérateur verrouille ensuite `avis72/avis-review.json` avec la commande lock de l'étape 69, puis seulement lance score. Le sandbox ne vérifie ni identité, ni indépendance, ni authenticité du jugement ; confier la revue à un humain qualifié indépendant et faire constater l'ordre. Aucun envoi ici.

## Blocage scientifique

Recherche de titres des fichiers sauvegardés du coach (exploratoire avant gel, cinq mots-clés ciblés) : aucun titre explicitement VLamax/lactate/INSCYD, aucun bilan admissible identifié ; pas de lecture brute des pièces personnelles ni de conclusion d'absence. Sources décisionnelles nouvelles examinées sur leurs déclarations d'accès : [triathlon âge-groupes (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11435779/) données non publiques pour raisons éthiques ; [sprinters (2026)](https://doi.org/10.3389/fpsyg.2026.1902098) données auprès des auteurs ; [Silacci 2021](https://doi.org/10.3390/app11010313) pas de partage de données indiqué. Aucune acquisition individuelle, aucun contact, aucun calcul sur agrégat. La pièce humaine requise reste le jugement local indépendant de ces 20 items, puis extension préenregistrée à un nombre de groupes suffisant ; pour VLamax, bilan compatible avec historique strictement antérieur et droits d'accès. Aucun plan, aucune prescription, aucune fusion ou déploiement. Non candidat.
