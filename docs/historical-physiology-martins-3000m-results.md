# Étape 92 — Goal Fit CAP : valeur ajoutée du CMJ pour un 3000 m futur

**Résultat négatif sur source indépendante acquise.** Le saut vertical antérieur mesuré séparément n'améliore pas, avec le modèle gelé, la prédiction du second 3000 m au-delà du premier chrono. Cela ne retire pas l'intérêt du CMJ pour d'autres questions. Aucun G-Index validé, aucune VLamax mesurée/estimée, aucun classement ni prescription.

## Provenance et intégrité
Martins et al. (2026), *Effect of high time under tension strength training on different muscular actions in the performance of runners: A randomized controlled trial*, [article CC BY](https://doi.org/10.1371/journal.pone.0342428), [données S3](https://doi.org/10.1371/journal.pone.0342428.s003). Acquisition via lien officiel PLOS (24 658 octets), SHA-256 `fd57285eefc886f91fa6d67c3e91d083329ec8e70bd34f4baad00e5b9dc0e5de`. Les en-têtes et effectifs correspondent aux 34 finissants du protocole publié. Une observation appariée par ligne; pas d'identifiant longitudinal externe. Deux chronos piste dans un essai de six semaines, quatre semaines de renforcement pour deux bras; CMJ pré-course en cm, test distinct. Jeunes hommes adultes, soldats brésiliens entraînés en CAP, 12–22 km/semaine. Un seul centre, pas de transférabilité démontrée.
[Protocole avant évaluation](historical-physiology-martins-3000m-preregistration.md), commit `2984b0479912eea750da291953cd47ab9f508272`. Runner gelé commit `fa09010e6f759f83de1ecee4415ea8dbe7cb03f4`. Pas d'examen des nombres individuels avant gel; 34/34 cas complets retenus, aucun retrait après évaluation.

## Résultat réservé par athlète
LOAO — un individu entièrement exclu de l'ajustement à chaque pli. Les paramètres sont ajustés sur les autres individus, y compris leurs post-tests : séparation individuelle mais pas calendaire inter-athlètes. Les mesures d'entrée précèdent le post-test pour chaque individu. Jackknife+ sur les 33 autres, refits de taille 32. Les intervalles visent une erreur future individuelle, pas la moyenne du groupe.

| Modèle fixé | MAE (s) | RMSE (s) | Biais (s) | Dans ±30 s | Couverture | Largeur médiane (s) |
|---|---:|---:|---:|---:|---:|---:|
| Moyenne train post | 55,851 | 68,893 | 0,000 | 11/34 | 33/34 | 291,800 |
| Persistance chrono pré | 27,518 | 33,334 | +17,294 | 20/34 | 33/34 | 159,200 |
| Affine chrono pré | 24,868 | 30,487 | +0,187 | 22/34 | 33/34 | 140,224 |
| Affine chrono pré + CMJ pré | 26,263 | 31,004 | +0,580 | 22/34 | 33/34 | 134,135 |

Gain de l'ajout CMJ vs affine chrono seul : **−1,395 s / −5,61 %** (détérioration). Couverture 97,1 % (33/34) avec intervalle médian total de 134,1 s, soit environ 44,7 s/km d'amplitude totale. Le taux de couverture ne suffit pas à rendre cet intervalle utile. 22/34 (64,7 %) dans ±30 s, 12/34 hors tolérance.

| Gate exploratoire gelé, modèle augmenté | Observé | État |
|---|---:|---|
| n >=25 | 34 | passe |
| MAE <=15 s | 26,263 s | échoue |
| >=90 % dans ±30 s | 64,7 % | échoue |
| gain MAE >=3 s | −1,395 s | échoue |
| gain MAE >=10 % | −5,61 % | échoue |
| battre persistance | 26,263 < 27,518 | passe |
| battre moyenne | 26,263 < 55,851 | passe |
| couverture >=90 % | 97,1 % | passe |
| largeur médiane <=60 s | 134,135 s | échoue |

**5/9 gates échouent.** Ce n'est pas le seuil d'admission scientifique global. Conserver CMJ (observation neuromusculaire, protocole) et chrono séparément. Ne pas demander un CMJ à seule fin d'améliorer cette prédiction, ni basculer une décision de coaching sur cet essai. Les chronos post-intervention ne sont pas un test de répétabilité sans adaptation; les trois bras et l'entraînement créent une hétérogénéité; les plis partagent des observations de train, aucune garantie de calibration par sous-population, sexe, centre, athlète ou ambition. Il n'y a pas de validation de l'effet d'un plan ou de la valeur causale du renforcement. VO2 indirect dérivé du chrono et données post-course écartés. Le résultat ne mesure pas la glycolyse, la VLamax, la durabilité, le TTE ou l'économie.

## Réplication et protections
- Environnement Python 3.12.16, NumPy 2.3.5, openpyxl 3.1.5; source originale sur stockage temporaire privé, entrée en lecture seule. Pas de lignes individuelles, identifiants ni données brutes dans Git.
- Runner : [martins3000mHoldout.py](../research/historical-physiology/martins3000mHoldout.py). Lire le XLSX officiel, vérifier empreinte, exécuter `OPENBLAS_NUM_THREADS=1 python research/historical-physiology/martins3000mHoldout.py /private/path/s003.xlsx` deux fois. Les deux sorties agrégées sont identiques octet pour octet, SHA-256 `d5389d101890eef9add7b11c2c8f8c5c46a018656ad3d4243cfb0264f7fae9bb`. Compilé et réexécuté depuis source du commit; un fichier d'empreinte différente est rejeté sans sortie agrégée. Reproductibilité computationnelle ≠ physiologique.
- Les autres pistes consultées sans données acquises : TT 20km Mendeley 10.17632/zxrdvwp6yr.3 (métadonnées CC BY, téléchargement officiel 403); Souza 10.6084/m9.figshare.20017501.v1 (API 403); Du Plessis 10.5061/dryad.76hdr7sxv (CC0, authentification requise au téléchargement), Zenodo 5560160 (403). Aucun contournement ni calcul sur résumés.
- Seule recherche isolée; le lecteur local et le Brief restent inchangés car aucun résultat additionnel admissible. Ni classement, zones, plans, IA/DET ni Nolio modifiés. VLamax longitudinale indépendante et revue coach humaine restent ouvertes; aucune déclaration d'admission ni demande de déploiement.

## Prochaine preuve 
Chercher un jeu ouvert offrant **sprint maximal spécifique CAP/vélo + VMA/PMA mesurée distinctement + performance ultérieure** et davantage de cas avec séparation par centre/temps. Pour la VLamax, appariement indépendant sprint/lactate + historique strictement antérieur toujours nécessaire. Ne pas ajuster le modèle sur les cas réservés de Martins après ce résultat. 
