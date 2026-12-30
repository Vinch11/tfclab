# Étape 60 — le désaccord des experts doit faire partie de la référence des décisions CAP
19/12/2026. **Recherche, aucune autorisation de plan ni d'export.** [Protocole](historical-physiology-expert-plan-review-protocol.md) gelé avant lecture du tableau complet `29ee13acc5521e41b6462ee71b22c35623c949fc`, complément après lecture avant calcul `39b7c876cb4fce1a65d6853f05273e40f466d26e`, SHA256 `0b91ff8ab2b4c1eeedeed9f4c74d27096b1308eff7e67f1797cfd28d6d4de93d`. Analyse secondaire non aveugle.

## Source et indépendance
Düking P et al., JSSM 2024, [DOI 10.52082/jssm.2024.56](https://doi.org/10.52082/jssm.2024.56), [tableau 2 public](https://www.jssm.org/tablejssm-23-56.xml/table002.xml), [texte et méthode](https://www.jssm.org/jssm-23-56.xml-Fulltext). Trois plans CAP de six semaines créés avec ChatGPT (version rapportée 3.0.1, 23/05/2023) pour un homme fictif de 20 ans, niveau novice ; quantité de contexte et dialogues diffèrent. 10 évaluateurs (masters/doctorats, 7±2 ans expérience, différents niveaux sportifs), comité EV2023/7-2609. Jugements humains sur sorties externes, non sur TFCL ; dates individuelles de notation et procédure d'aveugle non établies, pas de suivi sportif ni d'athlète réel, pas de décision TFCL datée. Les auteurs déclarent les données individuelles accessibles sur demande seulement. Licence éditeur CC BY-NC-ND 4.0 : lecture de faits publics et calcul mathématique original, pas de reproduction des plans, table, figure, notes ou données, pas de redistribution ni utilisation produit ; aucun contact.

Publications du même groupe scientifique antérieurement identifiées pour le lactate : ici population et comité différents, tâche distincte ; pas de décompte avec des athlètes/mesures physiologiques. Le résultat ne mesure pas directement qualité du Brief stable ni celle d'une version IA moderne.

## Analyse des 22 critères et 10 évaluateurs
L'échelle publiée contient 0 = non applicable en plus de 1–5. Ne pas traiter 0 comme une mauvaise note ni une décision favorable. Sous l'hypothèse explicite de dix notes par critère (figure indique n=10), l'interprétation de la largeur d'étendue comme max−min et médiane centrale ordinaire, 66/66 lignes plan–critère admettent un histogramme compatible. Énumérer les 3 003 compositions de 10 en six catégories ; pour chaque ligne extraire bornes marginales. Sensibilité admet une médiane à ±0,5 de l'entier publié. Aucune hypothèse de distribution normale ou dépendance entre critères nécessaire. Pas de reconstruction des notes réelles.

| Agrégat (220 occasions / plan) | Peu renseigné | Intermédiaire | Le plus renseigné |
|---|---:|---:|---:|
| Notes 0 non applicables possibles | 109–155 | 71–112 | 0–44 |
| Notes 1–2 défavorables possibles | 11–80 | 3–76 | 7–101 |
| Notes 3 neutres possibles | 1–69 | 0–91 | 0–129 |
| Notes 4–5 favorables possibles | 3–45 | 35–97 | 70–161 |
| Critères avec 10/10 favorables possibles (min–max) | 0–0 | 0–1 | **0–0** |
| Critères avec au moins une note 1–2 ET une 4–5 possibles | 1–10 | 1–14 | **6–22** |
| Paires de notes de pôles opposés (990 paires par plan) | 1–241 | 1–336 | 31–536 |

Les bornes ne constituent pas une distribution conjointe ; ne pas sommer minima ou maxima pour obtenir un histogramme réel. Le meilleur plan doit avoir au moins 59/220 occasions non favorables, dont au moins 7 jugements défavorables (les autres peuvent être neutres, non applicables ou défavorables). **Au moins six critères présentent un désaccord de fond entre évaluateurs** (et ≥31 paires opposées, sans considérer celles-ci indépendantes). Même en acceptant l'arrondi ±0,5, zéro possibilité d'unanimité favorable pour le plan le plus renseigné, au moins 58/220 occasions non favorables, ≥6 défavorables, ≥6 critères polarisés et ≥31 paires opposées.

Gain descriptif en notes favorables TP3−TP1 : +25 à +158, 15/22 critères ont nécessairement plus d'avis favorables (sensibilité +23 à +159 et 14/22). TP3−TP2 : −27 à +126, 8/22 garanties locales (sensibilité −28 à +128, 8/22). Le gain global du plus renseigné sur le moins renseigné est robuste aux hypothèses ; il ne signifie pas consensus. Les kappas de Fleiss rapportés par l'article diminuent .43, .247, .00 ; pas de recalcul ni IC possible avec les agrégats, une variation de prévalence des catégories peut aussi influencer kappa. Les comparaisons portent sur trois plans, non 660 décisions indépendantes.

Exemples exploratoires dans le plan le plus renseigné, choisis après calcul : la procédure de testing générale et la stratégie générale de suivi ont chacune 5–9 évaluations favorables mais 1–4 défavorables dans l'analyse principale. Le jugement global peut avoir 5–9 avis favorables, sans unanimité. La progression du volume peut avoir entre 0 et 4 favorables sur 10. Aucune de ces bornes n'établit une norme de progression ni un avis sur le plan d'un athlète réel.

## Implication pratique pour la référence TFCL et le Brief
Ne pas utiliser la médiane favorable d'une revue comme étiquette certaine pour entraîner/évaluer le choix de limiteur, de zone ou de charge. Pour une future validation indépendante, conserver un jugement par décision et par évaluateur, la distinction non applicable/non évalué/défavorable, la date antérieure à la révélation du résultat et l'ancrage physiologique, puis faire traiter les divergences par une adjudication indépendante avec règles figées. Le consensus strict de cette analyse est un test exploratoire de référence, **pas** un nouveau seuil de mise en service. Les critères bêta existants et la séparation locale du Brief ne changent pas.

## Reproduction et suite
Code générique de recherche `expert_plan_review.py` ; aucun tableau source embarqué. Dans un fichier local non destiné au dépôt, saisir n=10 et les paires [médiane, largeur d'étendue] de chacune des 22 lignes (sans les sous-totaux) dans l'ordre publié, séparément par plan, format `{"n":10,"plans":[[[m,w],...],...]}`. Le tableau public est consultable sur le lien ci-dessus. L'entrée temporaire n'est pas conservée en Git. Les deux commandes reproduisent les agrégats :
```sh
cd research/historical-physiology
python -B expert_plan_review.py /chemin/aggregats_autorises.json
python -B expert_plan_review.py /chemin/aggregats_autorises.json --rounded
python -B -m unittest -v test_expert_plan_review
```
7/7 tests logiciels exécutés (énumération indépendante exhaustive sur petites fixtures, NA, bornes, refus, consensus et agrégation). Aucune validation indépendante de la pertinence des décisions TFCL. Pas de changement d'interface car aucun nouveau droit de décision.

**Voies distinctes ouvertes :** Petreça et al. [10.1177/17479541251406721](https://doi.org/10.1177/17479541251406721), publié en ligne 30/12/2025, trois profils fictifs CAP et avis de coaches. Résumé public, échelle inversée 1 correct à 4 incorrect ; risque d'avis discordants plus net sur cas avancés. Article restreint, supplément signalé mais non ouvert ni téléchargé faute de licence et accès vérifiés. Ne pas compter comme paires TFCL. En physiologie, du Plessis et al. [Dryad 10.5061/dryad.76hdr7sxv](https://doi.org/10.5061/dryad.76hdr7sxv), 16 cyclistes entraînés d'un programme australien, fichier de tests CWR 2/4 min et puissance de sprint pré/post, gaz et lactate. Le catalogue liste six fichiers, téléchargement requiert connexion, licence dataset non explicitée dans la vue consultée. Pas de téléchargement ici, évaluer prochain protocole sur erreur du proxy 2→4 min avec données/licence vérifiées ou agrégats publiés ; CWR aigu et pertes de sprint ≠ TTE ouvert ni durabilité longue ni référence VLamax compatible. Toujours rechercher le sprint/lactate avec historiques libres antérieurs et une archive de décisions réelles datées. 0 paire historique VLamax nouvelle et 0 décision TFCL nouvelle admise. Aucune fusion, activation, déploiement, données Nolio, transfert, zones ou plans.
