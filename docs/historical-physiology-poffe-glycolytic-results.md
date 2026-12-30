# G-Index — Poffé 2024 : 28 observations individuelles primaires vélo, résultat négatif

22/12/2026. **Nouvelle acquisition réelle**, non réanalyse d'Archacki/Zagatto/Sousa. La source Poffé et al. [DOI](https://doi.org/10.3389/fspor.2024.1376876) était connue pour MLSS sans fichier individuel (étape 62); le [manifeste PMC officiel](https://pmc-oa-opendata.s3.amazonaws.com/PMC11107085.1/PMC11107085.1.json) expose désormais [Datasheet1.pdf](https://pmc-oa-opendata.s3.amazonaws.com/PMC11107085.1/Datasheet1.pdf), CC BY. Acquisition vérifiée 41129 octets, MD5 d3fd81760adc16a2e455e1a543f06e3c, SHA256 2ce3b5b0443f00c23087cfce2510408265b71a6b167e775c3113a779062f1953. Gel phase A 46ca6e8 avant ouverture, [phase B](../research/historical-physiology/poffe_concurrent_lactate_protocol.md) 10c05275 et runner 222a53f8 avant fit; [runner final](../research/historical-physiology/poffe_concurrent_lactate.py), fdb81b07/b067dee1 sensibilité pré-fit. Aucun brut Git.

## Nouveauté et portée
Paires primaires individuelles de deux études allemandes Weber 2003, Kleinschmidt 2004 réutilisées par Poffé 2024; 31 cyclistes, 29 terminants rapportés, 28 analysables ici (19 hommes/9 femmes). 2 lignes sans ancre de rampe, 1 sujet exclu car cellule BLC_pre contradictoire à la coupure de ligne. Aucune valeur imputée. Le sprint vélo isocinétique nominal 15 s est une même épreuve pour puissance et lactate mesuré, VO₂max/MAP issus d'une rampe distincte. La différence pic−pré de lactatémie est indépendante **du calcul** de puissance et n'utilise pas la durée alactique dérivée du modèle mécanique ; elle n'est pas une référence d'un sprint distinct, ni flux musculaire glycolytique, ni VLamax. Ordre individuel et dates indisponibles. **0 paire longitudinale/inter-sprint admissible.** Les groupes sont confondus sexe/source/échauffement, pas deux centres indépendants établis. T_15 réel variable 12,7–16,1 s parmi lignes complètes; règle stricte T=15 s a arrêté le premier calcul (1 inclus). Sensibilité nominale préenregistrée avant fit conserve l'exclusion des conflits, aucune tolérance issue des erreurs.

## Résultat réservé source entière (mmol/L)
| Modèle | MAE | RMSE | Biais | Dans ±1 | Couverture heuristique | Largeur médiane |
|---|---:|---:|---:|---:|---:|---:|
| B0 moyenne train | 1,528 | 1,852 | −0,333 | 9/28 | 27/28 | 6,675 |
| B1 moyenne sprint/kg | 1,174 | 1,549 | −0,292 | 15/28 | 26/28 | 7,914 |
| B2 pic/kg | 1,269 | 1,610 | −0,606 | 13/28 | 24/28 | 8,159 |
| B3 contraste pic−MAP/kg (pas APR stricte) | 1,222 | 1,525 | −0,551 | 13/28 | 24/28 | 7,555 |
| B4 pic + MAP/kg | 1,161 | 1,484 | −0,373 | 14/28 | 24/28 | 8,364 |
| M1 B4 + moyenne sprint/kg | **1,015** | 1,346 | −0,114 | 17/28 | 24/28 | 8,337 |

Gain M1 vs meilleure baseline B4 12,59% (<15% gelé), amélioration individuelle 16/28 (<2/3), erreur maximale 3,710; 17/28 ±1 (60,7% vs 80%), largeur 8,337 (>4). Couverture descriptive 24/28 (IC95% 67,3–96,0%); celle-ci est liée à une bande trop large, pas calibration. MAE M1 Weber 0,867 vs B4 1,081; Kleinschmidt 1,327 vs 1,329 : gain quasi nul dans ce sens. **2/7 critères exploratoires seulement** (biais, couverture). Aucune admission, aucun réglage après résultat, aucun score ou diagnostic glycolytique. La variabilité de la durée, la mesure du lactate sanguin influencée par production/clairance et le contraste des sources empêchent la généralisation. Pas de répétition test-retest ni de coaching indépendant.

## Reproduction
```sh
python research/historical-physiology/poffe_concurrent_lactate.py /local/Datasheet1.pdf
python research/historical-physiology/poffe_concurrent_lactate.py /local/Datasheet1.pdf --nominal
```
Deux sorties réelles identiques dans chacun des modes, compilation réussie, source de mauvaise empreinte rejetée. Dépendances Python NumPy, SciPy, pdftotext. Aucun transfert, aucun contact, aucun changement de TFCL 2.1, VLamax documentée maintenue distincte. Suite exclusive G-Index : trouver fichiers licites d'essais distincts et datés (par exemple cohorte Dunst–Meixner 2026 DOI 10.1007/s00421-026-06397-1, 17 cyclistes avec deux sprints et gaz/lactate mais manifeste CC BY PMC13751721.1 ne contient que 5 images et aucun primaire; CRIS FAU ne fournit que la notice, modèle Shiny pas données ; ne pas relancer sans fichier nouveau). Ne pas re-fit Poffé, ne pas reprendre les autres axes ou interfaces.