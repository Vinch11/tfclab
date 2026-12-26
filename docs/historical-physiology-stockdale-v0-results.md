# Stockdale — audit des substitutions de méthode V0 (20/12/2026)
[Protocole avant analyse](historical-physiology-stockdale-v0-protocol.md). [Runner](../research/historical-physiology/stockdale_v0_change.py).
Source Stockdale et al. (2025), DOI [10.1371/journal.pone.0325611](https://doi.org/10.1371/journal.pone.0325611), supplément S3 CC BY, première acquisition effective via https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0325611.s003&type=supplementary (14 720 octets, SHA256 8055e8ecd4b13078c1fb3ea97843abb09b8e52e69c9e5b24634d0f265f204755). Aucun fichier individuel versionné. 11 jeunes footballeurs masculins, certains mineurs, 2 sprints en séance, surface herbe. Consentement et éthique dans article. V0 théorique (force-vitesse), non MSS observée.
## Arrêt du primaire
Fichier S3, feuille Inter-trial reliability : 11/11 valeurs positives finies app/radar/GPS au sprint 1 ; 6/11, 8/11, 10/11 au sprint 2. Seulement 4/11 complets sur six. Le primaire s'est arrêté sur le contrôle de complétude, comme prévu; aucun estimateur de changement. Raison des cellules manquantes inconnue. Pas d'imputation, ni sélection a posteriori des 4. Article décrit 11 sportifs avec données standardisées complètes ; le fichier ne permet pas de confirmer cela pour la question spécifique.
## Secondaire préenregistrée avant calcul
Premier sprint simultané, 11/11, radar comparateur. Pas de modèle.
| Mesure (m/s sauf nombre) | GPS–radar | MySprint–radar |
|---|---:|---:|
| Biais | −0,090 | −1,069 |
| MAE | 0,281 | 1,069 |
| RMSE | 0,369 | 1,161 |
| MAE IC bootstrap 95% par sujet | 0,148–0,429 | 0,816–1,350 |
| Biais IC bootstrap 95% par sujet | −0,298–0,120 | −1,350–−0,816 |
| Écart absolu ≤0,30 m/s | 8/11 | 0/11 |
| Écart absolu ≤0,15 m/s | 4/11 | 0/11 |
| Inversions de rang, paires strictes | 25/55 | 33/55 |

Pour GPS taux ≤0,30, IC percentile 45,45–100%, ≤0,15 9,09–63,64%. Pour app, bootstrap dégénéré 0–0 car aucun succès ; cela **n'est pas** un intervalle population valide, ne pas interpréter comme certitude. Les 55 paires de rang par méthode ne sont pas indépendantes; observation descriptive uniquement, pas de test d'interaction. Les rangs peuvent être proches; aucune différence pertinente validée. Les valeurs sont distinctes de celles de la comparaison des auteurs (choix différent, premier sprint). Seuils exploratoires, non normes TFCL.
GPS comme app échouent aux gardes n>=30 adultes endurance, taux >=90%, MAE<=0,15 et IC inférieur >=80% ; de toute façon contexte non admissible. **Conséquence** : conserver V0 seulement contextualisée par méthode, capteur et protocole, sans fusion ni substitution, aucune correction dérivée, aucun changement longitudinal ni demande de nouveau test. Ne pas traiter des résultats app/radar/GPS comme comparables pour alimenter un classement d'athlètes. Ce résultat ne valide ni n'invalide le Garmin de Vince, une ancre MSS réellement mesurée, G-Index, VLamax ou Goal Fit.
## Reproduction
`python research/historical-physiology/stockdale_v0_change.py /chemin/source.xlsx` (Python 3.12, numpy 2.3.5, openpyxl 3.1.5). 2 exécutions identiques octet pour octet ; compilation OK ; fichier hash erroné rejeté. Seed et 10 000 rééchantillonnages gelés. Pas de score/baseline ajustée, pas de calibration/production. Prochaine recherche : cohorte adulte endurance, véritable MSS et mesure aérobie indépendante, et performance future distincte. Ne pas refaire ce même test à chaque passe.
