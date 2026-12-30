# 26/12/2026 — G-Index CAP candidat : sensibilité réelle au protocole du seuil

**Résultat nouveau sur 25 cas appariés réels : 8/25 (32 %) changent de bande centrale native quand le seul champ générique « allure seuil » reçoit le repère à 4 mmol/L au lieu de la MLSS expérimentale.** Même personne, même vitesse à VO₂max, aucun autre changement. Les deux ancres sont des repères distincts, pas deux mesures interchangeables. Le résultat ne mesure ni une variation biologique, ni une erreur de coaching, ni une calibration du G-Index. Ne pas sélectionner une ancre parce que sa sortie serait plus favorable.

## Sources et gel
- [Protocole avant évaluation](../research/historical-physiology/simprorun_anchor_provenance_protocol.md) 98de47de ; [adaptateur](../research/historical-physiology/simprorunNativeAnchorAdapter.mjs) d0b2e98a ; [runner](../research/historical-physiology/simprorun_anchor_provenance.py) 8bedebce, tous avant examen des valeurs pour cette nouvelle question. Reprise 34f6fdfa. Aucune modification après calcul.
- Sondermann et al. [DOI 10.3389/fphys.2026.1912310](https://doi.org/10.3389/fphys.2026.1912310), [dépôt ouvert auteur CC BY 4.0, révision d113606e](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142) ; classeur original alldata.xlsx déjà acquis, SHA256 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135. Nouvelle pièce de provenance effectivement acquise : [dictionnaire](https://github.com/yannickmaxschwarz/SimProRun/blob/d113606e8b93412146da068b8c435ea7081f6142/data/data_dictionary.pdf), blob a6664865b459abf2dd8b086709bc784ccf12b8d8, SHA256 8cd80b1b668d892ae405037e4a7a9c9d80a19221f782cf463d77e285668d2eab ; définitions contrôlées par extraction PDF. v_obla = vitesse interpolée à 4 mmol/L en paliers ; v_mlss = vitesse maximale test charge constante avec accroissement lactate ≤1 mmol/L entre min 10 et 30 ; v_vo2_max = palier rampe avec la consommation moyenne maximale ; vlamax_abs = taux sanguin calculé pré–pic du sprint 100 m corrigé d'un délai interpolé. Aucune confusion OBLA/LT2/MLSS ou preuve d'équivalence à une allure seuil de TFCL. Pas de donnée brute Git.
- 29 hommes entraînés, **25/29** clés complètes (19 endurance et 6 sprint; 4 exclus pour champs manquants/non numériques, pas d'exclusion sur amplitude ou erreur). Âge individuel non attesté ; même cohorte déjà analysée, pas de nouveau n indépendant. Marqueur G du sprint semaine 1 sur effort distinct ; rampe après sprint et repos, MLSS semaine 2, ordre non compatible historique strictement antérieur. Ni VLamax compatible 15 s, ni vraie référence de flux, ni répétitions ou validation externe.

## Analyse principale : échange d'ancre

Chemin source natif `estimateVLamaxCap` ratio Seuil/VMA et `computeVLamaxV2` estimation, révision stable 6921987f (quatre blobs et adaptateur vérifiés). N0 VMA seule. N_L fournit MLSS dans champ générique allure seuil ; N_O fournit OBLA ; adaptation de recherche non admise. Aucune autre entrée (notamment pas d'économie mesurée à MLSS, pas de sprint, pas de G). Seuils historiques CAP non validés 0,30/0,40/0,50/0,60. Les bandes centrales ne sont pas un rang assuré.

| Comparaison O contre L | Résultat |
|---|---:|
| Écart signé moyen de vitesse | +0,303 km/h |
| Écart absolu médian / maximal | 0,332 / 1,219 km/h |
| Écart signé moyen de point natif | −0,0192 |
| Écart absolu médian / maximal | 0,020 / 0,090 |
| Bandes centrales identiques | 17/25 (68 %, IC95 Wilson 48,4–82,8 %) |
| Bandes centrales adjacentes | 8/25 |
| Bandes centrales non adjacentes | 0/25 (IC95 0–13,3 %) |
| Déplacements vers bande inférieure / supérieure | 7 / 1 |
| Erreur ordinale moyenne entre ancres | 0,32 bande |

Matrice MLSS→OBLA, classes dans l'ordre croissant numérique, aucune association physiologique normative :
| MLSS \ OBLA | 1 | 2 | 3 | 4 | 5 |
|---|---:|---:|---:|---:|---:|
| 1 | 0 | 0 | 0 | 0 | 0 |
| 2 | 0 | 0 | 0 | 0 | 0 |
| 3 | 0 | 1 | 3 | 0 | 0 |
| 4 | 0 | 0 | 2 | 5 | 1 |
| 5 | 0 | 0 | 0 | 4 | 9 |

**Échec du critère de stabilité centrale >=80 %**, succès descriptif du critère <=5 % non adjacentes ; aucune contradiction parmi 5/25 doubles déterminées. L'abstention arithmétique sur plage native donne 16/25 indéterminées avec les deux, 2/25 déterminées seulement MLSS, 2/25 seulement OBLA, 5/25 double détermination identique. Un filtre exigeant consensus de plages ne conserverait que **5/25 (20 %)**, tous classe supérieure et concordants numériquement avec G (5/5, IC95 Wilson 56,6–100 % ; IC non-adjacence 0–43,4 %). Référence déséquilibrée 0/0/2/3/20 ; n=5 n'autorise aucune généralisation, et aucune preuve d'utilité de cette abstention. Cette règle est une description de scénarios de provenance, non un nouveau classifieur ni proposition d'imposer les deux tests.

## Secondaire : discordances avec marqueur sanguin sprint 100 m

Les trois natifs sont fixes. Médiane B0 et affines BL/BO utilisent uniquement les personnes d'apprentissage (LOAO), chaque ancre divisée par A ; bandes 80 % descriptives via résidus LOAO imbriqués du train, sans recalibrer le natif. Erreurs numériques exploratoires, non équivalence physiologique. Le modèle a déjà été exposé à cette cohorte en analyses antérieures ; pas un jeu vierge externe.

| Méthode | MAE | RMSE | Biais | Couverture /25 | Largeur médiane | Centre exact/adjacent/non adjacent | Déterminées exact/adjacent/non adjacent |
|---|---:|---:|---:|---:|---:|---:|---|---|
| N0 VMA seule | 0,322 | 0,362 | −0,322 | 1 | 0,120 | 2/2/21 | 0/0/0 |
| N_L MLSS | 0,165 | 0,211 | −0,138 | 7 | 0,120 | 14/7/4 | 6/1/0 |
| N_O OBLA | 0,173 | 0,218 | −0,157 | 7 | 0,120 | 11/10/4 | 7/0/0 |
| B0 médiane LOAO | 0,132 | 0,178 | −0,014 | 20 | 0,482 | 20/3/2 | — |
| BL ratio MLSS | 0,125 | 0,162 | −0,001 | 20 | 0,443 | 19/4/2 | — |
| BO ratio OBLA | 0,128 | 0,158 | −0,001 | 20 | 0,359 | 19/4/2 | — |

N_L vs BL erreur +31,91 %, seulement 10/25 améliorés ; N_O vs BO +34,84 %, seulement 10/25. Vs B0, +25,37 % et +31,37 %, chacun 11/25 améliorés. N0 vs B0 +144,38 %, 4/25. Ni gain >=10 %, ni 70 % d'amélioration individuelle ni couverture >=80 % pour les natifs ; N_L/N_O couvrent 7/25 (28 %) avec leur marge heuristique. Les baselines ont une bande trop large pour prétendre à un diagnostic et sont internes. Aucune promotion de classe, aucune calibration post hoc, aucune comparaison d'adéquation à l'objectif (pas d'ambition/chrono réservé ni décisions indépendantes).

## Reproduction et conséquences
Blobs natifs contrôlés, adaptateur blob a3cf4798b6b731e161013421dbd5377e826e33ff. Python 3.12, numpy 2.3.5, openpyxl 3.1.5, Node 24.24.0 ; compilation Python et syntaxe JS OK. Deux exécutions identiques SHA256 853f33a13b8684edc7fd2581d7f6783d66cbcf8c003296e3d0d2e77fe1689e3c. Deux refus effectifs (original modifié et blob natif modifié) sans sortie. 
```sh
python research/historical-physiology/simprorun_anchor_provenance.py /prive/alldata.xlsx /prive/data_dictionary.pdf /prive/native > /prive/results.json
```
Le coach ne doit pas interpréter une valeur de seuil non typée comme une catégorie glycolytique stable. L'exigence de provenance est confirmée sur entrées réelles, pas seulement fixtures. Même lorsque la bande est mathématiquement déterminée, ce n'est pas une validation. Ne pas choisir OBLA/MLSS selon la classe, ne pas demander automatiquement un second test lactate ; conserver sources distinctes et ne déclarer la catégorie physiologique qu'après calibration indépendante compatible. 

Recherche complémentaire dans cette passe : Yamanaka 2026 10.3389/fspor.2026.1877914 (déjà connu registre) confirme disponibilité auprès des auteurs, pas de nouveau fichier public attesté ; 2021 PMC8541599 déjà connu (référence vélo sprint 30 s, âge individuel non attesté, mode différent de la CAP, données sur demande). Aucune nouvelle paire indépendante, pas de contact. Prochaine étape : paires nouvelles ouvertes exactes, référence répétée, vraie ancre aérobie, séparation athlète/temps/centre, zone d'objectif validée et avis coach indépendant ; ne pas relancer cette substitution sans nouvelle pièce ou hypothèse.

TFCL 2.1, VLamax de bilan distincte, autres indicateurs, seuils d'admission, Nolio, classement, zones/plans/séances et interface inchangés. Aucun transfert, contact, fusion, activation, envoi IA externe, intégration ni déploiement.
