# R24b — garde de conflit nécessaire : course et fréquence, aucune autorisation

[Protocole](tfcl21-a2z-r24b-det-capacity-protocol.md) 5dada304 ; [prototype isolé et assertions](../research/historical-physiology/tfcl21DetNecessaryCapacityReview.mjs) 44de4be4 ; [R24](tfcl21-a2z-r24-det-quota-reference-results.md) 4bf9ec03. R24 : deux exécutions du runner complet (20 réponses chacune) identiques octet pour octet, SHA256 6b7c2f542ad49949aedc93bb427e7903a8f9700941e882d00dd6306a983ae53c ; pas une réplication indépendante.

| Cas candidat | S8 minimum incl. compétition externe | Capacité optimiste | Conflit avant composition (`pr`) | Conflit quota livré |
|---|---:|---:|---|---|
| H0–H4 | 10 | 9 | 5/5 | 5/5 |
| H5 | 8 | 7 | 1/1 | 1/1 |
| H6–H9 | aucun conflit par borne | — | 0/4 | 0/4 |

82 semaines de quotas avant composition et 82 quotas finaux : **6/82 + 6/82 conflits**, les six semaines exactement sous leurs minima constatés. Aucun autre conflit selon la borne. 10 assertions unitaires (dont course externe vs incluse, substitution brick, zéro double, invalides, jours interdits et absence d'autorisation) passent. Cette borne optimiste ne démontre PAS que les 76 autres semaines sont constructivement faisables. Même un calendrier conforme peut mal répartir disciplines, récupération, dose, progression ou intensités.

La revue locale combinée (capacité + invariants figés R24) indique 8/10 plans à examiner, dont 6 pour conflit nécessaire ; 2/10 non bloqués **par ce seul sous-ensemble** (aucune prescription autorisée, H7 vélo supplémentaire à examiner). Le garde n'est pas branché au moteur : une intégration éventuelle devra rendre l'incompatibilité visible au coach avant génération, montrer les minutes/caps des deux versions de semaine et ne jamais réduire de lui-même les minima ou changer disponibilité/course. Le choix de revoir la fréquence de compétition appartient à une politique explicite, non une optimisation arbitraire.

Reproduction : `node research/historical-physiology/tfcl21DetNecessaryCapacityReview.mjs r24.json` ; sortie SHA256 9929be060bb69dbc78254ceacf68e718ab77c5d75ff6123796f356a18405f6e8. `node --check` OK. Cas de développement du garde dérivés de R24, pas validation hors échantillon de ce nouveau garde. Aucun plan, dossier athlète ni service externe modifié, aucun changement de Brief/IA/stable. Prochain risque majeur : source des allures natation (cf. R24 : CSS ne circule pas vers la résolution de domaines depuis l'action publique), et garde de composition avant toute intégration ; évaluer sur cas indépendants, puis chemin IA local.
