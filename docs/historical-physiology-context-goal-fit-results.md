# TFCL Signature — contexte du bilan et valeur additionnelle des observations (21/12/2026)

**NO-GO candidature; progrès expérimental.** Deux sources individuelles nouvelles sous licence CC BY ont été effectivement analysées (12 et 10 personnes, échantillons distincts, pas de regroupement). Une troisième acquise mais non appariable de façon sûre. Préenregistrements avant évaluation: [Carter](historical-physiology-carter-context-goal-fit-protocol.md) commit 15bcb59f32ae1a3bac0fe237221e4e697a1917e3 ; [Stone](historical-physiology-stone-goal-fit-context-protocol.md) e00dca662bb3c9d43f2bb2f4bf974386917a67c5 ; [garde contexte](historical-physiology-signature-oxygen-context-guard.md) d6c0624f4615927bb93cf9877634b935eacc2762. Aucun ajustement des critères après score.

## 1) Carter 2019 — même bilan rampé, autre contexte

Carter EA, Sheel AW, Milsom WK, Koehle MS. https://doi.org/10.1371/journal.pone.0210841 ; S1 https://doi.org/10.1371/journal.pone.0210841.s001, Canada, 12 adultes hommes cyclistes compétitifs, rampes randomisées dans la même visite (FiO2 0,209 / 0,147), 16,1 km TT lors des visites suivantes. Le score primaire Goal Fit est **non évalué**: article 11 TT complets, fichier 12 paires PN/PH positives, aucune cellule commentée ou ligne masquée indiquant abandon; on ne peut pas inférer l'achèvement d'une puissance positive. Zéro cible TT analysée, pas de filtre de résidus, aucun usage de la condition pharmacologique. Alternative prédéfinie au gel: analyse des 12 paires de rampes, âge adulte et jointure exacts; 12/12 VO2 normoxie concordent avec la colonne mL/kg/min des démographies. L'ordre des deux rampes n'est pas attesté individuellement, donc accord/transfert contextuel interne, pas validation chronologique ni répétabilité à même contexte.

| Cible en hypoxie | Modèle | MAE | RMSE | Biais | Max abs. | Dans marge | Couverture 90% interne | Largeur médiane |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| PPO W | Report brut normoxie | 60,167 | 61,034 | +60,167 | 82 | 0/12 (±25 W) | — | — |
| PPO W | Groupe LOAO | 19,000 | 24,829 | 0 | 42,818 | 7/12 | — | — |
| PPO W | Affine LOAO | 7,750 | 9,208 | +0,188 | 19,364 | 12/12 | 11/12 | 38,442 W |
| VO2peak mL/kg/min | Report brut normoxie | 15,283 | 16,004 | +15,283 | 21,4 | 0/12 (±5) | — | — |
| VO2peak mL/kg/min | Groupe LOAO | 5,891 | 7,020 | 0 | 14,545 | 6/12 | — | — |
| VO2peak mL/kg/min | Affine LOAO | 3,319 | 4,509 | +0,103 | 11,991 | 10/12 | 11/12 | 23,900 mL/kg/min |

Affine PPO: 7/7 gates exploratoires, meilleur que groupe 9/12 et report 12/12. Affine VO2: 6/7, largeur dépasse 10 ; meilleur que groupe 9/12, report 11/12. IC95% binomial exact descriptif pour PPO 12/12 dans marge: 73,54–100%; VO2 10/12: 51,59–97,91%; couverture 11/12: 61,52–99,79% pour les deux. Report brut 0/12 dans marges (IC 0–26,46%). Les intervalles imbriqués LOAO sont diagnostiques, pas des garanties de généralisation. Pas de coefficient exporté, pas de vraie répétabilité ni centre externe. PPO terminale != PMA gazeuse; VO2 mesurée par rampe distincte. L'affine PPO est une piste de réplication protocolée, non un modèle de correction d'altitude ou de zones. Les mesures d'un contexte demeurent observables mais ne comblent pas l'autre.

## 2) Stone 2017 — une performance passée déjà très informative

Stone MR, Thomas K, Wilkinson M et al. https://doi.org/10.1371/journal.pone.0173120, S1 https://doi.org/10.1371/journal.pone.0173120.s001, UK, 10 hommes compétitifs, 31,4±6,3 ans rapportés, âge individuel non vérifiable; tous les 10 codes joints de façon exacte, 0 abstention et 30 bins Ptot positifs par personne. GXT après paliers submaximaux, familiarisation, BL 4 km, conditions +2% et +5% du pacing de l'avatar, ordre équilibré pour ces dernières, BL et GXT strictement antérieurs. Cible = moyenne des dix puissances moyennes par bin 400 m, **pondération distance**, pas moyenne temporelle ni chrono. On n'utilise ni Pan/Paer modélisées, ni post-lactate, ni la feuille Speed sans unité explicite. Ni sprint maximal, ni APR ou VLamax. Contraste C = deux demi-efforts BL, même dépendance que X; aucune double preuve. Analyse interne LOAO par athlète; aucun recalage entre conditions avec les sorties test.

| Cas | Modèle | MAE W | RMSE W | Biais W | Max abs W | ±20 W | Couverture interne | Largeur W |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| +2% primaire | B0 groupe | 11,213 | 15,535 | 0 | 35,688 | 8/10 | — | — |
| +2% | B1 report BL | 9,120 | 10,447 | −8,501 | 18,438 | 10/10 | 9/10 | 36,876 |
| +2% | M1 BL | 5,723 | 7,251 | −0,329 | 12,796 | 10/10 | 10/10 | 26,063 |
| +2% | M2 BL+VO2 | 6,310 | 7,843 | −0,654 | 13,529 | 10/10 | 10/10 | 27,471 |
| +2% | M3 BL+VO2+C | 6,573 | 7,861 | −0,569 | 13,229 | 10/10 | 9/10 | 27,137 |
| +2% | M4 BL+C | 6,093 | 7,252 | −0,350 | 12,451 | 10/10 | 10/10 | 25,365 |
| +5% secondaire | B0 groupe | 13,448 | 17,509 | 0 | 35,105 | 8/10 | — | — |
| +5% | B1 report BL | 8,457 | 10,546 | −5,700 | 23,582 | 9/10 | 9/10 | 47,165 |
| +5% | M1 BL | 8,307 | 10,807 | −0,065 | 21,317 | 8/10 | 8/10 | 44,387 |
| +5% | M2 BL+VO2 | 8,488 | 11,536 | −0,578 | 24,662 | 8/10 | 8/10 | 49,157 |
| +5% | M3 BL+VO2+C | 9,465 | 12,402 | −0,375 | 24,930 | 8/10 | 9/10 | 50,196 |
| +5% | M4 BL+C | 9,117 | 11,410 | −0,335 | 21,404 | 8/10 | 9/10 | 46,274 |

Primaire M3 gagne 27,92% vs B1 (8/10 erreurs réduites), mais **dégrade** M2 de 4,16% (seulement 4/10 réduites). M2 vs M1 dégrade 10,27% (3/10 réduites), M4 vs M1 dégrade 6,48% (5/10 réduites). M3 vs M4 dégrade 7,87% (3/10 réduites). 1/7 gates M3 échoue (gain additionnel conjoint). Secondaire: M3 vs B1 dégrade 11,91% (6/10 réduites), vs M2 dégrade 11,51% (2/10), M2 vs M1 dégrade 2,18% (7/10), M4 vs M1 dégrade 9,75% (2/10), M3 vs M4 dégrade 3,81% (4/10); 2/7 échouent (gain et largeur). Les IC exacts descriptifs 10/10 ±20 W ou couverts: 69,15–100%, 9/10 55,50–99,75%, 8/10 44,39–97,48%. Aucune identification d'une catégorie de profil ou validation du test réduit. Sur cette petite étude contrôlée, l'ajout du bilan et du contraste de pacing n'a pas passé la preuve de valeur additionnelle à l'historique simple; **ne pas les imposer pour ce seul motif**, sans conclure que VO2 n'a aucune utilité physiologique. Le modèle M1 est exploratoire, pas sélectionné pour déploiement. Conditions de pacing modifiées, aucun essai neutre répété, pas d'objectif de chrono, validation centre/temps de recrutement externe ni avis de coach.

## 3) Acquisition non appariable

Saunders et al. 2019, https://doi.org/10.1371/journal.pone.0222982 S1 CC BY, SHA256 f3fe57cb0dcf6b8780b893e01b9f589cbb892e090a8e660e05a80910a98fcba8. Femmes cyclistes, 30 recrutées 28 finissent. Onglet Participants avec codes, TT 1 km deux blocs codes, onglet VO2max 30 lignes **sans code**. Pas de liaison vérifiée par clé entre VO2 et TT, ni justification de réconcilier par ordre de ligne, poids ou inférence d'identité. Zéro paire admissible au modèle, aucun score. Ne pas demander aux auteurs.

## 4) Garde-fou commun en réponse au risque réel

[Protocole](historical-physiology-signature-oxygen-context-guard.md). V2 de `signatureProfileReview.mjs`: l'observation vélo garde le contexte d'oxygénation explicite; lorsqu'un objectif le spécifie, valeur unique non sélectionnée si contexte différent/inconnu, source existante à revoir (pas nouveau test automatique). Compatibilité de libellé et dose exacte ne sont pas une preuve d'équivalence. Le calcul descriptif APR est empêché en présence d'un contexte explicite incompatible/missing ou d'un objectif incompatible. Aucun changement de portée CAP/natation, ni de hiérarchie. Les quatre vues locales partagent un objet; pas d'export IA. 19 nouveaux scénarios synthétiques ; **242/242 tests ciblés** après resynchronisation du runner de test critique depuis la branche (première exécution locale sur fichiers antérieurs 240, ne pas compter celle-ci comme version finale). Code 7bc4f3da370e032191e14b4ef00e7d56138c9527, tests e8d34ea59e1446495a3cc3b4bf79f7a8a7a47ca0. Aucune mesure individuelle de Carter injectée dans le profil canonique: dates réelles individuelles non fournies. [Démo statique fictive actualisée](../research/historical-physiology/signature_source_demo.html), 31357322ed6092f7c07fb61066639958dbc295f7, contrôle source sans script/formulaire/URL externe, CSP restrictive; non testée en navigateur durant cette passe. Ce n'est pas une intégration stable ni une validation coach.

## Reproduire
Archives obtenues directement via endpoint éditeur `https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.<id>.s001&type=supplementary`, conserver hors Git. Les runners vérifient SHA256 avant lecture. `python research/historical-physiology/carter_context_screen.py <S1 Carter.xlsx>` (code gelé 7ef82c90910ab7ad124678b4fc7bc8554f0a63c8, SHA256 source 7d177b9e21982634253e93dae58266056038e41981600b4aa26c71a0f6c38df8); `python research/historical-physiology/stone_goal_fit_context.py <S1 Stone.xlsx>` (code gelé a0b14e87de2757c2ed5b8a002cf11ea0dd409e8f, SHA256 be9027298223e7557a95887aed8adc045510607912f8d6d6aab0548632b1880c). Deux exécutions identiques par source, mauvais fichier rejeté; avertissement openpyxl sur extension XLSX Stone non interprétée, données lues sans écriture de classeur. Code local comparé au contenu Git exact avant exécution. `node --test research/historical-physiology/{signatureProfileReview,signatureNolioRecordAdapter,signatureDurationReview,signatureCriticalTestReview,mechanicalReserveObservation,mechanicalReserveLongitudinalComparison,criticalPowerFitScreen}.test.mjs` (Bash, 242 cas). Aucun identifiant ou donnée brute dans les commits. 

## Prochain verrou
Réplication de l'affine PPO sur un centre indépendant et conditions exactement concordantes, avec tests à dates réelles et mêmes méthodes, avant adoption; pas d'action d'altitude. Goal Fit vélo: acquérir dossiers sprint maximal ET ancre aérobie indépendante ET performance future, population sportive et contexte explicitement assortis; tester valeur additionnelle sur une vraie référence de performance chronométrée. Pour VLamax, poursuivre recherche lactate/sprint et historique strict antérieur séparément; pas de dérivation de pacing ou puissance. Revue indépendante de coaching, validation de la réduction de testing, tous les ancrages et isolation effective restent indispensables. Aucune modification du stable, plans/zones, Compass production, IA/DET, Nolio, classement, aucun contact, transfert, fusion ou déploiement. 
