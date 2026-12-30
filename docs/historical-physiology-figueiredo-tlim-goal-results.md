# Figueiredo — Tlim à Vpeak terrain et 5 km futur : résultats individuels réservés
21/12/2026. **Résultat négatif sur l'apport incrémental**, preuve de lecture descriptive seulement.

## Acquisition effective et gel
Figueiredo D. (2022), [données ouvertes](https://doi.org/10.17632/hv4mk6bvxz.1), CC BY 4.0, Brésil ; Figueiredo et al. [10.1080/02640414.2023.2191082](https://doi.org/10.1080/02640414.2023.2191082), 36 hommes coureurs récréatifs (âge moyen publié 29±5, âge individuel/adulte-only non attesté), 3 groupes HRV/DALDA/traditionnel de 12, 5 semaines d'entraînement. Précédemment indisponible (étape 69, HTTP 403) ; ZIP public officiel effectivement téléchargé (HTTP 200, 4241083 octets), fichier Data.xlsx 11971217 octets, SHA256 officiel et vérifié acad40d6d782435148ef19b454dc57cae067f83141469d3e73f61dc4763663f7. Ne pas redistribuer le classeur ni les lignes individuelles. 

Le [gel original](historical-physiology-figueiredo-tlim-goal-protocol.md) 9433c04de0d32736447207fc11bfece5b4e22a8c et runner d412a055ce05a50f21077c91607afa0fec1431d précèdent tout fit. Première exécution s'arrête sur discordance des colonnes dérivées, code 2, zéro résultat. Contrôle avant score : 36/36 appariements numériques sur 3 feuilles; 34/36 deltas Vpeak concordants (deux écarts non résolus); 36/36 deltas Tlim ; les 36 chronos relatifs utilisent POST au dénominateur, feuille 3 concorde. 2 cellules Vpeak POST à références externes (autres que les deux deltas incohérents), jamais utilisées en estimation de 5km. 36/36 Vpeak PRE et POST chacun concordent à 0,1 km/h avec reconstruction du palier de 3 min (contrôle d'arrondi, pas validation). Tlim annoncé SEG dans XLSX mais 72/72 valeurs numériques inférieures à 30, tableau 2 de la publication en minutes, 6/6 moyennes des bras concordent à 0,05 min en minutes décimales. Les chronos en minutes décimales ×60 concordent 6/6 à 1 s ; pas notation m.ss (20/72 fractions ≥.60). Les six moyennes Vpeak concordent à 0,1 km/h. Unités et écarts documentés ; ne pas créer de valeur individuelle validée. Amendement **avant premier fit** 45bd579777c03b2199c2dd3289799e5aee4aa1d5 ; runner corrigé e456c9b21049303409132809c1323d72c8e979f7, mêmes 36, modèles, plis, critères. Aucune valeur brute imprimée ni exclue.

Vpeak terrain (palier +1 km/h / 3min) n'est pas une VMA gazeuse ni CS. Tlim = temps jusqu'à épuisement ou critère de maintien d'allure, à 100% de la Vpeak terrain de la visite, pas TTE à CS, pas durabilité. Données de piste, pas historique libre. Y chrono POST sur 5 km ; X chrono PRE ; P Vpeak PRE ; T Tlim PRE. B0 persistance, B1 affine logX, B2 B1+logP, B3 B1+logT, M1 B2+logT ; régression log sans tuning. Primaire : 3 plis d'intervention entière réservée (train les 24 autres athlètes, test 12 du bras réservé), aucune variable groupe en entrée, aucun POST du réservé en entraînement. Pas de centre externe ni chrono absolue. Secondaire LOAO 35 autres→1, mêmes modèles. 

## Résultats primaires : intervention entière réservée, 36 pré→post
|Modèle|MAE s|RMSE s|MAPE %|Biais s|Max abs s|±5% /36|Couverture /36|Largeur médiane % Y|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|B0|128,73|142,22|9,04|+128,73|276,60|8|31|38,03|
|B1|53,47|67,24|3,76|−0,56|151,10|26|30|13,13|
|B2|54,48|67,34|3,82|−1,23|140,61|25|30|13,74|
|B3|52,98|67,03|3,72|−0,51|157,99|25|31|13,55|
|M1|53,91|67,18|3,79|−1,12|141,77|26|30|14,00|

M1 contre B2 : gain **0,58 s seulement (1,06%)**, 17/36 mieux ; contre B1 erreur +0,43 s (+0,81%), 14/36 mieux ; contre B0 gain 74,83 s, 30/36 mieux. B3 vs B1 (Tlim sans Vpeak) gain 0,49 s (0,92%), 17/36 mieux. B2 vs B1 hausse 1,01 s (1,89%), 14/36 mieux. Gains M1 vs B2 par bras réservés (ordre HRV/DALDA/traditionnel) +2,36/+1,05/−1,68 s ; pas d'amélioration dans tous les bras. Pas de comparaison causale des politiques d'entraînement. **0/8 conditions exploratoires gelées**. M1 26/36 ±5% (IC95 exact 54,81–85,80%), couverture 30/36 (67,19–93,63%) et largeur médiane 14,00% ; intervalle 90% classique t sur log, pas calibration externe. B1 26/36 ±5%, 30/36 couverts, largeur 13,13%. Ne pas choisir B3 après résultats, ne pas qualifier B1 pour la prescription.

## Secondaire LOAO : transfert moins strict
|Modèle|MAE s|RMSE s|MAPE %|Biais s|Max abs s|±5% /36|Couverture /36|Largeur % Y|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|B0|128,73|142,22|9,04|+128,73|276,60|8|34|35,65|
|B1|45,70|57,11|3,20|−1,38|128,31|28|32|13,76|
|B2|47,59|59,31|3,33|−1,29|128,17|28|31|13,85|
|B3|45,52|58,61|3,19|−0,87|148,14|28|32|14,00|
|M1|47,47|60,64|3,32|−0,59|144,85|29|31|14,11|

M1 vs B2 +0,11 s (0,23%) gain, 21/36 mieux, contre B1 hausse 1,77 s (3,88%), 17/36 mieux ; 0/7 conditions secondaires. Description post vs pre Vpeak MAE +0,879 km/h (biais +0,879; SD 0,257; réserve sur 2 deltas résumés), Tlim MAE 26,02 s (biais −4,98; SD 35,65) : intervention et intensité de référence différente, pas répétabilité pure. Pas de durabilité ni longitudinal VLamax. Aucun test de décision coach, aucun avis indépendant. 

## Conséquence coach et contrat technique
[Gel chrono CAP](historical-physiology-signature-run-course-time-protocol.md) 28db4d69e82c8be272ba901ec1f7865bbed8ed91 ; [parcours local](../research/historical-physiology/signatureObjectivePerformanceReview.mjs) 0b5d8ce5eb43bcd90387d2e0daae2cf178d592a1. Chrono CAP standard d'un parcours exact distinct de l'ambition, CS/VMA, TTE/durabilité. 5k, 10k, semi, marathon exclusivement en opt-in (piste extérieure/intérieure 200/400m ou route); date, distance/parcours, méthode de chrono et convention de temps attestées ; autres contextes conservés sans sélectionner un scalaire ; chrono sans date ou méthode en revue, pas de test automatique ni dispense. Les mêmes données sont présentées dans Compass/testing/Brief local/hiérarchie, pas de score, rang ou plan. Dépendances explicites. Le [rejeu réel](../research/historical-physiology/figueiredo_run_course_replay.py) 362cb90fb4a938200005cb8c30bdd432d1ef8065 fait passer 36 PRE réels (même contexte étude, date et chrono non vérifiés, revue en attente, aucun faux certificat), **36/36** motifs date manquante ET méthode chrono non attestée, **36/36** revue source, zéro scalaire, quatre vues partagées, verrous, motifs lisibles. 
[Aperçu expérimental existant](../research/historical-physiology/signature_coach_preview.html) mis à jour en conservant à l'identique l'adaptateur visuel Daylight, les deux CSS sources et les logos/photo originaux : scénario CAP 10 km avec chrono fictif documenté, scénario semi avec chrono source à revoir. 23 nouveaux tests synthétiques du contrat, 499/499 tests locaux ciblés incluant 24 états DOM simulé, deux générations identiques. N'est pas un navigateur réel ni intégration React. Pas de Chromium binaire dans cet environnement (audit navigateur/captures ouverts comme précédemment) ; iPhone/Safari non testé. Les guards ne démontrent ni valeur coach ni isolation serveur. 

## Reproduction
```sh
# Obtenir Data.xlsx de l'archive officielle CC BY, dossier privé hors Git
python research/historical-physiology/figueiredo_tlim_goal.py /chemin/prive/Data.xlsx > /tmp/figueiredo-agg.json
python research/historical-physiology/figueiredo_run_course_replay.py /chemin/prive/Data.xlsx > /tmp/figueiredo-replay.json
node --test research/historical-physiology/*.test.mjs
node research/historical-physiology/signatureCoachPreview.mjs /tmp/coach-preview.html
```
Deux analyses et deux replays identiques octet pour octet ; agrégat SHA256 99beabe71d958355df0dfe554c3e814e872fa27fb07eb6abdac8d5363a9a9d9d ; replay 307dc1bbe4ef073d92e95cb4d246922bd1b0f6c3e52a9c534407053b52791638 ; ZIP au lieu XLSX rejeté code 2 par chacun. HTML SHA256 fba082c4b0aa8f90263e720242683da72ec92ce16e517ba702ff2b95d37bb0a9, blob 92c62c0a7bb561498d09b6b2adc12eb91fa160f8. Python 3.12.16 numpy 2.3.5 scipy 1.17.0 openpyxl 3.1.5 Node 24.24.0 utilisés. 

## Décision de recherche
Ne pas imposer Tlim à Vpeak terrain pour la seule prédiction du prochain 5 km sur la base de cet essai ; conserver TTE et durabilité distincts et les preuves déjà disponibles. Ni Vpeak, ni Tlim ni chrono modelisé non validé ne doivent déterminer automatiquement des zones. Ne pas conclure à l'inutilité universelle du TTE. Reste à obtenir mesures adultes individuelles mêmes protocoles/capteurs, références dates réelles, réplication externe, prédiction d'un historique libre, VLamax historique antérieure + référence sprint/lactate indépendante compatible, ASR/APR + performance future et jugement humain indépendant daté aveugle. Pas d'admission, pas de candidat, aucun transfert externe, Nolio, classement, IA/DET, zones/plans, stable, fusion, activation ou déploiement.
