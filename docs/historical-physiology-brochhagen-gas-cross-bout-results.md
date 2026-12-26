# G-Index — ajout d'un signal gazeux mesuré sur un effort distinct (25/12/2026)

**Résultat négatif nouveau et circonscrit.** Sur les mêmes 12 sportifs intermittents adultes de Brochhagen & Hoppe, une moyenne de VO₂ issue des gaz réellement mesurés pendant un effort distinct de la référence ne réduit pas l'erreur individuelle : MAE 2,396 mmol/L vs 1,947 pour la moyenne d'apprentissage et 2,134 pour vitesse RA + VO₂peak J1. **5/7 critères exploratoires échouent.** Ce n'est pas une nouvelle cohorte, ni une validation historique, ni une conclusion d'impossibilité du G-Index.

## Nouvelle pièce primaire licite et arrêt du premier parcours

- Brochhagen, Schnack, Baumgart, Hoppe (2025), [Sensors 25:7568](https://doi.org/10.3390/s25247568), [article](https://pmc.ncbi.nlm.nih.gov/articles/PMC12736551/), licence CC BY selon [manifeste officiel PMC OA](https://pmc-oa-opendata.s3.amazonaws.com/PMC12736551.1/PMC12736551.1.json), version .1 non rétractée, SHA256 `1eeb8eaba68acbfde6f056f8a895db5ec692ce1126ff539891ea213a43c36a2a`. L'article précise qu'il s'agit d'une analyse secondaire du même jeu, non de nouvelles personnes.
- [Gel préalable v1](../research/historical-physiology/brochhagen_gas_cross_bout_protocol.md) commit `e18ea9801f01d504b3fc77ad94025e8bd1096e1c` **avant téléchargement** de [l'annexe primaire officielle](https://pmc-oa-opendata.s3.amazonaws.com/PMC12736551.1/sensors-25-07568-s001.zip), HTTP 200, 23 088 octets, MD5 `8e6b0c09b243f1ebebb4f50b0a529791` conforme, SHA256 `fb07a67ef14cbc7a8a8774b2f6864a5e7e0b05dc8ca1b6d70d41d9c56a74f190`. Fichier auteur `Supplementary_Data.xlsx`, 25 674 octets, SHA256 `10ca4da03a1d1045defd781d09e27713df0e68c51dd46624bc7d493f79b7622a`. Quatre feuilles 16×19 chacune (12 clés entières, 1 ligne vide, Mean et SD); estimations 3CM, MPM et variantes simulées. **Aucune série de gaz bruts, VO₂mean mesurée, durée individuelle ou VO₂ de repos**. Pas de reconstruction de la moyenne manquante.
- [Phase 2, hypothèse distincte de dose oxydative issue des gaz, réservée avant valeurs](../research/historical-physiology/brochhagen_gas_cross_bout_phase2.md) `9406d599bfb5022ac9ac28a28167d584926008d1`, [runner verrouillé](../research/historical-physiology/brochhagen_gas_cross_bout.py) `041bfe58decb2fd73c66cb6ac6a44ecf15affeb9`. Par convention explicitement concordante aux **statistiques publiées** (20,9 kJ/L fixe, breaks inclus), et avant comparaison individuelle, gel du contrôle des trois colonnes Wana/Waer/Wtot avec tolérance absolue 0,051 kJ. Fichier original [Datasheet1.xlsx](https://pmc-oa-opendata.s3.amazonaws.com/PMC12043615.1/Datasheet1.xlsx) réacquis HTTP 200 uniquement pour cette nouvelle question, 29 070 octets, MD5 `99c2a16be402aa858e5caae643f1105a`, SHA256 `ce5bfb38f92af8f49d9f19dedda1d5f71136f39f9c3d8943a1a364813d4199e4`, exact égal à la source des études précédentes.
- **Résultat de provenance : 12/12 clés littérales, 0/12 concordances à la tolérance gelée pour chacune des trois variables, 0/12 triple concordance.** Cause non déterminée; ne pas en conclure que les participants diffèrent ou que les données sont fautives. Les numéros communs ne suffisent pas à les relier. Pas de changement d'unité, convention, ordre ni tolérance après constat. Arrêt avant lecture des cibles RS par le runner, aucune dose calculée ni fit sur cette combinaison. Deux sorties identiques (SHA256 `61632abdc15269ed6c47b3442edc492b7a43b5c28a2319396a98efb40971cab4`), mauvaise empreinte rejetée.

## Essai distinct réalisable sur la source originale uniquement

L'audit réel des en-têtes de Datasheet1 révèle une colonne **VO2mean 3-CM (ml/min/kg)** sur la feuille Repeated accelerations, non exploitée dans les deux [essais antérieurs](historical-physiology-brochhagen-cross-bout-results.md). [Brochhagen & Hoppe (2025)](https://doi.org/10.3389/fspor.2025.1583313), [PMC12043615](https://pmc.ncbi.nlm.nih.gov/articles/PMC12043615/), CC BY. Le protocole original précise VO₂ nette, mesurée souffle par souffle et lissée sur dix respirations, indépendamment du modèle GPS. La moyenne publiée est une grandeur **dérivée de gaz mesurés**, non une mesure de glycolyse; convention de fenêtre propre aux auteurs, sans trace brute pour vérifier inclusion des pauses. Aucun calcul à partir du total énergétique ou imputation. C'est l'hypothèse originale d'apport indépendant des gaz, exécutée via une autre pièce déjà licite, et non le modèle de dose bloqué. [Protocole/runner gelés avant toute évaluation de cette variable](../research/historical-physiology/brochhagen_gas_mean_original.py) commit `5d423f17a1401e3ecc744709029b7400a02b86f5`. Aucun critère numérique modifié après résultats de modèle. L'audit manuel d'en-têtes a affiché localement une ligne pseudonymisée CR par erreur (non utilisée comme prédicteur/cible, ni publiée dans Git); le runner est agrégé uniquement.

12 hommes 18–30 ans (critère d'inclusion), sports collectifs/intermittents, site Allemagne. **12/12 paires complètes** par clé explicite, 0 exclusion, J1 VO₂peak gaz, RA 6×5+5 m demi-tour, RS 3×4×20+20 m demi-tour autre visite. Cible capillaire RS pic échantillonné post-effort (1/3/5/7 min) − pré, sans dénominateur mécanique. Jamais de gaz ou mécanique de RS en entrée. Pas de MSS linéaire ni de VMA réelle, donc pas de vrai ASR. Ordre RA/RS randomisé non attesté individuellement : 0 paire strictement antérieure attestée, **transfert entre contextes seulement**. Pas de sprint frais isolé, de mesure de flux ou de VLamax.

### LOAO par athlète, mêmes cas et modèles fixés

Ridge alpha=1, standardisation apprentissage seulement, même fonction gelée `brochhagen_glycolytic.py` que précédemment, bandes 90 % résiduelles par LOAO niché (couverture descriptive, pas de garantie externe). B0 moyenne train; B1 Vpeak RA; B2 VO₂peak J1; B3 Vpeak RA + VO₂peak J1; old_M1 = B3 + accélération + magnitude de décélération RA, comparateur antérieur non réajusté; Mgas (M1 dans le JSON) = B3 + VO₂mean 3CM RA. Toute erreur en mmol/L; gain vs meilleure baseline sur les mêmes plis (comparaison conservatrice a posteriori des comparateurs fixés).

| Modèle | MAE | RMSE | Biais | Dans ±1 | Couverture | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 1,947 | 2,799 | 0,000 | 7/12 | 11/12 | 11,200 |
| B1 | 1,986 | 2,837 | +0,088 | 6/12 | 12/12 | 11,273 |
| B2 | 1,954 | 2,846 | +0,053 | 7/12 | 11/12 | 11,160 |
| B3 | 2,134 | 2,935 | +0,183 | 6/12 | 12/12 | 11,262 |
| old_M1 | 2,459 | 3,257 | +0,247 | 5/12 | 12/12 | 11,982 |
| **Mgas** | **2,396** | **3,199** | **+0,135** | **5/12** | **10/12** | **12,312** |

Mgas : **+23,07 % d'erreur contre B0**, +12,26 % contre B3, 3/12 améliorations individuelles strictes face à B0. Couverture 83,33 % (IC95 % exact descriptif 51,59–97,91 %, plis dépendants), mais intervalle beaucoup trop large. Le nouvel ajout fait légèrement mieux que l'ancien M1, lui-même négatif, ce qui ne suffit aucunement.

| Critère exploratoire inchangé | Constat | Tri |
|---|---:|---|
| MAE ≤1 mmol/L | 2,396 | échec |
| gain ≥15 % vs meilleure baseline | −23,07 % | échec |
| ≥2/3 erreurs individuelles améliorées | 3/12 | échec |
| biais absolu ≤0,5 | 0,135 | satisfait |
| ≥80 % dans ±1 | 5/12 | échec |
| couverture ≥80 % | 10/12 | satisfait |
| largeur médiane ≤4 | 12,312 | échec |

**Conclusion : 2/7 seulement.** Pas de réglage, autre feature, sous-groupe ou cible sélectionnée après ce résultat. Petit échantillon déjà vu, pas une réplication externe, fenêtre gazeuse non réauditable, ordre et reproductibilité physiologique non établis; pas d'avis coach indépendant. Le signal gazeux véritablement distinct de la mécanique n'apporte pas de valeur diagnostique suffisante pour cette réponse et ce protocole. Ne pas généraliser à un autre sport ou à toutes les mesures NIRS/gaz, ni imposer un capteur au client.

## Reproductibilité et limites d'usage

```sh
# Copier uniquement les deux fichiers licenciés dans un répertoire privé hors Git.
python -m py_compile research/historical-physiology/brochhagen_gas_cross_bout.py research/historical-physiology/brochhagen_gas_mean_original.py
python research/historical-physiology/brochhagen_gas_cross_bout.py /prive/Datasheet1.xlsx /prive/Supplementary_Data.xlsx
python research/historical-physiology/brochhagen_gas_mean_original.py /prive/Datasheet1.xlsx
```

Deux sorties du second modèle identiques, SHA256 JSON `c70a3df372d695160a999b473406bacdb1d504f5d15f8a44071309dcdb4e7825`; mauvais fichier rejeté avant lecture et compilation des runners OK. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Cela ne démontre pas la reproductibilité physiologique. Données brutes hors Git, agrégats seulement; aucune analyse stable/production.

G-Index non admis, exclusivement lacune diagnostique VLamax; VLamax compatible conservée distincte, TFCL 2.1 et autres indicateurs, Compass/Brief, hiérarchie, IA/DET et plans **inchangés**. Prochaine pièce conditionnelle : nouveau jeu adulte d'endurance, même sport, effort court et ancre aérobie antérieurs + référence indépendante distincte et répétée, ou signal non invasif indépendant sur tel jeu complet; validation au centre/temps puis avis coach indépendant. Ne pas réexécuter Brochhagen ni explorer d'autres colonnes sur ces mêmes personnes sans nouvelle pièce de référence. Aucun accès Nolio/Garmin, écriture, contact, transfert, fusion, activation ou déploiement.
