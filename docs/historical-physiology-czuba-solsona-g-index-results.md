# G-Index — crible de deux nouvelles sources multimodales, 22/12/2026
**Résultat d'admissibilité, pas une validation.** Reprise 19400a2e, gel [Czuba](../research/historical-physiology/czuba2017_multimodal_schema_protocol.md) e1d7285c avant acquisition, [runner](../research/historical-physiology/czuba2017_multimodal_schema.py) a5675f5e avant audit numérique des clés. G-Index exclusivement candidat à la fonction diagnostique glycolytique de VLamax, pas d'indice mécanique renommé.

## 1. Czuba et al. 2017, Pologne
[Article DOI 10.1371/journal.pone.0180380](https://doi.org/10.1371/journal.pone.0180380), [PMC5538675](https://pmc.ncbi.nlm.nih.gov/articles/PMC5538675/). 16 nageurs hommes entrants, 15 terminants, intervention 31 jours. À chaque vague, 100/200 m nage J1, vélo jambes GXT + gaz J2, double Wingate bras 30 s J3 et lactate sanguin au repos/3 min après le 2e (6/9/12 min récupération). Age publié seulement par groupe; aucune preuve d'âge individuel dans les annexes prespécifiées. Les champs sont appariés par **Group + Subject** (pas par ordre de ligne). Pas de jointure externe ni de valeurs stockées dans Git.

Fichiers officiels via [manifeste PMC OA Cloud](https://pmc-oa-opendata.s3.amazonaws.com/PMC5538675.1/PMC5538675.1.json) : DOI exact, CC BY, non rétracté, MD5 du manifeste vérifié avant lecture, SHA-256 ci-dessous.

| Fichier | SHA-256 | Sections et clés |
|---|---|---|
| pone.0180380.s002.pdf | f0e8d7b6267ed844f0fce6ed32a7091ed94242f43712fee973426a21cdbe2528 | 15 lignes; temps 100/200 m PRE/POST |
| pone.0180380.s005.pdf | f51d478566e31500ef3f6807eebd15c172dc4005e22036b654321dadb48b071c | 15 + 15 lignes, GXT jambes PRE/POST |
| pone.0180380.s006.pdf | 7d5e81cffb36dfd079cac5de1f21e9a2295dc45b43868ae5ee32324040779c51 | 15 + 15 lignes, puissance bras et réponse lactate PRE/POST |

**15/15 clés communes aux cinq sections**, 8+7 par groupe; 0 doublon de clé et champs numériques structurellement complets. **0/15 ancre aérobie de même modalité que le sprint bras/nage**, 0/15 âge individuel attesté dans ces annexes; **0 paire admissible pour G-Index/ASR/APR glycolytique**, malgré des mesures longitudinales réellement appariées. Nage 100/200 m = performances et non mesure indépendante d'intensité maximale aérobie; VO₂max vélo jambes n'est pas VO₂max bras ni nage; lactate 3 minutes après deux efforts n'est pas pic après un sprint isolé, ni VLamax; la variation sanguine dépend aussi de la clairance et du protocole. Ne pas entraîner un modèle en joignant ces modalités, pas de fit, MAE, couverture, reproductibilité de mesures ni avis coach estimés. Pas de conclusion sur les autres disciplines.

Reproduction : télécharger seulement les trois PDF identifiés selon manifeste et licence, garder hors Git; Python 3 + Poppler pdftotext -layout; puis
```sh
python research/historical-physiology/czuba2017_multimodal_schema.py /chemin/prive
```
Deux exécutions identiques, SHA-256 JSON agrégé df086cbbb0332d633d9038c0d31ba5497b098241b7257caeda2a7cf0a2a1d66e ; compilation Python et fichier d'empreinte modifiée rejeté. Le runner vérifie structure, clés et empreintes, non exactitude clinique; aucun résultat individuel ne sort.

## 2. Solsona et al. 2024, Suisse/France
[DOI 10.3389/fphys.2024.1339284](https://doi.org/10.3389/fphys.2024.1339284), [PMC10864669](https://pmc.ncbi.nlm.nih.gov/articles/PMC10864669/), gel alternatif dans [le protocole antérieur](../research/historical-physiology/taper_proteome_longitudinal_protocol.md) 1415d8b9. 15 hommes actifs adultes 18–30, RSE trois sets 5×10 s, visites normoxie/hypoxie/BFR aléatoires. Annexe auteur Table1.docx via [manifest PMC OA Cloud](https://pmc-oa-opendata.s3.amazonaws.com/PMC10864669.1/PMC10864669.1.json), CC BY, non rétractée, MD5 vérifié, 16 956 octets, SHA-256 2348444b91be62aed9d8a7ef6c2522bfae958f65f00b297ed8e2dcef0b9e9c2c. Un tableau **14×5** (en-têtes Set, 1, 2, 3, Set main effect), pas de tableau par personne, pas de clé, ancre GXT ni référence glycolytique individuelle. 0 paire, arrêt, aucun fit. Données brutes sur demande seulement, aucun contact. Reproduction : python-docx, compter tables, lignes, colonnes et inspecter en-têtes; ne pas transformer les cellules agrégées en athlètes.

## Autres pistes — non acquises
- 10.1002/ejsc.70253 2026 : 24 cyclistes entraînés, GXT et sprints répétés, données sur demande.
- 10.1371/journal.pone.0210275 : figures de changements individuels, pas d'annexe tabulaire appariée; pas de reconstruction.
- 10.1096/fba.2025-00330 : déjà exclu au registre, accès sur demande/privé; pas de nouvelle acquisition.
- 10.3389/fphys.2026.1922489 et 10.3389/fphys.2021.796886 : données sur demande, cohortes nage; seconde avec mineurs.
- 10.1371/journal.pone.0171462 : jeunes footballeurs, pas d'annexe individuelle; 10.1371/journal.pone.0212199 : mécanique Wingate prédite à partir du CPET, pas de référence glycolytique indépendante.
- 10.3389/fphys.2019.01578 : données sur demande; aucune acquisition.
- Rectification : 10.14814/phy2.70302 déjà traité [taper 2025](historical-physiology-taper2025-g-index-screen.md); 7 fichiers redondamment reacquis par erreur avant déduplication sur registre intégral; ni nouvelle cohorte ni validation, ne pas les réanalyser. Pas de phase II. Voir rectification dans le gel 1415d8b9.

## Conclusion et reprise
Quatre nouveaux fichiers acquis, 15 personnes effectivement appariées mais zéro admissible; ne pas ajouter les 15 participants Solsona comme lignes individuelles. Le test d'identifiabilité reste ouvert; prochain effort : **source endurance vélo/CAP/nage même modalité** avec clé et âge, effort court et ancre maximale aérobie antérieurs, référence lactate/PCr-La-O₂ distincte, puis modèle figé contre indicateurs simples, erreur individuelle, incertitude et avis coach indépendant. Avant tout téléchargement, vérifier chaque DOI sur le registre intégral (notamment les cibles au milieu des sections). Pas de répétition des cohortes ci-dessus sans nouvelle pièce primaire. La VLamax documentée compatible est conservée, VLamax historique distincte ouverte, G-Index non admis et abstention de ce seul axe; tous les autres facteurs TFCL 2.1, DQI, critères candidature et présentation inchangés. Aucun accès Nolio/Garmin, écriture, plan, classement, IA/DET, stable, transfert, contact, fusion, activation ou déploiement. 
