# Chang 2026 — sprints répétés après fatigue, évaluation individuelle et garde de fraîcheur
21/12/2026 — Recherche isolée, résultat négatif sur la cible étudiée, aucun critère d'admission TFCL franchi.

## Source et protocole réellement exécuté
Chang L., Zhang J., Wang Y., Yue T., Hurr C., Jeonbuk National University, Corée, [jeu public Mendeley Data v1](https://doi.org/10.17632/jcthkyfsvd.1), licence CC BY 4.0 confirmée sur le dépôt. ZIP officiel https://data.mendeley.com/public-api/zip/jcthkyfsvd/download/1 ; seul le fichier EPC-raw data.xlsx (45 409 octets, SHA256 f5d1033ac70b1692fb8294bfba3c000c33f4c4056f4da33e3265cffcfc8e175d) est nécessaire. Acquisition effective et empreinte vérifiée, fichier jamais dans Git. [Protocole prospectif](historical-physiology-chang-repeated-sprint-protocol.md) commit a627374a8053ec1d9125c84c47946386432854f9, [runner gelé](../research/historical-physiology/chang_repeated_sprint.py) c1c2903c78ecbd38f96e79573dafd14f86104b3f avant tout score.
 
12/12 hommes adultes entraînés récréatifs, 48/48 colonnes appariées, aucun sujet exclu. Cible Y = moyenne Mean S2 à S5 après fatigue, récupération et échauffement, X = Mean S1 (strictement antérieur dans la même séquence), F = nombre de sprints de fatigue préalable, A = VO2max rapporté du bilan initial, L = lactate avant échauffement et S1 (Post-EPC). 5×10 s séparés de 60 s de récupération passive. Pas de date absolue ni ordre individuel interconditions connu. CON passif : LOAO, apprentissage sur CON des 11 autres participants, test sur CON du sujet laissé de côté. PLA 0 mmHg : même fit CON d'autres participants, test contextuel (12 mêmes adultes, pas une cohorte indépendante). Les conditions 90 et 190 mmHg exclues par le gel, jamais évaluées. Ni puissance pic ni lactatémie mesurée après la cible en entrée. Les unités exactes de puissance et VO2 ne sont pas attestées par le fichier/dépôt ; erreurs relatives primaires, MAE en unité source seulement, jamais inventer W ou mL/kg/min. Les intervalles t nominaux 90% sont des prédictions classiques en log, non une calibration externe.
 
## Résultats agrégés CON (n=12, aucun réglage après résultats)
B0 persistance de X ; B1 affine logX ; B2 B1+logF ; B3 B2+logA ; M1 B2+logL ; M2 B3+logL. Les critères chiffrés gelés sont expérimentaux (résolution mécanique souhaitée), ni normes ni critères d'admission générale.

|Modèle|MAPE %|RMSPE %|Biais signé %|Max absolue %|MAE unité source|±5% /12|Couverture /12|Largeur médiane % Y|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|B0|10,58|11,80|+3,92|18,56|60,29|2|11|50,18|
|B1|7,98|11,17|+0,81|21,18|43,06|6|10|46,60|
|B2|9,70|12,95|+1,62|21,72|52,50|5|10|49,21|
|B3|10,94|13,96|+1,23|27,25|60,03|5|10|48,63|
|M1|11,64|14,04|+1,63|22,99|64,22|3|10|54,12|
|M2|11,85|14,41|+1,15|26,83|65,60|4|11|57,21|

M2 vs le meilleur B0–B3, B1 (règle de comparaison conservatrice préfixée) : **+48,41% d'erreur, +3,865 points** ; 5/12 mieux. 1/7 conditions numériques de tri atteinte (couverture seule, 11/12 IC95 exact 61,52–99,79%). M2 seulement 4/12 dans ±5% (IC95 9,92–65,11%), B1 6/12 (21,09–78,91%) ; B1 couverture 10/12 (51,59–97,91%). Les largeurs rendent une bonne couverture insuffisante. Comparateurs eux-mêmes non admis. Ablations sur les mêmes cas :

|Contraste|Variation de MAPE (hausse = pire)|Mieux /12|Conditions atteintes|
|---|---:|---:|---:|
|M1 vs B2 (lactate sans A)|+19,95%|6|0/7|
|B3 vs B2 (A sans lactate)|+12,75%|5|0/7|
|M2 vs M1 (A avec lactate)|+1,83%|7|1/7|
|M2 vs B3 (lactate avec A)|+8,33%|4|1/7|

### Stress test PLA sans recalibration 
|Modèle|MAPE %|RMSPE %|Biais %|Max %|MAE source|±5% /12|Couverture /12|Largeur % Y|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|B0|9,32|11,20|+6,16|20,62|52,79|4|12|46,61|
|B1|6,90|8,33|+1,40|17,30|38,11|4|12|41,83|
|B2|6,94|7,89|+1,49|15,68|38,31|4|12|46,22|
|B3|10,31|12,47|+1,81|25,45|58,22|3|11|47,17|
|M1|7,00|7,97|+1,56|15,73|38,38|3|12|50,32|
|M2|10,14|12,54|+1,71|26,67|57,03|3|11|49,23|

M2 vs B1 : +46,89% erreur, 4/12 mieux, 1/5 conditions seulement. Variation descriptive Y/S1−1 : CON moyenne −2,49%, SD 12,55%, moyenne absolue 10,55% ; PLA −5,07%, SD 8,68%, moyenne absolue 8,40%. Ce n'est pas une mesure de répétabilité, une durabilité standardisée de longue durée ni un TTE. Pas de score G-Index, pas d'ASR/APR calculable (pas de MSS/MPP fraîche et ancre aérobie de puissance/vitesse compatible).

## Conséquence concrète pour Signature : bilan existant ≠ référence fraîche
Le [gel du complément technique](historical-physiology-chang-repeated-sprint-protocol.md#gel-du-complément-technique--contexte-de-fraîcheur-du-sprint) commit 2920b2e02bbdfb8b97f7af2e06428d09d8cb84ef précède l'implémentation. Le [contrat canonique v6](../research/historical-physiology/signatureProfileReview.mjs), commit 46df2dac6a4f18df6d8637aa2fa3af74a71fc216 exige fraîcheur explicite de la ligne MSS/MPP ; même si la paire de réserve affirme fraîcheur, une ligne post-fatigue ou non documentée ne devient pas référence fraîche. Revue de source distincte, pas de test automatique ni dispense ; le stable n'est pas réécrit. Une affirmation de fraîcheur ne vaut pas validation indépendante. Le [rejeu véritable](../research/historical-physiology/chang_sprint_review_replay.py) 0f24b5f566bc5cd47e574fb152086269d2bd0549 prend 24 pics S1 reportés CON/PLA, dans leur condition post-fatigue ; aucune unité/date/attestation de maximalité ou de protocole inventée. 24/24 marqués post-fatigue, 24/24 revue source, 24/24 sans scalaire MPP ni réserve, 24/24 quatre vues cohérentes et motif visible, 24/24 verrous ; ce résultat teste l'import/revue et non l'utilité physiologique.
 
**Vérifiable par le coach** : [HTML autonome fictif, à télécharger et ouvrir localement](../research/historical-physiology/signature_coach_preview.html), scénario records vélo (Compass, Testing, Brief local, Hiérarchie), motif de fraîcheur dans le détail de MPP; six scénarios, quatre vues, aucun export/prescription. Le fichier est généré depuis les fixtures, pas depuis Chang. Deux HTML SHA256 identiques c6335f8d6006ddade18e740ba58833bcd097f9e6bdf6db21288c1ecf9cd002ef. 10 nouveaux cas synthétiques de garde (5 par sport) et test du rendu ; ensemble **475/475 tests locaux ciblés** après résolution des dépendances du sous-ensemble recopié. 24/24 états de rendu DOM minimal simulé, pas un vrai navigateur. Chromium système absent (lanceur présent, binaire cible absent), 0/48 audits navigateur et 0/2 captures pour ce lot ; pas d'ergonomie/iOS ni isolation app/serveur démontrée. Aucun transfert, aucun code stable/IA/DET/plans/zones/Nolio modifié.

## Reproduction
Depuis le checkout de recherche, déposer le XLSX original dans un dossier privé ignoré par Git (ne pas copier les données dans le repo). Python 3.12.16, numpy 2.3.5, scipy 1.17.0, openpyxl 3.1.5, Node 24.24.0 utilisés. 
```sh
python research/historical-physiology/chang_repeated_sprint.py /chemin/prive/epc.xlsx > /tmp/chang-agg.json
python research/historical-physiology/chang_sprint_review_replay.py /chemin/prive/epc.xlsx > /tmp/chang-replay.json
node --test research/historical-physiology/*.test.mjs
node research/historical-physiology/signatureCoachPreview.mjs /tmp/coach-preview.html
CHROMIUM_PATH=/chemin/chromium node research/historical-physiology/signatureCoachPreview.browser.mjs /tmp/coach-preview.html
```
Deux exécutions indépendantes identiques octet pour octet ; agrégat SHA256 08dee95256b4c0a3ae0a8547b0b9ad11bb354e73421fb884395934a561ba15c5, replay d3f1e5d438340c83de62bbe79897d3c5a6789c8af0252b401a58b08a1e6c0332 ; une empreinte erronée rejetée par chaque runner avant extraction. Toutes valeurs individuelles conservées hors Git, sorties agrégées seules.

## Décision de recherche et blocages
Ne pas ajouter lactate et VO2 rapporté à une nouvelle combinaison pour **cette cible** en l'état ; garder observations standard séparées, pas de score. Aucune conclusion que mesurer le lactate est inutile en général, ni que VO2max est inutile au coaching. N=12 hommes, un seul centre, charge initiale variable, intervalles larges, aucun test de réplication ou de décision indépendante. La procédure ne répond pas à l'équivalence historique libre vs référence, à la mesure de VLamax (Post-EPC n'est pas lactate pic d'un sprint frais), à l'ASR/APR, PMA/CP, VMA/CS, D′/W′, seuils, CSS, économie, DQI, TTE/durabilité ou Goal Fit longitudinal. Reste à trouver un jeu licite adulte avec dates et sprint/lactate compatible strictement après l'historique, et sprint maximal + ancre aérobie indépendante + performance ultérieure dans le même sport. Conserver les sorties de revue aveugles en attendant un jugement humain qualifié indépendant; aucun avis inventé, aucune admission. En parallèle : exécuter le navigateur équipé, intégrer seulement sur autorisation une vraie isolation coach authentifiée. Aucune activation, fusion ou déploiement.
