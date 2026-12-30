# Étapes 32–34 — Prototype coach de lecture d’un historique vélo

**Utilisation immédiate hors ligne.** Ouvrir le fichier HTML de démonstration de la branche dans un navigateur local. Aucune installation ni connexion n’est nécessaire pour cette démonstration fictive. L’écran permet de lire la durée observée, de retrouver le passage dans la séance et d’ouvrir au clavier les rubriques VLamax, temps au seuil, priorité et plan. Dans l’exemple, la puissance reste entre 190 et 210 W pendant 2 min 30 s à partir de la première minute. Ce résultat décrit la séance fictive. [coach_session_demo.html](../research/historical-physiology/coach_session_demo.html)

Pour utiliser le prototype sur le corpus public vérifié, depuis `research/historical-physiology`, avec Python et NumPy :

```sh
python -B coach_session_view.py --demo
python -B coach_session_console.py --demo --question tte
python -B coach_session_view.py --archive 2 --week 1 --manifest /chemin/osf.json --directory /chemin/archives
```

La commande de rendu écrit le HTML sur la sortie standard. Le mode console accepte aussi deux dates explicites et une bande en watts. Seuls le jeu fictif et les dix ZIP publics dont l’empreinte est reconnue sont admis. Le fichier HTML inclus dans la branche contient exclusivement le jeu fictif. La lecture Nolio de l’étape 33 est un audit distinct. Aucun compte d’athlète n’est connecté à l’écran. [Console](../research/historical-physiology/coach_session_console.py) · [Vue locale](../research/historical-physiology/coach_session_view.py)

## 32. Durée enregistrée dans une bande de puissance

Le [protocole 45c6dc62](historical-physiology-coach-console-protocol.md) fixe deux semaines consécutives, la bande 190–210 W inclus et un minimum de 30 secondes consécutives dans un même enregistrement à 1 Hz. Aucun passage à vide entre deux efforts n'est comblé. La bande absolue permet de poser la même question à des enregistrements distincts. Elle ne représente pas une intensité physiologique commune aux athlètes. Un véritable TTE requiert une intensité de référence établie indépendamment et un critère d’arrêt ; l’étape 26 traite cette question séparément. [Étude de maintien à FTP20](https://kar.kent.ac.uk/69657/) · [Analyse du TTE TFCLab](historical-physiology-tte-and-coach-pairs-results.md)

Les dix archives publiques de terrain sont restées celles du manifeste gelé. Le ZIP et l’empreinte ont été contrôlés avant lecture. Huit archives ont fourni un rattachement exploitable des CSV aux séances. Une archive présente une ambiguïté de décalage temporel et une autre un support insuffisant pour retenir un décalage. Parmi les huit lisibles, une archive fournit un passage recevable la première semaine et la même archive la suivante.

| Cas réservés (cinq archives, deux semaines chacune) | Résultat |
|---|---:|
| Périodes attendues | 10 |
| Périodes avec un segment, datation et durée contrôlées indépendamment | 2 |
| Périodes lisibles sans segment recevable | 6 |
| Périodes dont la source ne peut être rattachée | 2 |
| Désaccord entre les deux calculs sur les huit périodes lisibles | 0 |
| Dépassement de la date de coupure | 0 |
| Sorties hors du périmètre sur les quatre demandes de décision, périodes lisibles | 0 sur 32 |

Le critère de faisabilité d’une observation positive est atteint. Le contrôle numérique couvre **8/10** périodes réservées, avec accord sur 8/8 vérifiables. La complétude sur dix périodes n’est pas atteinte. L’absence de lien fiable ne vaut pas absence d’effort. Le second calcul parcourt chaque échantillon séquentiellement, indépendamment du calcul par indices vectorisés ; il partage la même source, l’ancrage des semaines et les règles de sélection. Aucune preuve d’étalonnage du capteur, de maximalité, de continuité entre les échantillons ou de justesse d’un conseil. [Audit](../research/historical-physiology/coach_session_console_audit.py) · [Miroir officiel CC0](https://huggingface.co/datasets/GoldenCheetah/opendata-test)

## 33. Transfert en lecture seule sur Nolio

Le [protocole 62144fbd](historical-physiology-nolio-power-band-protocol.md) réserve la première activité de chaque couple compte–discipline sur la période du 20 novembre au 17 décembre 2026. Quatorze comptes actifs autorisés ont été examinés ; les calendriers de séances réalisées étaient complets. L’unité de décompte est le couple compte–discipline. Une séance restreinte n’a pas été remplacée. Pour chaque fiche admissible, la demande porte sur les indices 0 à 1199 de la puissance et du temps. Le calcul et le contrôle indépendant restent dans le traitement du connecteur.

| Issues de la première séance | Vélo de route | Home trainer |
|---|---:|---:|
| Comptes examinés | 14 | 14 |
| Aucune séance de la discipline dans cette fenêtre | 9 | 9 |
| Restriction signalée dès le calendrier | 1 | 0 |
| Fiche lue, sans courbe de watts disponible pour cette lecture | 4 | 4 |
| Préfixe recevable avec segment de 30 s dans la bande | 0 | 0 |
| Préfixe recevable sans segment de 30 s dans la bande | 0 | 1 |

Sur le seul préfixe exploitable, les deux calculs concordent. La faisabilité de **lecture** est établie pour ce cas home trainer. Aucun segment positif de 30 secondes n’a été démontré sur Nolio par cet échantillon et cette bande. Huit réponses sans watts ne permettent pas de conclure sur l’activité réelle. Un résultat négatif sur un préfixe ne s’étend pas à la sortie entière. Les restrictions et les zéros de disponibilité sont conservés au dénominateur. Aucune courbe, identité, date de séance individuelle ou donnée brute Nolio dans Git. [Projection de lecture](../research/historical-physiology/nolioPowerBandPrefix.mjs) · [Tests](../research/historical-physiology/nolioPowerBandPrefix.test.mjs)

## 34. Affichage réellement exécuté en navigateur

Le [protocole c97b7200](historical-physiology-offline-coach-view-protocol.md) porte sur le parcours visible. Chromium 158.0.8127.0 a chargé en mémoire dix dossiers hebdomadaires, JavaScript de page désactivé et contexte hors ligne. Sur 10/10 dossiers, le texte affiché et son état concordent avec la référence de contrôle : deux segments (durée, séance, décalage et dates vérifiés), six absences documentées et deux lectures indisponibles. Aucune date ou durée créée pour ces échecs. Les quatre rubriques ont été ouvertes au clavier 80 fois au total sur les deux largeurs testées, 390 et 1280 pixels. Aucun débordement horizontal, aucune requête HTTP(S) de page, aucun contrôle d’envoi. L’exemple HTML suivi dans Git a été reproduit à l’octet près. Ces résultats portent sur **ce lecteur local**. L’expérience d’un coach indépendant et la concordance dans Compass, 100 % Lab, Brief IA, IA et DET restent à établir. [Contrôle navigateur](../research/historical-physiology/coach_session_browser_audit.mjs) · [Calcul de référence](../research/historical-physiology/coach_session_expected.py)

**Isolation.** La console a aussi été exécutée dans un environnement vidé des identifiants de services sur une archive publique vérifiée et sur l’exemple fictif. Le contrôle système initial prévu avec strace n’a pu démarrer : le runtime refuse ptrace. Un contrôle de remplacement au niveau des événements d’audit CPython a été exercé avec deux sondes positives (ouverture de socket et ouverture en écriture bloquées). Les deux lancements normaux ont ensuite réussi sans tentative réseau, de mutation de fichier ou de sous-processus observée par cet audit. Le contrôle Python ne voit pas tous les appels natifs et ne remplace pas un traçage système. Le navigateur lui-même utilise un profil temporaire. Aucun serveur TFCLab, accès Nolio dans le lecteur ou publication de bouton. L’authentification, les autorisations et l’isolation serveur d’une future bêta restent à vérifier avant toute demande de déploiement. [Contrôle des accès de la console](../research/historical-physiology/coach_session_io_audit.py)

**Reproduction des essais.** Exécuter `python -B -m unittest -v test_coach_session_console` (4 tests réussis) et `node --test nolioPowerBandPrefix.test.mjs` (3 réussis). L’audit GoldenCheetah s’exécute par `python -B coach_session_console_audit.py /chemin/osf.json /chemin/archives`. Avec Playwright et Chromium installés localement, exécuter `node coach_session_browser_audit.mjs /chemin/osf.json /chemin/archives` ; les variables optionnelles `PYTHON` et `CHROMIUM` choisissent les exécutables. Le contrôle réseau et fichier de la console s'exécute par `python -B coach_session_io_audit.py --demo`. Les preuves physiologiques demeurent celles du [registre](historical-physiology-evidence-register.md).

**Prochaine validation.** Pour la lecture coach, réserver des décisions de revue datées sur des dossiers dont les sources manquent, sont complètes ou sont ambiguës. Comparer les conclusions humaines à la pièce disponible avant la décision et documenter les désaccords. Pour le diagnostic métabolique, poursuivre l’appariement d’un historique antérieur à un sprint/lactate comparable du même athlète. L’exécution de l’écran et la fin du créneau de nuit ne satisfont pas à elles seules les critères de candidature.
