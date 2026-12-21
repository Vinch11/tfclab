# Clark 2014 — résultat du pilote TFCL Signature (21/12/2026)

**Négatif pour l'ajout d'efficacité brute au modèle de puissance future** ; ni admission ni décision coach. [Gel v1 et amendement de provenance v2](historical-physiology-clark-tt-economy-protocol.md) commits b91401d8, 2ccbf4c3; [runner](../research/historical-physiology/clarkTtEconomyPilot.py) v1 65d511b2, v2 77d4785c. 

## Population, provenance et séparation
[Clark et al. 2014](https://doi.org/10.1371/journal.pone.0115308), [S1](https://doi.org/10.1371/journal.pone.0115308.s001), CC BY. Le supplément PDF a été acquis (186114 octets), SHA256 `2645bf86505f32908e43e044095720d30391fa9189b527978b0603ebeae2d2d8`. 19 cyclistes compétitifs masculins Océanie, groupes intervention court/long, 76 visites (4/personne), clés bijectives; 4 mineurs exclus avant fit; **15/15 adultes complets (60 visites)**, 7 court et 8 long. Contrôle écart fichier/article 10/9, exclu avant score (autre calendrier). V1 arrêté sur discordance moyenne TTPO pré; v2 corrige exclusivement l'interprétation de la moyenne publiée (les deux pré-tests, explicitement dans *Statistical analysis*), 8/8 contrôles TTPO/PPO de groupe ±1 W concordants. Aucun score effectué avant cet amendement.

Fit LOAO sur pré-test T1→T2 d'autres personnes (7–10 j), puis coefficients inchangés test T3 (J+7 après bloc)→T4 (J+14) chez la personne exclue. T3 ne sert jamais à l'ajustement. T4 exclusivement vérité réservée. Même n pour les 6 modèles, aucun recalibrage. TT 20 km simulé sur ergomètre (pentes variables), PPO GXT protocole +40 W/4 min, GE à 220 W en %. 

## Erreur et intervalles individuels au test temporel
MAE / RMSE / biais W, biais relatif et MAPE %, nombre dans ±2%, max %, couverture et largeur médiane % autour du point. Intervalles résiduels LOAO interne T1→T2 uniquement, descriptifs, non garantie de couverture. N=15 partout.

| Modèle | MAE W | RMSE W | Biais W / % | MAPE % | ±2% | Max % | Couverts | Largeur % |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| B0 moyenne train | 19,68 | 25,52 | −8,73 / −2,40 | 6,47 | 4/15 | 15,04 | 13/15 | 30,60 |
| B1 dernière TTPO | 10,27 | 13,15 | −7,33 / −2,57 | 3,55 | 5/15 | 12,03 | 14/15 | 17,02 |
| B2 TTPO affine | 8,81 | 11,25 | +1,40 / +0,44 | 3,04 | 6/15 | 9,01 | 14/15 | 12,89 |
| M1 TTPO+PPO | 9,96 | 12,24 | +3,45 / +1,13 | 3,40 | 4/15 | 8,89 | 13/15 | 12,19 |
| M2 TTPO+PPO+GE | 9,98 | 12,22 | +4,40 / +1,45 | 3,40 | 5/15 | 8,99 | 13/15 | 15,76 |
| M3 TTPO+GE (ablation) | 8,52 | 11,03 | +1,52 / +0,48 | 2,94 | 6/15 | 8,74 | 14/15 | 13,54 |

IC95% exact descriptif pour succès ±2% : 4/15 7,79–55,10%; 5/15 11,82–61,62%; 6/15 16,34–67,71%. Pour couverture : 13/15 59,54–98,34%, 14/15 68,05–99,83%. Réutilisation des folds, IC ne démontre pas validation indépendante. 
M2 erreur MAE +0,21% vs M1 et +13,23% vs B2 (meilleure B1/B2); 1/8 critères exploratoires seulement (intervalles disponibles sur chaque cas). M3 MAE −3,28% vs B2, inférieur au gain de 10% fixé, mêmes 6/15 ±2% et largeur plus grande : résultat secondaire insuffisant, pas de sélection post hoc. B2 lui-même dépasse 2% MAPE et 4% de largeur. Aucun modèle admis.

Répétitions pré-bloc T1/T2 (pas reproductibilité pure; entraînement habituel, pas calendrier réel) : TTPO MAE 9,67 W, biais +8,60 W, CV log approximé 2,02%; PPO 8,53 W, +6,53 W, 1,48%; GE 0,91 points %, +0,78 points %, 3,97%. Les deux mesures issues des gaz ECO/GE ne sont pas cumulées. 

## Conséquence coach et limites
Le test supplémentaire GE n'a pas démontré de gain utile à cette cible sur ce pilote ; **garder l'économie/efficacité différée**, ne rien prescrire, ni généraliser en « test inutile ». Distinguer TTPO sur parcours simulé 20 km de record 20 min, FTP/CP, PMA et chrono. Aucune valeur d'ambition/score Goal Fit, G-Index, VLamax ou APR dérivée. Pas de performances sprint maximales individuelles mesurées jointes; les sprints décrits sont des séances. Pas de lactate pré/post sprint, historique libre antérieur ni référence VLamax, pas de dates calendaires, pas de séparation centre/population, pas de femmes ni autre niveau; pas de jugement coach, effet causal, ni décision de plan évalués. PPO n'est pas PMA indépendante; OBLA 4 mmol/L ni LT1/LT2/MLSS; GE mesurée à charge fixe, non preuve d'équivalence historique. VO2peak de GXT disponible mais non évalué ici; les autres cibles restent ouvertes/au statut précédent.

## Reproduction
`python research/historical-physiology/clarkTtEconomyPilot.py /chemin/prive/source.pdf` (Python local, NumPy 2.3.5, SciPy 1.17.0, pdfplumber 0.11.9). Deux exécutions v2 identiques octet pour octet, sortie JSON agrégée SHA256 `947d0d2acb43d081954b64f5fbef7650a42198ca0213ceee7614c742b713d445`; hash incorrect /dev/null rejeté code 2, compilation OK. Runner sans réseau ni écriture, aucun contenu individuel versionné. 

## Autres acquisitions de cette passe (pas d'analyse de résultat)
- [Ferguson et al. 2023](https://doi.org/10.1371/journal.pone.0280658), S2 XLSX CC BY, SHA256 `a50968c686324dacc8bff2cc42c0519658bf454fc3b450095fe25a4f69bf6421` : 76 lignes distinctes, durées 1 s à 2 min, pas ancre aérobie indépendante, dates ni clé longitudinale répétée; écart article (56 jeux/27 athlètes), aucun fit; ne pas relier par supposition.
- [Almquist et al. 2020](https://doi.org/10.3389/fphys.2020.01000), [supplément](https://doi.org/10.3389/fphys.2020.01000), Figshare 12942800 CC BY 4.0, SHA256 `b0ac08eeffd182b9e56aaf9581250edbde80d2f8b2075ce85914aa26210eef69` : tableau groupé seul, pas de lignes appariées.
- [Hecksteden et al. 2016](https://doi.org/10.1371/journal.pone.0148810), S1 PDF CC BY SHA256 `d355cdf9d84c3d28bc76b570f2f2c5375b50af1b9aa71866990052bb8365471e` ; S2 DOCX SHA256 `be7561088a5c786dc21e5299d23d20258ae40d0a3fc348ea672eaba13fbcb6f9` : marqueurs sanguins et VO2peak initial, pas de performance ultérieure individuelle appariée, table de référence groupée ; aucun fit.
- [vLa_peak 2026](https://doi.org/10.1007/s00421-026-06270-1) données sur restriction confidentialité, pas accès ni contact; sprint 15 s et définition distincte, pas assimilé à VLamax. 
Prochaine étape prioritaire : chercher véritable source adulte sprint maximal isolé + ancre aérobie + performance future datées; ou appariement historique strictement antérieur / sprint-lactate, mêmes protocole et version. Avis coach indépendant toujours requis. Pas de reprise acquisition GoldenCheetah/Nolio, pas de transfert.


## Garde de lecture puissance de parcours, v2 (après résultat négatif)
[Protocole technique gelé](historical-physiology-signature-course-power-protocol.md) 86f366e3; [module](../research/historical-physiology/signatureObjectivePerformanceReview.mjs) 9fb74272, [tests](../research/historical-physiology/signatureObjectivePerformanceReview.test.mjs) 3a52a65f, [replay](../research/historical-physiology/clarkCoursePowerReviewReplay.py) 24f8f644, [démo fictive](../research/historical-physiology/signature_source_demo.html) 241700fb. Ajout uniquement descriptif, sans faire d'économie/GE un axe admis. Le coach peut séparer puissance moyenne W de la totalité du parcours, chrono, ambition, record 20 min. Ambition en W → chrono conservé mais non sélectionné comme scalaire de cet objectif et réciproquement. Source vérifiée (moyenne, capteur, date, parcours, achèvement) requise ; trace commune = dépendance, incohérence sur trace bloque les deux. Inventaires séparés. Aucune conversion temps-puissance. 
22 nouveaux contrôles techniques, suite locale 319/319 (contre 297). Replay réel de 15/15 TTPO adultes T3 sans dates calendaires, avec enveloppe technique attestée mais non utilisable comme validation : 15/15 revue source (date manquante), 0/15 sélection, 15/15 quatre vues identiques, Goal Fit null, zéro test automatique, dispense ou effet plan/rang. Deux exécutions identiques, résultat agrégé SHA256 `e3067f8fb2ec943298bcc358007108323ac25cf30e40b5f426cd8e2afb189b2f`; /dev/null rejeté code 2. Aucun lien au stable, aucun essai app/serveur ou revue humaine. Démonstration HTML statique fictive, pas interface réelle. La nouvelle ligne W ne constitue ni une métrique Signature admise ni un modèle Goal Fit.
