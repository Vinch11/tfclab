# G-Index – Brochhagen & Hoppe 2025 : ancre aérobie réelle et réponse lactatée RS (22/12/2026)

**Résultat négatif sur une nouvelle cohorte individuelle réservée par sujet, pas validation G-Index.** Une pièce importante est désormais accessible: données appariées avec gaz mesurés avant les sprints et lactate capillaire sur le circuit. Elle ne contient pas de sprint maximal rectiligne frais ni historique libre. Cette étude ne permet donc pas de remplacer physiologiquement VLamax, ni d'évaluer une décision de coaching.

## Source, provenance, gels et admissibilité

- Brochhagen J, Hoppe MW (2025), *Validation of the metabolic power model during three intermittent running-based exercises with emphasis on aerobic and anaerobic energy supply*, DOI [10.3389/fspor.2025.1583313](https://doi.org/10.3389/fspor.2025.1583313), [PMC12043615](https://pmc.ncbi.nlm.nih.gov/articles/PMC12043615/). Allemagne, hommes sportifs intermittents, 18–30 ans (critère publié), n=12, essai transversal sur piste, test navette J1 jusqu'à épuisement avec gaz mesurés, trois conditions randomisées espacées d'une semaine.
- Fichier officiel ouvert [manifeste](https://pmc-oa-opendata.s3.amazonaws.com/PMC12043615.1/PMC12043615.1.json) et [Datasheet1.xlsx](https://pmc-oa-opendata.s3.amazonaws.com/PMC12043615.1/Datasheet1.xlsx), CC BY, non rétracté selon manifeste; 29 070 octets; MD5 99c2a16be402aa858e5caae643f1105a, SHA256 ce5bfb38f92af8f49d9f19dedda1d5f71136f39f9c3d8943a1a364813d4199e4. Respect de l'attribution, fichier local privé uniquement; pas de lignes individuelles publiées.
- [Phase I](../research/historical-physiology/brochhagen_glycolytic_protocol.md) commit 3faa6c318ede8a48845617b7cdb6484123852656 avant téléchargement; [phase II](../research/historical-physiology/brochhagen_glycolytic_phase2.md) 1f84f493d60e3c32ba7d0fe96fde3ff9dffbd128 après audit d'en-têtes et clés, avant scores; [runner](../research/historical-physiology/brochhagen_glycolytic.py) 20ecc470f7e13731baad4ec501d036b193ddc2b0 avant évaluation.
- Cinq feuilles, chacune 12 clés d'étude numériques uniques avec ensembles identiques; 12/12 adultes complets pour cible et toutes entrées, aucune exclusion. RS = 3 séries de 4 navettes sprint 20+20 m avec demi-tour; pic GPS de ce circuit (pas MSS), ACC/DEC du même circuit, VO₂peak de la navette J1 (pas VMA), lactate pré et pic des prélèvements 1,3,5,7 min après. ΔLa = pic − pré. Le dosage est distinct des données GPS mais contemporain; il ne mesure ni flux glycolytique, ni VLamax, ni capacité glycolytique intrinsèque. La méthode PCr-La-O₂ estime des contributions énergétiques, et WANA MPM anaérobie totale mélange les deux voies : pas de deuxième référence glycolytique indépendante. Le fichier ne contient que WANA 3-CM total, pas de mesure isolée de flux. 
- Hypothèse préfixée: le candidat M1 combine vitesse de pointe, VO₂peak J1, accélération de pointe et magnitude de décélération de pointe. Baselines B0 moyenne train, B1 vitesse, B2 vitesse + VO₂peak, B3 WANA MPM hors pauses / masse, B4 VO₂peak seule. Ridge lambda 1, variables standardisées sur train seulement; même 12 sujets, prédictions LOAO, intervalles résiduels absolus 90% par LOAO interne, non calibrés externement. Comparaison à meilleure baseline par erreur LOAO (sélection conservatrice au profit des baselines).

## Résultats individuels agrégés (mmol/L)

| Modèle | MAE | RMSE | Biais | ±1 | Couverture | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|
| B0 moyenne | 1,947 | 2,799 | 0,000 | 7/12 | 11/12 | 11,200 |
| B1 Vpeak | 2,264 | 2,865 | −0,151 | 3/12 | 11/12 | 11,034 |
| B2 Vpeak+VO₂peak | 2,459 | 3,050 | −0,166 | 3/12 | 12/12 | 11,223 |
| B3 WANA MPM/kg | 2,083 | 2,992 | −0,078 | 7/12 | 11/12 | 11,672 |
| B4 VO₂peak | 1,954 | 2,846 | +0,053 | 7/12 | 11/12 | 11,160 |
| M1 enrichi | **3,098** | **3,786** | −0,328 | **2/12** | 10/12 | **14,112** |

M1 **+59,17% d'erreur** contre B0, +25,99% contre B2, 3/12 améliorés strictement contre B0. Couverture M1 83,33% (IC binomial exact descriptif 51,59–97,91%; dépendance entre plis LOAO), mais intervalle très large (plus de 3 fois le maximum préfixé). **2/7 critères exploratoires satisfaits** : biais ≤0,5 et couverture ≥80% ; échecs MAE≤1, gain≥15%, ≥2/3 améliorés, ≥80% dans ±1, largeur≤4. Ces seuils sont des filtres d'exploration, pas normes physiologiques. L'ajout d'accélération/décélération n'apporte pas de valeur sur ce jeu, et même WANA MPM/kg ne bat pas la moyenne. Ne pas généraliser à la course rectiligne, aux cyclistes, femmes, protocole sprint frais ou méthodes autres que celles fixées. Pas d'estimation historique, de centre indépendant, de retest à protocole identique, d'appréciation coach; aucune décision autorisée. 
   
## Reproduction et intégrité

Python 3.12.16, numpy 2.3.5, scipy 1.17.0, openpyxl 3.1.5. Après vérification licence/manifest/hachage, exécuter hors production:
```sh
python -m py_compile research/historical-physiology/brochhagen_glycolytic.py
python research/historical-physiology/brochhagen_glycolytic.py /chemin/prive/Datasheet1.xlsx > /tmp/aggregate.json
sha256sum /tmp/aggregate.json
```
Deux exécutions identiques octet pour octet, SHA256 du JSON agrégé 7b48c84b7e90b9571e0bd808331e9f638802507542195f40489af34a97afe1bf; compilation réussie et fichier de mauvaise empreinte rejeté avant lecture. Aucune donnée individuelle dans Git. Tests de reproductibilité logicielle ≠ reproductibilité physiologique.

## Conséquence coach et prochain blocage

Ne pas transformer les pics GPS et la VO₂peak en score glycolytique sur le Compass ou le Brief local. Conserver les métriques standard (et VLamax réellement documentée selon protocole) sans substitution ni double comptage. Pas de test sanguin systématique ; seule la fonction G-Index non calibrée reste en abstention. La voie suivante doit viser une cohorte endurance CAP/vélo réellement appariée, effort court maximal documenté et ancre aérobie de même sport antérieurs à référence glycolytique distincte, puis évaluation de décisions aveugle indépendante. Aucun nouveau fit sur cette cohorte après résultats.

Crible complémentaire non réacquis: Thom/Babraj (10.1080/17461391.2019.1635650, dépôt Abertay) étude 2 adolescents, pas d'accès à un fichier licencié vérifié; Brochhagen n'est pas le fichier instrumental Hoppe 2018. Études bioénergétiques 10.1007/s00421-025-05831-0 (modèle hypothétique, pas référence individuelle mesurée), 10.1111/sms.14545 et 10.1111/sms.14731 et 10.1038/s41598-024-78916-z (données sur demande seulement), non acquises; source comparative désaturation PMC11205145 (manifest CC BY sans annexe individuelle). Watanabe, Falk Neto, water-based recovery déjà au registre, pas de nouvelle analyse. Pas de contact ni de demande envoyée. Aucun changement de présentation HTML/React (résultat ne change pas le parcours), de stable, IA/DET, zones, plans, Nolio, classement, fusion, activation ou déploiement.
