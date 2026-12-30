# G-Index — trois nouvelles annexes primaires, admission v1 (22/12/2026)

Reprise après faab5238 (Medabala). [Gel I](../research/historical-physiology/mangini_schranner_takei_schema_protocol.md) commit 7c374107dd0797d7235a58005a5a37fbda4e8540 **avant téléchargement/lecture des valeurs**; [runner](../research/historical-physiology/mangini_schranner_takei_schema.py) 7b15313617c3790844472170627678793bad69e1. Trois acquisitions effectives auprès du miroir officiel PMC OA Cloud, manifestes version .1, licence CC BY, non rétractés, MD5 conforme. Données individuelles uniquement en répertoire privé hors Git.

| Source/protocole/population | Fichier réellement acquis | Résultat de l'admissibilité |
|---|---|---|
| [Mangini et al. 2026](https://doi.org/10.3389/fphys.2026.1894887), France, sports collectifs Tier 3 (94 publiés, 35 F/59 H), VO₂peak tapis avant mRAST 6×30 m, lactate à 3 min | PMC13848036.1/SupplementaryFile1.docx, 97 350 octets | 2 tableaux de synthèse par sexe (18×6, 21×6), 1 tableau de modèles d'interaction (12×9), figure bootstrap. Aucun quadruplet individuel âge+sprint+ancre+lactate. Le test gelé Tbest/VO₂peak/Sdec n'est pas exécuté. |
| [Schranner et al. 2026](https://doi.org/10.1186/s40798-026-00989-z), Allemagne, 35 H en 4 groupes spécialisés, CPET vélo et métabolomique | PMC12972380.1/40798_2026_989_MOESM1_ESM.xlsx, 8 349 664 octets | **35 identifiants uniques adultes** avec VO₂max individuel; 34 ont charge maximale relative, 35 indice de force réactive, 34 force isométrique relative et 34 clairance lactate. 32/35 complets sur ces cinq champs; mais charge de rampe/force ne sont pas un sprint maximal et clairance post-effort n'est pas un estimand de glycolyse. Métabolomique S6/S8 résumée par groupes. Zéro paire G-Index; pas d'inférence depuis groupe de spécialité. |
| [Takei et al. 2025](https://doi.org/10.3389/fspor.2025.1524437), Japon, 16 coureurs entraînés publiés, répétitions 10×10 s vélo PRE/POST | PMC12037587.1/Datasheet1.pdf, 558 348 octets | Une page: graphique d'amélioration individuelle et tableau caractéristiques/records CAP 100/200/400 m. Ni ancre aérobie maximale vélo ni référence lactate distincte appariée dans l'annexe. Zéro paire, aucune transposition CAP→vélo. |

**Résultat d'acquisition, pas d'évaluation de modèle** : zéro paire admissible, ni MAE, ni gain, ni couverture, ni retest physiologique ou avis coach estimable. Les 35 profils adultes et les 94+16 participants publiés ne sont pas une cohorte d'apprentissage G-Index. Ne pas utiliser une performance mécanique ou une mesure de clairance comme référence, ne pas estimer une VLamax numérique depuis ces sources.

## Reproduction
Depuis chacun des manifestes https://pmc-oa-opendata.s3.amazonaws.com/PMC13848036.1/PMC13848036.1.json (idem PMC12972380.1 et PMC12037587.1), télécharger exclusivement le fichier annoncé, vérifier MD5 puis SHA256. URL du fichier = même préfixe et nom exact, avec query MD5 du manifeste. Répertoire privé mode 700, fichiers mode 600.

| Fichier | SHA256 |
|---|---|
| SupplementaryFile1.docx | 00c4f42a339e01e008bfbaeac7c34767322b4809d63cec49459af61c9cfa66d9 |
| 40798_2026_989_MOESM1_ESM.xlsx | d90a6bee223ad5472a590554f01c4e8dbd4b455bfd635c0b1cba6748576cf5bc |
| Datasheet1.pdf | ebea6efd082a117af308903dbffa6877c4b12f07857c854899a03c1d7838ab0f |

Python 3.12.16, openpyxl 3.1.5, python-docx 1.2.0, pdftotext 25.03.0. `python research/historical-physiology/mangini_schranner_takei_schema.py <repertoire-prive>`. Deux exécutions identiques octet pour octet, JSON agrégé SHA256 e3f9eb41dc2b4d66ba45c6745c9f1a8fc3ce1e431b8d941b5903b650523e8e24; py_compile OK; empreinte fausse rejetée avant sortie. Le crible est spécifique à ces fichiers, ne prétend pas déceler génériquement tout format de données. Le runner a été écrit après examen des en-têtes; **aucune évaluation candidate numérique** n'a été exécutée.

## Alternatives examinées pendant cette même passe
- Gervasi et al. 2023, [Heliyon e18168](https://doi.org/10.1016/j.heliyon.2023.e18168): entraînés, VO₂max vélo puis Wingates et lactate sérié, mais données sur demande. Matomäki et al. 2023 [10.3389/fphys.2023.1128111](https://doi.org/10.3389/fphys.2023.1128111): données brutes non disponibles selon accord partenaire; pas d'accès.
- Meixner 2024 [10.14814/phy2.16086](https://doi.org/10.14814/phy2.16086) (50 cyclistes, trois sprints 15 s) et Yang 2023 [10.3389/fphys.2023.1147321](https://doi.org/10.3389/fphys.2023.1147321) (PCr-La-O₂): manifestes OA Cloud CC BY uniquement JPG, pas de tables individuelles attestées; pas de reconstruction depuis figures.
- Ulupınar 2024 [10.1038/s41598-024-78916-z](https://doi.org/10.1038/s41598-024-78916-z), Archacki [10.3390/jcm13164812](https://doi.org/10.3390/jcm13164812), 2026 [10.1186/s44410-026-00038-6](https://doi.org/10.1186/s44410-026-00038-6): sur demande. Lindsay 2017 PMC5530127.1 licence CC BY-NC sans admissibilité commerciale attestée, non acquis. Aucun contact.
- Chang (jcthkyfsvd.1), Czuba 2017, Lucertini, Falk Neto, Sousa, Lan/PMC12489132, Chycki, Meixner 2026 déjà signalés dans registre: ne pas réacquérir/répéter.

## Décision pour le coach
Aucune modification de la projection partagée, ni nouveau rang/score, ni demande de test générique. G-Index seul axe potentiel de remplacement diagnostique de VLamax; non admis. La VLamax protocolée documentée demeure une donnée distincte; tous les autres facteurs TFCL 2.1 et verrous demeurent. Prochaine recherche : jeu individuel licite **sprint maximum vérifié et ancre aérobie de même sport réellement antérieurs**, appariés par ID à un test lactate/PCr-La-O₂ distinct, avec évaluation hors athlète/temps/centre et avis indépendant; chercher dépôt direct des données, pas de répétition des sources ci-dessus sans pièce nouvelle. Aucun accès Nolio/Garmin, écriture, transfert, contact ou modification stable, classements, zones, plans, IA/DET, fusion, activation ou déploiement.
