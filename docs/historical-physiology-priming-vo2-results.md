# Étape 86 — VO2peak vélo : validation de transfert temporel, rampe normale → vérification après priming

20/12/2026, recherche uniquement, **NO-GO**. Nouvel ensemble individuel acquis : Qiao et al. (2025), [article DOI](https://doi.org/10.1371/journal.pone.0313698), [S1 Data](https://doi.org/10.1371/journal.pone.0313698.s001), CC0. 11 cyclistes récréatifs adultes, ≥3 ans de pratique, Buffalo. Les 11 ont effectué la visite normale avant la visite primed sur un jour séparé, rampe +30 W/min, vérification après 30 min de récupération (60 % WRmax puis 105 % WRmax). Ordre non randomisé : effet condition/visite confondu. La mesure gazeuse de vérification est une référence observée de protocole et non une vérité absolue, la charge de vérification dépend de la rampe de sa propre visite. Aucune valeur individuelle publiée ici.

[Protocole](historical-physiology-priming-vo2-protocol.md) gel `2c680c05`; cartographie XLSX `ce72869f`; runner gelé `1238ce86`. 11/11 paires évaluables sans ajustement, mêmes participants pour toutes les comparaisons. Masse unique fournie (recueil visite normale décrit) pour entrée mécanique historique, références relatives tabulées (aucune seconde masse disponible pour contrôle indépendant de la conversion). Les termes VLamax, CP, PMA terrain, LT1/LT2/MLSS ou économie ne sont pas des sorties de ce test.

## Résultat principal (strictement visite antérieure → mesure de vérification de la visite primed)

Erreurs en mL/kg/min, prédiction moins mesure. Comparateur mécanique immuable `7+10.8*WRmax_normal_W/mass_normal_kg` (non moteur publié TFCL).

| Entrée de visite normale | MAE | RMSE | Biais | LOA descriptives | Dans ±5 (IC95 % exact) | Erreur max abs. |
|---|---:|---:|---:|---|---|---:|
| Puissance de rampe, modèle mécanique | 8,395 | 9,432 | +8,395 | −0,443 / +17,233 | 2/11 (2,3–51,8 %) | 17,777 |
| VO2peak mesuré rampe | 3,153 | 4,113 | +3,153 | −2,275 / +8,581 | 7/11 (30,8–89,1 %) | 8,693 |
| VO2peak mesuré vérification (secondaire) | 2,363 | 3,269 | +1,884 | −3,609 / +7,377 | 9/11 (48,2–97,7 %) | 7,543 |

Le modèle mécanique est moins bon que le report de la mesure de rampe pour 10/11 individus ; il échoue à **4/5 critères de tri préfixés** (seul n=11 passe), +8,395 de biais et 2/11 dans ±5. Sur référence secondaire rampe primed : mécanique MAE 6,087, biais +6,087, RMSE 7,081, LOA −1,352/+13,526, 6/11 dans ±5 ; report rampe normale MAE 1,506, biais +0,845, RMSE 2,031, LOA −2,953/+4,642, 10/11 dans ±5 ; report vérification normale MAE 1,305, biais −0,425, RMSE 1,625, LOA −3,649/+2,800, 11/11 dans ±5. Mécanique échoue aussi 4/5 critères, moins bon 9/11. Ne pas choisir a posteriori le comparateur secondaire comme nouvelle règle de production. Répétition de WRmax de rampe : MAE 15,473 W, RMSE 18,516, biais +5,200, LOA −31,331/+41,731, 9/11 dans ±25 W (48,2–97,7 %), erreur max 34,8 W. Pas PMA terrain ; aucun intervalle prédictif probabiliste ni couverture disponible. Archive Trinity gelée encore HTTP 403, pilote affine non réexécuté, aucune substitution.

## Vérification de la source : accord différent selon la définition

Critère symétrique préfixé ±3 % entre vérification et rampe, une comparaison/personne/visite :

| Données | Normale | Primed | Deux visites |
|---|---:|---:|---:|
| Relatives XLSX | 6/11 | 4/11 | 2/11 |
| Absolues table 2 de l'article | 6/11 | 4/11 | 2/11 |

Relatif : biais −2,206 % et −4,500 %, MAE 3,444 et 4,534 points, IC95 % exact de l'accord 23,4–83,3 % et 10,9–69,2 %. Absolu : 5/11 et 7/11 vérifications inférieures de plus de 3 % ; **0/11 ne dépasse la rampe de plus de 3 %**, dans chacune des visites. Les pourcentages imprimés table 2 donnent le même compte symétrique. L'article rapporte une confirmation de toutes les valeurs : cela peut correspondre à un critère unilatéral (aucun dépassement de +3 %) plutôt qu'à l'accord symétrique, mais nous ne revendiquons pas une reconstruction complète de leur méthode. L'audit de l'absolu prévu est documenté après score relatif, avant extraction de la table (gel `bbb3fd82`, runner `edd345a0`). Les valeurs absolues sont arrondies. Ne pas qualifier une valeur non concordante de fausse mesure : les deux efforts, conditions et réponses peuvent différer.

**Conséquence coach** : dans ce corpus, une mesure gazeuse antérieure est nettement préférable à l'estimation mécanique historique, mais sa date et son protocole restent indispensables. Rampe et vérification ne sont pas automatiquement interchangeables au niveau individuel, même si aucune vérification ne dépasse la rampe de +3 %. Ne pas transformer une vérification déclarée par l'étude en concordance bilatérale automatique. Le Brief conserve les mesures distinctes et ne modifie ni rang, plan, ni zones ; pas de nouvelle fonctionnalité nécessaire (verrou déjà en place). Pas de validation du diagnostic, de la VLamax historique ou de la décision coach. Ce n'est pas une validation du moteur TFCL publié.

## Reproduction
```sh
# dossier privé local, sources CC0
curl -L 'https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0313698.s001' -o priming.xlsx
curl -L 'https://journals.plos.org/plosone/article/file?id=10.1371/journal.pone.0313698&type=manuscript' -o article.xml
python -m py_compile research/historical-physiology/priming_vo2_transfer.py research/historical-physiology/priming_vo2_absolute_audit.py
python research/historical-physiology/priming_vo2_transfer.py priming.xlsx > report.json
python research/historical-physiology/priming_vo2_absolute_audit.py article.xml > audit.json
```
Deux exécutions identiques octet pour octet par script, compilation réussie, empreintes :
- XLSX `5470393bace2ac3f901ef07920ba486bbe7e283bbb9e3a7f27aa15b2822a8ce7`; runner `46b1f089d4f207e47d60bb0d6ffdd10c0bc4b4f049b0caa3a309cd2ec2071830`; agrégats `2718da615b117c684f3419168478ff76e653569157559d4b250117f6085f54bf`.
- XML `87594e0525b4d512c67a60f1174ab3ce84361b13bc6aa3e03105dc25a5aca9e1`; runner `0e194382d4897deecc77105547a6bdce922c3ef68f0985e1df76d04c995f72ef`; agrégats `72d2f974f56f8891aad5148111c70587cbaf45d8169c408daf5b948ed7451a09`.

## Suite
Recherche prioritaire VLamax : Wang DOI 10.1186/s13102-026-02316-1 présente une licence CC BY-NC-ND, aucune acquisition individuelle autorisée pour ce projet, pas d'analyse. Aucun recriblage Nolio ou GoldenCheetah. Poursuivre l'acquisition individuelle licite de sprint/lactate + historique strictement antérieur, et les ancrages indépendants CP/CS/PMA/VMA. Revue indépendante humaine toujours manquante. Candidature reste ouverte, aucune activation.
