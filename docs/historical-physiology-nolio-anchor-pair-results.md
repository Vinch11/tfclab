# Profil vélo à partir de Nolio : disponibilité de deux entrées datées

18 décembre 2026. **Sur 14 comptes d’athlètes accessibles, un seul présentait à la fois une valeur FTP en watts et une masse en kilogrammes datées dans les 90 jours retenus.** Cette paire est nécessaire au modèle vélo étudié. Sa présence ne suffit pas pour produire un profil métabolique validé. Le seuil exploratoire de faisabilité, sept comptes sur quatorze, n’est pas atteint par cette voie de lecture.

| Contrôle sur la période du 19 septembre au 17 décembre 2026 inclus | Comptes |
|---|---:|
| Comptes uniques demandés et évaluables pour les deux séries | 14/14 |
| Clés natives FTP et POIDS présentes, numériques, unités attendues | 14/14 |
| Valeur FTP datée dans la série dédiée | 1/14 |
| Masse datée dans la série dédiée | 4/14 |
| Les deux valeurs dans la fenêtre | 1/14 |
| Au moins une des deux valeurs dans la fenêtre | 4/14 |
| Lecture défaillante, tronquée ou ambiguë pour au moins une cible | 0/14 |

**Ce que le coach peut en tirer.** Une série vide indique uniquement que cette requête ne renvoie aucune valeur dans la période. Une FTP peut déjà être documentée dans un compte rendu de test, une activité historique ou une autre source. Une masse antérieure peut aussi exister. Aucune hypothèse de stabilité ou valeur par défaut ne doit combler ce manque. Avant de proposer un nouveau test, rechercher une preuve existante avec date, protocole, unité et sport. Une provenance incomplète bloque la décision qui dépend de cette entrée. Le reste du dossier peut toujours présenter les observations disponibles. La consultation n’a créé ni test ni séance.

**Traçabilité.** [Protocole](historical-physiology-nolio-anchor-pair-protocol.md) gelé en 2eda31dc0d05ded6e65974f8e64fe1fdd18c01b8. Source : connecteur Nolio autorisé, liste d’athlètes du coach, catalogue par compte et séries de valeurs lues avec dates fixes, limite 100 et vérification de pagination. Compte personnel non ajouté séparément. Les filtres de catalogue FTP et poids ont permis d’identifier une seule définition native recevable par cible et par compte ; la FTP de course en km/h est exclue. Les réponses individuelles ont servi au calcul dans le contexte autorisé. Aucun enregistrement personnel dans Git.

Le prototype de recherche `research/historical-physiology/nolioAnchorPair.mjs` examine chaque réponse complète, l’identité du compte et de la série, l’unité, la validité de date et la valeur positive finie. Des valeurs contradictoires à la dernière date bloquent l’admission. Trois tests synthétiques passent avec `node --test research/historical-physiology/nolioAnchorPair.test.mjs`. Les décomptes du tableau proviennent des lectures réelles. Une nouvelle interrogation des mêmes dates peut changer si un utilisateur complète son historique.

**Limites et validation suivante.** La fenêtre de 90 jours ne démontre ni stabilité de la masse ni actualité de la FTP. Le recueil ne distingue pas FTP mesurée et estimée et ne comporte aucun contrôle de maximalité. Il n’établit pas quelle proportion de profils métaboliques pourrait être produite par tous les parcours disponibles. La justesse de la VLamax, du TTE et des priorités reste ouverte. La prochaine étape est de déterminer si des preuves antérieures déjà documentées peuvent compléter cette voie sans imputation, puis de tester que l’interface de recherche rend un dossier partiel utile et différencie preuve absente, accès défaillant et test ciblé nécessaire. Aucun plan dépendant de ces paramètres n’est admis.
