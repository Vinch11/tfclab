# Signature — nouveaux bilans individuels : FVT vélo et VO2 par discipline (21/12/2026)

**Deux acquisitions nouvelles, deux analyses réelles secondaires, aucun passage d'admission.** [Protocole avant score](historical-physiology-fvt-sport-specific-reference-protocol.md), commit `841d04711580b35816a5fe2b7202cf7c9d1c9e84` ; [runner A/B](../research/historical-physiology/fvt_sport_reference_screen.py) gelé `4bb5240e9412587cd1cbd0b5befd396f697cd36e`. Pas de seuil choisi après résultat.

## 1. Historique d'un bilan FVT vélo : quelle résolution après une semaine ?

Coelho-e-Silva et al. 2018 [article](https://doi.org/10.1371/journal.pone.0193234), [S1 XLSX](https://doi.org/10.1371/journal.pone.0193234.s001), CC BY, source PLOS 49 086 octets SHA256 `1e04640a4ec6240f47d59ec8cc0da0c5ca570fa1942d189676ceb85e65ba2b36`. Coimbra, hommes adultes multisports compétitifs non élites. Deux visites espacées d'une semaine, Monark 824E, trois efforts 10 s à charges distinctes, puissance optimale prédite par ajustement force-vitesse (OPP) et cadence optimale estimée. **21 paires réelles sur 22 hommes annoncés** : 21 codes distincts adultes, unités dans bornes, 0 abstention sur fichier. Le conflit d'effectif n'est pas résolu; aucun participant imputé ou exclu selon le résultat. Pas de courbes brutes ni de MPP mesurée directement ; OPP ≠ MPP, pic 1 s, APR, VLamax ou capacité métabolique.

| Contraste M1 reporté → M2 (W) | Résultat |
|---|---:|
| MAE | 32,148 W |
| MAE relative (cible M2) | 3,308 % |
| RMSE | 46,175 W |
| Biais | −7,957 W |
| Limites d'accord descriptives | −99,309 ; +83,394 W |
| Erreur typique descriptive | 32,957 W |
| Max absolu | 135,100 W |
| Dans ±5 % | 17/21 (IC exact 95 % descriptif 58,09–94,55 %) |
| Dans ±10 % | 20/21 (IC 76,18–99,88 %) |
| Couverture LOAO nominale 90 %, résidus autres sujets | 19/21 (IC descriptif 69,62–98,83 %) |
| Largeur médiane de l'intervalle | 167,603 W (18,52 % de prédiction) |
| Largeur maximale | 235,478 W |
| Baseline moyenne M2 des autres sujets, MAE | 147,993 W |

**3/6 gates exploratoires échouent** : MAE relative >3 %, seulement 17/21 dans ±5 % et largeur relative >10 %. Effectif disponible, couverture et avantage vs baseline passent. Une valeur antérieure informe davantage que la moyenne du groupe, mais ne permet pas de trancher une petite variation individuelle. L'intervalle est large, interne et à plis dépendants ; pas de transfert centre ou temps indépendant, ni de troisième visite contrôlant familiarisation. Ne pas traiter les limites d'accord comme un intervalle prospectif calibré. Secondaire cadence optimale : MAE 5,738 rpm, RMSE 7,740 rpm, biais +0,348 rpm, LOA −15,183 à +15,878 rpm, max absolu 16,700 rpm, erreur typique 5,603 rpm. Aucun seuil pour la cadence, aucune indication de modifier résistance, technique ou séance. Les sorties de puissance optimale FVT n'ont pas été injectées dans le contrat MPP/APR de Signature, et ne remplacent pas un test court concordant. Pas de modèle de changement vrai et pas d'avis humain daté.

## 2. Bilan aérobie : conserver valeur CAP et valeur vélo séparées

Redkva et al. 2018 [article](https://doi.org/10.1371/journal.pone.0203796), [S1 XLSX](https://doi.org/10.1371/journal.pone.0203796.s001), CC BY, source PLOS 18 116 octets SHA256 `f97bbafdca31f77ca977bbbddf6bc11c9f03a5c61b4e34cbe2979d5981034b25`. São Paulo, hommes récréatifs non entraînés spécifiquement, GXT des deux sports en ordre aléatoire sur visites distinctes (≥48 h), mesures gazeuses libellées VO2max dans le fichier, appelées ici VO2peak de protocole (plateau individuel non certifié). La vitesse/puissance associée à VO2max n'est pas nécessairement le dernier palier positif pour le pilote Trinity : pas de transfert affine ni d'équation mécanique de substitution.

**Primaire B initial arrêté**, pas de score : contrôle d'âge 1/14 sous 18 ans, valeurs numériques dans les bornes, 14 codes identiques, âges concordants. Un complément séparé adulte (commit `5859b1e20ea384d6cb51a351b32e0c7ba64b7ef4`) a été gelé avant tout calcul d'écart VO2 ; [runner adulte](../research/historical-physiology/redkva_adult_reference_screen.py) commit `b682743b59fdd3bdf2884b83b7cf8cbf7cc41be9`. 13 adultes appariés par code, 1 exclu uniquement sur l'âge préfixé, aucun score du mineur ni résultat individuel publié. Pas de changement du statut B initial, pas de choix d'athlète sur les erreurs.

| Contraste adulte, mL/kg/min | CAP → vélo (primaire) | Vélo → CAP (secondaire) |
|---|---:|---:|
| MAE identité | 4,788 | 4,788 |
| MAE moyenne des autres du sport cible LOAO | 4,518 | 3,492 |
| RMSE identité | 6,162 | 6,162 |
| Biais identité | +4,328 | −4,328 |
| Limites descriptives | −4,620 ; +13,276 | −13,276 ; +4,620 |
| Max absolu | 11,470 | 11,470 |
| Dans ±5 | 7/13 | 7/13 |
| Couverture LOAO nominale 90 % | 12/13 | 12/13 |
| Largeur médiane et max | 22,940 | 22,940 |

IC binomial exact descriptif pour ±5 : 25,13–80,78 %, couverture 63,97–99,81 %. Les deux directions sont les mêmes différences avec signe opposé, pas deux cohortes ni deux preuves. **5/6 gates exploratoires échouent** dans chaque sens : seul le critère de couverture passe, demi-largeur 11,470 >5. Le report CAP vers vélo est même moins précis que la moyenne du groupe vélo. Ne pas sélectionner cette baseline comme modèle sur ce seul test. Le rayon calibré est le maximum des 12 autres résidus, très conservateur ; couverture interne ne prouve pas une précision suffisante. L'écart entre disciplines n'est **pas** une erreur type test–retest, même si le runner rapporte un champ générique calculé (ne pas l'interpréter comme telle). Pas de chronologie individuelle d'ordre CAP/vélo, pas d'historique libre, pas de population triathlète entraînée, aucune validation réelle de Garmin. Les données de TTE, lactate et contribution énergétique n'ont pas été utilisées pour inférer VLamax, durabilité ou glycolyse.

## 3. Reproduction et intégrité

Fichiers CC BY acquis depuis PLOS, stockés localement hors Git. Aucun résultat brut, ID, date individuelle, âge ou fichier source en Git.

```sh
python -m py_compile research/historical-physiology/fvt_sport_reference_screen.py research/historical-physiology/redkva_adult_reference_screen.py
python research/historical-physiology/fvt_sport_reference_screen.py /private/fvt.xlsx /private/redkva.xlsx > /private/paired.json
python research/historical-physiology/redkva_adult_reference_screen.py /private/redkva.xlsx > /private/adult.json
sha256sum /private/paired.json /private/adult.json
```

Deux exécutions identiques par runner : premier JSON (avec arrêt B) `e62cde0d5fcc31d01b4321d44edf618803d5f24fd4daf6cf50e625c3aef64ffe`; complément adulte `066346c2adae71afaa2d69aeb5e0d19a54cd480a524414c7124082e58642a36b`. Deux sources interverties rejetées avant parsing par premier runner, mauvaise empreinte rejetée par le complément. Compilation OK; avertissement extension XLSX openpyxl, aucune édition du fichier source. Ces exécutions portent sur des mesures/bilans individuels réels ; elles ne sont pas des tests de validité logicielle du moteur stable.

## 4. Conséquence coach, prochaines actions

- Une OPP issue d'un ajustement de force-vitesse est une estimation protocolaire à conserver avec contexte. Le test présent ne soutient pas son remplacement par MPP ni la suppression du contrôle requis selon l'objectif, ni un verdict de changement mécanique à 5 %. Aucune nouvelle exigence automatique de test.
- Maintenir deux VO2peak sport-spécifiques en consultation, ne pas remplir la discipline manquante par copie d'une autre. Déjà garanti structurellement dans le contrat commun ; pas de changement de demo ou d'interface requis par cette preuve négative. Ces études n'ont pas de dates/capteurs individuels suffisamment documentés pour alimenter le registre canonique de cas propres TFCL sans inventer des attestations.
- Étape suivante : paires de bilans réels horodatés et protocoles compatibles (sprint réellement maximal + MAP/vVO2max indépendante + performance ultérieure), références de triathlètes entraînés, mesure répétée de chaque sport et revue de coaching indépendante scellée. Les critères de candidature restent gelés : jamais de calcul direct de VLamax via FVT, de G-Index, de Goal Fit, de CP/CS/PMA/VMA, LT1/LT2/MLSS, TTE/durabilité/économie, DQI ni rang déduit. Aucune prescription, transfert, fusion, activation, stable, Brief externe, IA/DET, plans ou écriture Nolio.
