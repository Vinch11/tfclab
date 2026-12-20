# Étape 70 — Brief coach local sur les vrais dossiers réservés

20 décembre 2026, Bruxelles. [Protocole préenregistré](historical-physiology-local-review-isolation-protocol.md), commit ef05270f24bae7eafd6874b49311f03dbcc7881a, avant exécution. Même paquet aveugle étape 69, SHA-256 `12dfe30f7d8ef6c1e522905bded1a9a048dc46aa1308a30696cea2191474247f`, 5 archives CC0 réservées, 10 périodes ; aucun nouvel échantillon, aucun examen du modèle scellé.

| Critère local | Résultat |
|---|---:|
| Requêtes HTTP réellement exécutées, avec statut attendu et en-têtes sans cache | 32/32 |
| Cas / questions affichés au réviseur autorisé | 10/10 / 20/20 |
| Sections agrégées coach | 6/6 |
| Identifiants individuels de cas dans le Brief | 0 |
| Liens externes HTML | 0 |
| Ouverture instrumentée d'un fichier sous /sealed/ | 0 |
| Avis indépendants reçus | 0/20 |

Bilan du paquet : 2 passages enregistrés, 4 absences étayées uniquement dans les fichiers admis, 2 absences indéterminées, 2 périodes non rattachées. La vue coach ne montre ni durée individuelle, ni prédiction, ni hiérarchie fabriquée. Les axes TTE et durabilité restent distincts et non prescriptifs. Le réviseur dispose des faits, pas des sorties TFCL. Vérification réelle de réponse aux capacités croisées, demandes non autorisées, chemins scellés, chemins de traversée, paramètres, Host externe et méthodes d'écriture. Serveur arrêté après audit. Aucune donnée individuelle ni capacité enregistrée dans Git.

## Exécuter localement

Depuis `research/historical-physiology`, avec Python, après génération du paquet exact de l'étape 69 ([mode opératoire](historical-physiology-direct-review-results.md)) :

```sh
python audit_local_review_brief.py /chemin/reviewer/packet.json 12dfe30f7d8ef6c1e522905bded1a9a048dc46aa1308a30696cea2191474247f
python localReviewBrief.py /chemin/reviewer/packet.json 12dfe30f7d8ef6c1e522905bded1a9a048dc46aa1308a30696cea2191474247f
```

Ouvrir uniquement l'adresse loopback affichée par la commande et saisir la capacité du rôle. Ne pas partager les identifiants. Arrêter avec Ctrl-C. Ce n'est pas un lien public ou intégré à TFCL. [Code du Brief](../research/historical-physiology/localReviewBrief.py) · [Audit HTTP](../research/historical-physiology/audit_local_review_brief.py).

## Frontière de preuve

HTTP local testé, HTML inspecté, interaction navigateur non exécutée ici ; authentification de production, séparation OS des utilisateurs, export externe, parité avec IA/DET et admission scientifique non démontrés. Le même opérateur OS pourrait accéder aux fichiers scellés séparément : fournir au réviseur uniquement le paquet aveugle et ne révéler les sorties qu'après verrouillage daté des avis. Aucun avis simulé, aucun calcul d'accord/erreur recevable. Aucun droit prescriptif. 

A — VLamax : nouvelle piste Gotti et al. 2026, DOI 10.3390/sports14100423, 22 cyclistes entraînés, sprint 30 s après charges alternatives ; données sur demande, historique individuel public admissible non établi, protocole non concordant. Pas de contact ni d'accès aux données restreintes. Aucun appariement ajouté. B — la pièce maintenant nécessaire est un avis indépendant daté, aveugle pour chacun des 20 items, scellé avant accès aux sorties et évalué contre la baseline selon le protocole 69. C — Brief local expérimental consultable ; pas une bêta scientifique admise ni un déploiement. Continuer l'acquisition individuelle licite et obtenir la revue indépendante autorisée, sans multiplier les fixtures.
