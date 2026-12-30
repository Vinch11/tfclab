# G-Index CAP natif — SimProRun, premier essai transversal de deux voies existantes (26/12/2026)

**Résultat scientifique négatif mais exploitable :** sur 25 cas individuels d'une source ouverte, le chemin natif ratio seuil/VMA seul et ce même chemin enrichi du coût énergétique mesuré ne battent pas les comparateurs simples sur le marqueur sanguin d'un sprint distinct. Le fallback VMA seule est particulièrement discordant. La marge native ne couvre que 7/25 et 6/25 références, respectivement. Ne pas catégoriser un athlète ni déclarer son profil adapté à son ambition à partir de ces voies. Épreuve exploratoire de protocole incompatible avec l'admission VLamax, **pas** calibration historique ni preuve que l'ensemble des estimateurs TFCL est réfuté.

## Gel, provenance et périmètre

- [Protocole avant valeurs](../research/historical-physiology/simprorun_native_g_index_protocol.md), commit `719e7ec80b89e66fb483fa68ca0b2663f7f09faa`; [adaptateur natif](../research/historical-physiology/simprorunNativeCapAdapter.mjs) `f0839b6bfbee4d207476e20cd64e928cadf3b5e6`; [runner agrégé](../research/historical-physiology/simprorun_native_g_index.py) `53aba3e6fc6a9aaf78bab83c013b50ea6c4d253f` tous avant calcul. Aucune retouche après résultats. TFCL stable `6921987fd14c43aa63943d45745623b30e43af8e`, quatre blobs source vérifiés. Analyse nouvelle du calcul natif post-pivot Vince, **même cohorte** que les essais SimProRun TT et lactates précédents, pas duplication des cibles TT ni réplication externe indépendante.
- [Sondermann et al. 2026](https://doi.org/10.3389/fphys.2026.1912310), [données auteurs révision fixe](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142), README indique CC BY 4.0, dictionnaire vérifié. Fichier alldata.xlsx disponible par lien officiel, SHA256 conforme au gel. 29 entrants, 4 exclus pour champs requis manquants/invalides, **25 hommes entraînés** (19 endurance et 6 sprint) avec les cinq mesures requises, sans exclusion sur valeurs de référence, aucune sélection sur présence des TT. Le fichier ne contient pas de champ âge individuel ; étude rapporte 25,1±4,8 ans chez les 25 complets laboratoire, **statut adulte individuel non attesté**. Pas de fichier identité/démographie supplémentaire acquis. 4/25 références dépassent 0,90, borne numérique native CAP; aucune référence n'a été tronquée. 
- Test sprint 100 m semaine 1, calcul auteur du taux sanguin pré–pic par durée moins délai alactique interpolé, vVO₂max via rampe après sprint et repos une heure, MLSS et économie gazeuse lors de charges constantes semaine 2. Les entrées natives ne partagent pas les variables de calcul du marqueur sprint. Le sprint précède néanmoins les prédicteurs, l'ancre vMA n'est pas à frais et l'équivalence MLSS/pace seuil est **une adaptation de recherche** explicite conforme à l'hypothèse interne ratio/Modèle C, pas une équivalence clinique validée. Cible en mmol/L/s, même unité numérique que sortie historique mais protocole/construct non équivalents, donc **discordances** et non erreurs de calibration VLamax. 
- P0 VMA seule, P1 ratio seul (P1 primaire), P2 ratio+économie réelle via Modèle C, actif chez 25/25; estimateVLamaxCap puis computeVLamaxV2 source estimation, sans facteur ni lissage; pas de wrapper historique full asOf. B0 médiane d'apprentissage; B1 régression ratio vMLSS/vVO₂max, B2 ratio+CE, B3 vitesse VO₂max seule, B4 contraste de vitesse moyenne 100m–vVO₂max (non ASR, temps 100m partagé avec la cible : **contrôle dépendant exclu de la baseline principale**). B0–B4 LOAO (dans chaque périmètre) et intervalles internes 80%. P natifs non ajustés; marge ±0,06 heuristique, pas intervalle probabiliste. Erreur ordinale uniquement en appliquant les coupures historiques à la fois au marqueur non tronqué et à la sortie, **pas des classes physiologiques validées**.

## Résultats primaires : tous les 25 participants

| Mode | n/N | MAE | RMSE | Biais | Max abs. | Spearman | Exact/adjacent/non adjacent (centre) | Couverture numérique | Largeur médiane | Classe déterminée (exact/adjacent/non adjacent) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B0 | 25/25 | 0.132 | 0.178 | -0.014 | 0.472 | -0.883 | 20/3/2 | 20/25 | 0.482 | — |
| B1 | 25/25 | 0.125 | 0.162 | -0.001 | 0.478 | 0.392 | 19/4/2 | 20/25 | 0.443 | — |
| B2 | 25/25 | 0.133 | 0.172 | -0.004 | 0.483 | 0.218 | 18/5/2 | 20/25 | 0.380 | — |
| B3 | 25/25 | 0.146 | 0.173 | -0.002 | 0.396 | 0.175 | 20/3/2 | 20/25 | 0.456 | — |
| B4 | 25/25 | 0.098 | 0.117 | -0.002 | 0.311 | 0.655 | 17/6/2 | 20/25 | 0.265 | — |
| P0 | 25/25 | 0.322 | 0.362 | -0.322 | 0.740 | 0.303 | 2/2/21 | 1/25 | 0.120 | 0 (0/0/0) |
| P1 | 25/25 | 0.165 | 0.211 | -0.138 | 0.580 | 0.494 | 14/7/4 | 7/25 | 0.120 | 7 (6/1/0) |
| P2 | 25/25 | 0.163 | 0.216 | -0.138 | 0.640 | 0.433 | 13/8/4 | 6/25 | 0.120 | 7 (6/1/0) |

Distances numériques en mmol/L/s sur les deux échelles non équivalentes. Les classes de référence sous les coupures existantes sont très déséquilibrées : 0/0/2/3/20, donc le simple classement dans la bande supérieure obtient 20/25 exacts pour le centre de B0, sans discernement réel. Le Spearman négatif de la médiane LOAO n'est pas un classement appris : sa valeur change selon le cas retiré; ne pas en déduire une relation physiologique inverse.

- P1 vs B1, meilleure baseline indépendante : gain MAE −31,91 % (−0,03993; IC95 % bootstrap apparié descriptif [−0,08341 ; +0,00738]), 10/25 améliorés. P2 vs B1 : −29,85 % (−0,03736; [−0,08392 ; +0,01311]), 10/25 améliorés. Les deux échouent aux seuils gelés de +10 % et ≥70 % améliorés. IC descriptifs sur erreurs LOAO dépendantes, pas propagation de l'incertitude d'apprentissage, pas de test externe. 
- P1 et P2 : marge native couvre 7/25 (28 %, IC95 % exact descriptif 12,1–49,4 %) et 6/25 (24 %, 9,4–45,1 %) respectivement, largeur médiane 0,12. Échec du repère exploratoire de 80 %. P0 1/25 (4 %, 0,1–20,4 %). Baseline B1 couvre 20/25 (80 %, IC95 % 59,3–93,2 %) mais largeur 0,443 : imprécise et non admise. Aucune borne n'est un intervalle validé pour un athlète.
- Pour chaque P1/P2, 4/25 erreurs ordinales non adjacentes sur les points centraux; la règle conservatrice de plage native rend **18/25 (72 %) indéterminés**. Sur les 7 classes retenues mathématiquement, 6 concordent avec la bande du marqueur et 1 est adjacente; zéro non-adjacente observée, mais IC95 % exact sur 6/7 concordants = 42,1–99,6 %, sélection forte et référence déséquilibrée. **6/25 seulement sont à la fois déterminés et concordants**; même si la règle réduit les erreurs graves observées parmi les décisions rendues, elle ne valide pas les catégories. P0 ne retient aucune classe. 
- P2 modifie le point de 20/25 par rapport à P1 et la classe centrale de 4/25, améliore la discordance absolue de 11/25 et l'aggrave pour 9/25, aucun changement de classe déterminée/indéterminée. Pas de gain utile démontré de CE sous les coefficients actuels. P1 est une transformation déterministe monotone (avec saturation et arrondi) du ratio seul; P2 est une transformation déterministe de ratio + CE. Aucun signal indépendant à compter deux fois dans Compass. Pas de sélection de P2 sur la légère différence de MAE.

Matrices ordinales natives (lignes référence dans l'ordre très faible→très élevée **arithmétique**, colonnes centre, aucun seuil réajusté) :
- P0: `[[0,0,0,0,0],[0,0,0,0,0],[0,0,2,0,0],[0,1,2,0,0],[0,5,15,0,0]]`
- P1: `[[0,0,0,0,0],[0,0,0,0,0],[0,0,0,2,0],[0,0,0,2,1],[0,0,4,4,12]]`
- P2: `[[0,0,0,0,0],[0,0,0,0,0],[0,0,1,1,0],[0,0,1,1,1],[0,1,3,5,11]]`

## Sensibilité endurance (19, préspécifiée)

| Mode | n/N | MAE | RMSE | Biais | Max abs. | Spearman | Exact/adjacent/non adjacent (centre) | Couverture numérique | Largeur médiane | Classe déterminée (exact/adjacent/non adjacent) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| B0 | 19/19 | 0.089 | 0.116 | 0.044 | 0.282 | -0.889 | 14/3/2 | 16/19 | 0.353 | — |
| B1 | 19/19 | 0.092 | 0.108 | -0.001 | 0.235 | -0.121 | 14/3/2 | 16/19 | 0.341 | — |
| B2 | 19/19 | 0.085 | 0.102 | -0.004 | 0.232 | 0.261 | 11/6/2 | 15/19 | 0.316 | — |
| B3 | 19/19 | 0.097 | 0.112 | -0.003 | 0.246 | -0.540 | 13/4/2 | 16/19 | 0.285 | — |
| B4 | 19/19 | 0.097 | 0.117 | -0.002 | 0.266 | -0.060 | 13/4/2 | 16/19 | 0.330 | — |
| P0 | 19/19 | 0.251 | 0.272 | -0.251 | 0.393 | -0.175 | 2/2/15 | 1/19 | 0.120 | 0 (0/0/0) |
| P1 | 19/19 | 0.117 | 0.142 | -0.081 | 0.239 | 0.278 | 9/6/4 | 7/19 | 0.120 | 4 (3/1/0) |
| P2 | 19/19 | 0.116 | 0.145 | -0.084 | 0.275 | 0.353 | 9/6/4 | 6/19 | 0.120 | 4 (3/1/0) |

Meilleure baseline B2 MAE 0,08454. P1 −38,50 % de gain (9/19 améliorés; IC gain absolu [−0,07787; +0,01246]), P2 −36,99 % (8/19; [−0,07652; +0,01489]); pas de succès de sous-groupe. Plage P1/P2 contient respectivement 7/19 et 6/19 références; 4/19 classes déterminées, 3 concordantes chacune, donc 3/19 à la fois déterminés et concordants. 

## Transport de groupe (descriptif; pas de centre indépendant)

Apprentissage endurance n=19 → sprint n=6 : MAE B0 0,282, B1 0,285, B2 0,387, B3 0,342, B4 dépendant 0,215; couvertures respectives 1/6,1/6,0/6,0/6,2/6. P natifs sans apprentissage : P0 0,547, P1 0,317, P2 0,310, avec **0/6 couvertures numériques** chacune, y compris les trois catégories extrêmes retenues chez les sprinteurs (catégorie large ne garantit donc pas proximité quantitative). Direction sprint→endurance : baselines abstiennent 19/19, n apprentissage=6 sous minimum 8; P natifs identiques à leur sous-ensemble endurance car non ajustés. Aucun succès de transport, effectifs réduits et répartition de référence non équilibrée.

## Reproduction et contrôle de l'isolation

Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5, Node 24.24.0. Les données restent en dossier privé non suivi (fichier auteur CC BY, aucun fichier individuel dans la branche). Récupérer le fichier exact depuis la révision indiquée et les quatre blobs natifs de main dans un répertoire privé respectant l'arborescence. 
```sh
python -m py_compile research/historical-physiology/simprorun_native_g_index.py
node --check research/historical-physiology/simprorunNativeCapAdapter.mjs
python research/historical-physiology/simprorun_native_g_index.py /prive/alldata.xlsx /prive/native > /prive/result.json
python research/historical-physiology/simprorun_native_g_index.py /prive/alldata.xlsx /prive/native > /prive/result2.json
cmp /prive/result.json /prive/result2.json
sha256sum /prive/result.json
```
Deux exécutions réelles byte-identiques : SHA256 `bb7ab3e5c40d557b266d2a0b5550249aaf2eeb4009d73d26c16bf17bfc8454a6`. Syntaxe Python/Node OK; mauvaise empreinte source de données rejetée, blob natif modifié rejeté, chemins de calcul natifs contrôlés pour chacun des cas. IPC privé sans identifiants, rapport stdout exclusivement agrégé. Pas de confiance probabiliste déduite des heuristiques. Aucun code stable modifié, aucun accès Nolio, aucune connexion de production.

## Ce que le résultat change pour le coach et la suite

Conserver le calcul natif **comme candidat** G-Index et les catégories possibles, mais **ne pas admettre** les seules voies VMA ou ratio VMA/MLSS (avec/sans CE) comme diagnostic individuel glycolytique. Cela n'établit pas l'invalidité des autres combinaisons natives (sprint 15 s vérifié, puissance CAP, ou vélo) qui n'ont pas pu être confrontées ici. Aucun ajustement d'offset, de marge ou de frontières après ce résultat; aucune VLamax de bilan écrasée. Le meilleur chemin suivant est un essai du chemin natif enrichi par un **vrai sprint 15 s CAP distinct** de la référence lactatée ou un protocole vélo avec puissance et FTP/MAP compatibles plus référence sprint/lactate indépendante, dans un autre centre et sur une population couvrant les bandes; historique strictement antérieur et disponibilité attestée requis pour la démonstration historique. Aucun contact auteur ni acquisition sous licence non satisfaite. Ne pas réutiliser 100 m moyen en 15 s ni recalibrer sur ces mêmes 25.
Aucune zone souhaitable/ambition ne peut être calibrée sur ces 25 cas : pas de série d'ambitions déclarées ni d'épreuve cible correspondant aux distances TFCL, pas de décisions indépendantes ni intervention évaluant le bénéfice de déplacer un profil. Conserver profil et adéquation séparés, sans inventer d'idéal ou d'écart orienté normatif. Avant admission future : concordance de protocole, validation individuelle réservée, répétition, temps/centre indépendant, zones par sport/objectif/ambition contre performances et décisions de coaching réservées (sans double comptage), puis accord séparé de Vince. Pas de fusion, transfert, intégration Compass/Brief, IA/DET, modification Nolio/plans/zones/séances/classement, activation ou déploiement.
