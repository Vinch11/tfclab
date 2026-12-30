# Redkva et al. 2018 — nouvelle preuve individuelle de non-interchangeabilité et comparateurs pour G-Index

21/12/2026 — R&D isolée. [Gel v1](historical-physiology-miyagi-g-index-protocol.md) commit 02f8184d avant téléchargement du XLSX, runner [miyagi_g_index_reference.py](../research/historical-physiology/miyagi_g_index_reference.py) 0d48e934 avant évaluation. Correction bibliographique : le gel est nommé Miyagi (co-auteur), premier auteur Redkva. DOI **10.1371/journal.pone.0203796** (Redkva, Miyagi, Milioni, Zagatto, PLOS ONE 2018), https://pmc.ncbi.nlm.nih.gov/articles/PMC6136782/ ; source S1 officielle CC BY (manifest NLM), aucun jeu déjà évalué réutilisé.

## Résultat expérimental

14 hommes récréatifs (non entraînés spécifiquement), Brésil, deux GXT distinctes (course sur tapis motorisé / cycle), chaque GXT précède, par ≥48 h, un effort à 115% iVO2max jusqu'à épuisement dans la discipline correspondante. Ordre des disciplines randomisé, ordre individuel non documenté. **Cible E[La] massique estimée** (3×delta lactate capillaire, échantillonné à 3, 5, 7 min), mL O2 équivalent/kg, non débit glycolytique, non mesure musculaire et non VLamax. Ce n'est pas une performance de sprint maximal court. Aucun APR/ASR validé, aucune interpolation de sprint, aucune admission de G-Index.

- 14 lignes individuelles par feuille (28 records), 14 pseudonymes uniques dans chaque ; 1 mineur écarté de chaque discipline ; 1 autre ligne CAP manque le pic de lactate GXT. 13 vélo et 12 CAP éligibles, intersection à âge concordant **12 individus**. 25/25 enregistrements adultes complets retenus avant intersection concordent à 0,15 mL/kg sur E[La] versus 3×delta. Les 3 lignes de fin (vide, moyenne, dispersion) non traitées comme athlètes. Pas d'imputation.
- Folds leave-one-athlete-out strictement par discipline sur ces 12 paires, 12 observations réservées par sport, pas 24 personnes. Intervalle interne nominal 90% par résidus LOAO **dans le train** puis évaluation sur la personne réservée, pas de réutilisation de la cible réservée, mais petit échantillon et pas garantie de couverture externe.

| Sport | Modèle | MAE | RMSE | Biais | Dans ±3 | Couverture | Largeur médiane |
|---|---|---:|---:|---:|---:|---:|---:|
| Vélo | B0 moyenne train | 4,465 | 5,563 | 0,000 | 4/12 | 11/12 | 26,625 |
| Vélo | B1 VO2max + iVO2max | 4,589 | 5,867 | −0,380 | 5/12 | 10/12 | 25,316 |
| Vélo | B2 pic lactate GXT seul (sensibilité) | 2,786 | 3,350 | −0,005 | 6/12 | 10/12 | 12,902 |
| Vélo | M2 B1 + pic lactate GXT | 2,902 | 3,267 | −0,223 | 5/12 | 10/12 | 11,600 |
| CAP | B0 moyenne train | 5,223 | 6,548 | 0,000 | 4/12 | 11/12 | 25,713 |
| CAP | B1 VO2max + iVO2max | 5,621 | 7,021 | −0,161 | 6/12 | 10/12 | 24,475 |
| CAP | B2 pic lactate GXT seul (sensibilité) | 4,585 | 5,982 | +0,061 | 6/12 | 11/12 | 21,060 |
| CAP | M2 B1 + pic lactate GXT | 5,328 | 6,574 | −0,177 | 4/12 | 10/12 | 22,190 |

Unités des erreurs/largeurs : mL O2 équivalent/kg. B1/M2 ridge alpha=1, standardisation train seulement. Critères d'exploration préfixés, pas de normes physiologiques établies.

- **Vélo** : M2 améliore la MAE de 34,99% vs B0 (meilleur B0/B1), 9/12 personnes améliorées, 5/12 dans ±3 (IC95% Wilson 19,3–68,0%), couverture 10/12 (IC 55,2–95,3%) mais largeur 11,60 >6. 4/6 critères, échec. B2 lactate seul obtient même une MAE inférieure à M2 et 6/12 dans ±3 ; pas d'optimisation à partir de cette observation.
- **CAP** : M2 dégrade la MAE de 2,02% vs B0, 7/12 améliorés, 4/12 dans ±3 (IC 13,8–60,9%), couverture 10/12 (IC 55,2–95,3%), largeur 22,19 >6. 1/6 critères, échec. B2 est meilleur que M2 sur MAE mais non assez précis.
- **Interchangeabilité vélo/CAP du proxy même individu** : MAE 2,720, biais vélo−CAP +0,485, limites d'accord −6,329 à +7,299, seulement **7/12 (58,3%, IC95% 32,0–80,7%)** dans ±3, critère 80% non atteint malgré faible biais moyen. Pas d'équivalence individuelle. Ce résultat porte sur l'estimation E[La] d'un protocole donné, pas sur un G-Index, pas sur la causalité du type de sport ni l'impossibilité universelle de transfert. L'ordre des sports est randomisé sans séquence individuelle, donc comparaison descriptive, non longitudinale entre sports.

### Conséquence coach et prochain test décisif

Le pic lactate d'une rampe antérieure mérite d'être un **comparateur de laboratoire spécifique**, pas une preuve glycolytique suffisante : il réduit l'erreur moyenne vélo dans ce petit jeu mais échoue aux limites individuelles, et aucun avantage robuste en CAP. Exigence maintenue : observation mécanique courte vérifiée et ancre aérobie indépendante de même sport, référence énergétique distincte, comparaison au standard, ajout de signal et erreur individuelle + couverture externe, revue aveugle datée. Ne jamais copier d'une discipline une mesure/proxy vers une autre. Le futur G-Index doit battre les comparateurs existants (ASR/APR, courbe durée-performance, mécanique courte) et, en laboratoire si disponible, le pic de lactate de rampe ; pas simplement la moyenne. Ce jeu ne permet pas cette comparaison à ASR/APR, n'informe pas l'historique libre, ne prouve pas une dispense de testing ciblé ni la pertinence coaching. Aucune modification Compass, Brief, Signature ou stable nécessaire : le verrou existant est justifié, pas une nouvelle norme ni un nouveau score. Aucun axe non G-Index relancé. 

## Reproduction et confidentialité

Manifest https://pmc-oa-opendata.s3.amazonaws.com/PMC6136782.1/PMC6136782.1.json (CC BY). URL publique S1 https://pmc-oa-opendata.s3.amazonaws.com/PMC6136782.1/pone.0203796.s001.xlsx, MD5 8ab006d638d8c079e8316b291a5179f9 vérifié, SHA256 f97bbafdca31f77ca977bbbddf6bc11c9f03a5c61b4e34cbe2979d5981034b25. 
```sh
# dans environnement de recherche uniquement, ne pas ajouter le fichier brut à Git
mkdir -p .research-private/miyagi
curl -fLsS https://pmc-oa-opendata.s3.amazonaws.com/PMC6136782.1/pone.0203796.s001.xlsx -o .research-private/miyagi/s1.xlsx
python research/historical-physiology/miyagi_g_index_reference.py .research-private/miyagi/s1.xlsx
```
Python 3.12.16, NumPy 2.3.5, openpyxl 3.1.5. Deux exécutions sur données réelles : sorties agrégées JSON **identiques** SHA256 0f42c6e4e435e8a1aa5d3102280d0858419ff2973700c5d2f31bd0fd6c4f52e1 ; compilation Python OK ; fichier erroné rejeté (exit 1). Aucun export de clé, donnée individuelle, score, prédiction ou référence brute. Les tests de reproductibilité du calcul ne constituent pas une validation externe. Aucun autre test logiciel simulé ajouté. 

## Autres sources de la même passe, arrêt d'admissibilité

[Gel Hansen/Gehlert](historical-physiology-hansen-gehlert-g-index-protocol.md) 2df90cf4 avant fichiers.
- **Hansen/Hyttel/Kristiansen** 2023, DOI données 10.6084/m9.figshare.22102322.v1, article 10.3389/fspor.2022.1027787 : Danemark, sprint isocinétique 7 s après effort précédent et Wmax rampe/W2.5 pré/post 12 semaines, protocole longitudinal distinct. DataCite officiel confirme CC BY 4.0 et dépôt de 267558 octets. Trois routes officielles (API Figshare v2 /articles/22102322, téléchargement archive /ndownloader/articles/22102322/versions/1, URL canonique DOI) HTTP 403. **0 fichier individuel acquis, 0 paire évaluée**, le jeu peut exister mais est inaccessible ici. Ne pas traiter les agrégats de l'article comme données. Si réellement accessible par voie autorisée ultérieure, reprendre gel v1 inchangé. Pas de contact.
- **Gehlert et al.** 2025, DOI 10.3389/fspor.2025.1546117, supplément .s001, 11 sujets, Allemagne, 20 s répétés, rampe et 3/6/12 min, prélèvements lactate/pH. Manifest PMC11936892.1 CC BY, DOCX officiel https://pmc-oa-opendata.s3.amazonaws.com/PMC11936892.1/Supplementaryfile1.docx acquis, MD5 83809bb84914e01f4ad38b95c2d94a2b conforme, SHA256 56b553ce74f6779fbea5ace731e7edfccb62402783134da405affa8d282abea1. Inspection XML : 1 tableau explicitement moyenne±SD, 3 images (figures corrélation), 0 objet embarqué, **0 paire individuelle accessible**, aucun fit, pas de digitisation. La capacité tampon calculée n'est pas une référence glycolytique directe. Ne pas répéter sans nouvelle version primaire.

Aucun changement des critères candidature, aucune fusion, activation, déploiement, transfert, contact, écriture Nolio, classement, IA/DET, zones ou plans. G-Index et VLamax restent distincts et non admis. 
