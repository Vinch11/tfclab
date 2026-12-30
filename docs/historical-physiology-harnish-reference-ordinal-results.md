# 26/12/2026 — Répétabilité ordinale du marqueur sanguin vélo : test nouveau des quatre coupures historiques

**Résultat négatif sur la stabilité des catégories, pas validation ni réfutation du modèle exact TFCL.** Sur 30 paires réelles, avec deux sessions de référence sprint/lactate, 14/30 (46,7 %) restent dans la même bande arithmétique, 14/30 changent d'une bande, 2/30 d'au moins deux. Le gel exigeait >=80 % identiques et <=5 % non adjacentes : 0/2 critères exploratoires. Les seuils de candidature scientifiques antérieurs sont inchangés.

## Traçabilité

- Protocole gelé avant acquisition du tableau complet et calcul : [70338d9e](https://github.com/Vinch11/tfclab/commit/70338d9e3dbfae406ba1a7544e7d81b40d99d065), [protocole](../research/historical-physiology/harnish_reference_ordinal_protocol.md). Les résultats continus antérieurs (même cohorte) et des extraits de recherche étaient connus avant le gel. Aucun nouveau résultat ordinal n'avait été calculé. Rectification bibliographique : revue **Physiologia**, non Sports (coquille du protocole).
- Harnish CR, Swensen TC, King D. Reliability of the 15-s Maximal Lactate Accumulation Rate (VLamax) Test for Cycling. Physiologia 2023;3(4):542–551. [DOI 10.3390/physiologia3040040](https://doi.org/10.3390/physiologia3040040), [page officielle, annexe A table A1](https://www.mdpi.com/2673-9488/3/4/40#app1-physiologia-03-00040). Licence article [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) explicitement visible sur page éditeur. Les autres données sont réservées aux demandes : aucune sollicitation, aucun accès à ces données. Nouvelle lecture complète réussie du tableau publiquement affiché HTML via index web officiel, non du XML précédemment refusé. Tables accessibles : 60 lignes, 14 champs, 30 clés attendues, 2 visites chacune, aucune exclusion. Pas d'identifiants ni de lignes en Git.
- Population : 18 hommes cyclistes entraînés, 12 femmes entraînées dont certaines non cyclistes; adultes 18–50 ans, critères de sélection et ergomètres distincts, États-Unis. Deux sprints vélo maximaux 15 s, au maximum 7 jours entre visites hommes et 4 jours femmes. Taux sanguin publié calculé avec différence pré–pic lactate et durée après retrait du temps alactique dérivé de la puissance; il n'est pas le flux métabolique véritable ni une vérité sans bruit.
- Coupures arithmétiques fourchettes historiques natives vélo (pas une définition validée de classes) : 0,35 ; 0,55 ; 0,75, borne égale dans classe supérieure. Correspondance exacte vérifiée dans `getVLamaxV2EnhancedCategory` blob 0127f08527eae65784d56f64e36577c6cd35d588, stable 6921987f. Aucun ajustement, pas de cinquième classe. Aucun appel de l'estimateur faute d'ancre aérobie indépendante, FTP/P5 ou historique compatible. 
- [Runner Python isolé](../research/historical-physiology/harnish_reference_ordinal.py), commit fb42ee15. Reproduction : copier seulement les 60 lignes de table A1 de l'éditeur (sans en-tête, séparateur |, éventuellement préfixe L342: etc. de l'index, aucun téléchargement privé), fichier local protégé non versionné. `python harnish_reference_ordinal.py fichier_local.txt`, `python harnish_reference_ordinal.py --self-test`. Extraction exacte utilisée : préfixes L342–L401 inclus, ordre original, nouvelle ligne finale; SHA256 ead57eee77c02665cbb662050be07ff737576b61f7f5efe4c6477dcb6e805a78. Deux exécutions identiques, SHA256 sortie 3381aa8ea1b506dc5da7d41bcbc04c078c82994ca8694b077e591acbce8b2d46. Compilation, 6 checks synthétiques, refus d'une ligne manquante et doublon passés, clés 1–30 vérifiées. Tests techniques seulement.

## Résultats agrégés

| Classe visite 1 \ visite 2 (ordre des bandes) | 1 | 2 | 3 | 4 | Total |
|---|---:|---:|---:|---:|---:|
| 1 | 0 | 0 | 1 | 0 | 1 |
| 2 | 2 | 4 | 1 | 0 | 7 |
| 3 | 1 | 6 | 3 | 3 | 13 |
| 4 | 0 | 0 | 2 | 7 | 9 |
| Total | 3 | 10 | 7 | 10 | 30 |

| Mesure | Toutes paires | Sensibilité, retenues à visite 1 uniquement |
|---|---:|---:|
| n retenu | 30/30 | 17/30 (56,7 %), 13 abstentions |
| Exact | 14/30 (46,7 %), IC95 Wilson 30,2–63,9 % | 9/17 (52,9 %), IC95 31,0–73,8 % |
| Adjacent | 14/30 | 7/17 |
| Non adjacent | 2/30 (6,7 %), IC95 1,8–21,3 % | 1/17 (5,9 %), IC95 1,0–27,0 % |
| Erreur ordinale moyenne en nombre de bandes | 0,600 | 0,529 |
| Montée / descente | 5 / 11 | 1 / 7 |

La sensibilité retire les visites 1 à distance <=0,06 d'une frontière (marge historique native du calcul d'estimation transposée numériquement uniquement comme scénario). Sur les 30 paires, 3/30 (10,0 %, IC95 Wilson 3,5–25,6 %) des taux répétés sont à +/-0,06 du premier. La largeur fixe 0,12 n'est ni un intervalle probabiliste de la mesure ni une estimation de l'incertitude du modèle. 8/17 déterminés après cette abstention de sensibilité changent encore de classe. Pas de nouveau seuil, pas d'optimisation, aucune inférence causale. 

## Conséquence directe pour la recherche G-Index

Même en prenant le marqueur sanguin publié plutôt qu'une sortie TFCL, les coupures historiques ne fournissent pas une cible catégorielle reproductible dans cette cohorte/protocole. La faible stabilité n'établit pas l'origine des changements (mesure, variabilité biologique, protocole, ou frontières), ne s'extrapole pas à CAP, à d'autres références ou à d'autres niveaux. Cohorte réutilisée, petit effectif, pas validation par centre indépendant, pas classifieur évalué, pas marge calibrée. La classe exacte en comparaison à une mesure isolée n'est donc pas une preuve suffisante. Ne pas déduire qu'un estimateur sera nécessairement aussi instable; ne pas calibrer sur ces mêmes visites, ne pas élargir/réinventer des bandes pour réussir. 
- Prochaine action indispensable : nouvelle cohorte ouverte avec entrées natives exactes strictement antérieures, ancre aérobie indépendante et référence sprint/lactate compatible répétée (ou protocole indépendant distinct), réserver par athlète/temps/centre. Tester erreur numérique, stabilité, couverture calibrée, erreurs ordinales et abstention contre référence répétée/protocole spécifié, comparateurs standard. Fixer les classes uniquement sur développement avant ouverture de test, conserver les critères d'admission initiaux.
- Adéquation/zone objectif-distance-ambition : aucun verdict sur ce jeu (aucune performance réservée et ambition indépendante), aucune nouvelle cible ou idéal.
- Pas de décision clinique ni de coaching évaluée, aucune révision du TFCL stable, Nolio, classement, zones, plans/séances, aucune intégration, fusion, activation, envoi externe, contact, déploiement. Le G-Index candidat reste non admis et toute VLamax compatible documentée demeure une donnée distincte.
