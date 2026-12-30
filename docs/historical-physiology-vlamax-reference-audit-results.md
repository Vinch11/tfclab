# Référence lactate vélo : contrôle des 60 visites publiées par Harnish et al.
18 décembre 2026. **Le taux publié est arithmétiquement traçable sur les 60 visites.** Ce résultat lève un préalable documentaire à l’évaluation externe gelée. Le modèle historique de TFCL reste en abstention.

**Source et périmètre.** Harnish, Swensen et King (2023), *Reliability of the 15-s Maximal Lactate Accumulation Rate (VLamax) Test for Cycling*, table A1 et équation de la section méthodes, CC BY 4.0. Deux visites ordonnées pour 30 cyclistes (18 hommes, 12 femmes), même cohorte que l’étape 8. [Article](https://doi.org/10.3390/physiologia3040040) · [XML de l’éditeur](https://mdpi-res.com/d_attachment/physiologia/physiologia-03-00040/article_deploy/physiologia-03-00040.xml). SHA256 du XML effectivement téléchargé : c3f281618ab0da75f068965a1f92b52638b4413c301f6f4e3e597c577bc2ae27.

Le [protocole](historical-physiology-vlamax-reference-audit-protocol.md) a été gelé en c1d3c47b8b64d3d965aeb5da25ca8a079835ba7b après la lecture de l’étape 8, avant le nouveau calcul. Pour chaque visite, le numérateur est le pic sanguin publié moins le lactate pré-sprint ; le dénominateur est 15 secondes moins le temps alactique estimé selon la chute de puissance de 3,5 %. Le critère de 100 % concerne l’intégrité arithmétique du lot. Les arrondis aux bornes sont inclus.

| Visite | Lignes | Non recevables | Compatibles avec arrondis du lactate et du temps | Compatibles avec temps affiché exact |
|---|---:|---:|---:|---:|
| Première | 30 | 0 | 30 | 30 |
| Seconde | 30 | 0 | 30 | 30 |

Les deux visites sont compatibles chez 30/30 participants. Écart absolu médian du calcul nominal : **0,000252 mmol/L/s** ; maximum : **0,000500 mmol/L/s**. Ces écarts portent uniquement sur la reproduction de la formule au niveau de précision publié. Les 60 visites restent 30 paires, sans ajout d’athlètes ni nouvelle preuve intercentre. La référence réutilise la puissance pour définir le temps alactique : une association avec la puissance peut donc comporter une dépendance mathématique.

**Portée pour la décision.** L’annexe peut rester la cible protocolaire du test de transport externe préenregistré. Le résultat ne mesure ni l’incertitude de la prise de sang ou du pic échantillonné, ni l’erreur individuelle du modèle ou la couverture prédictive. Pour le même échantillon, la MAE de persistance entre visites reste **0,162 mmol/L/s**. Aucune validation d’un flux glycolytique musculaire, d’un premier limiteur ou d’une prescription. L’historique libre antérieur manque toujours. Aucun changement de zones, séances ou plan.

**Reproduction.** Depuis research/historical-physiology : `python vlamax_reference_audit.py article.xml` et `python -m unittest -v test_vlamax_reference_audit`. Quatre tests réussis, avec vérification d’arrondis et de bornes inclusives, de données irrecevables, d’incompatibilité et de doublons. Ces tests vérifient le calcul ; le décompte de 60 provient du fichier publié. Aucun enregistrement personnel dans Git.

**Suite ouverte.** Exécuter le [transport gelé](historical-physiology-vlamax-transport-protocol.md) si le CSV de développement autorisé peut être récupéré avec son empreinte. Sinon, progresser par un protocole distinct sur données accessibles, avec séparation stricte des personnes et des visites, et conserver l’évaluation intercentre ouverte. L’audit de référence ne débloque ni la candidature ni le déploiement.