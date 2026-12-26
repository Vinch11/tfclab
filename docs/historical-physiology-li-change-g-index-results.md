# G-Index : variation individuelle du sprint et lactatémie submaximale — Li 2019, analyse secondaire
22/12/2026, Bruxelles. **Non admis.** La question est uniquement le remplacement éventuel de la fonction diagnostique de VLamax, pas d'un autre facteur. Cette passe apporte une mesure de suivi, distincte du précédent essai de prédiction temporelle, mais utilise la **même cohorte** (et une cible partiellement déjà vue dans l'analyse précédente) ; elle n'apporte donc pas une validation externe supplémentaire.

## Protocole et reproductibilité
- Li et al., Chine, DOI [10.7717/peerj.6787](https://doi.org/10.7717/peerj.6787), CC BY. [Première analyse temporelle](historical-physiology-li-lee-g-index-results.md). Réutilisation locale de S1, SHA256 e8492908eb48fc45b2d3bbd5103a4903424c9b0ac9e82ddb4bb2cafb88dadd99 ; aucun téléchargement ni nouvelle donnée privée. 28/28 adultes entraînés complets, 10 CPX, 9 HRT, 9 CON. Clés groupe/numéro contrôlées dans 3 feuilles.
- [Gel](../research/historical-physiology/li_change_lactate_protocol.md) commit 4d6eb5f1b18b8dad385c88721990d95e016a396c avant différences et scores ; [runner](../research/historical-physiology/li_change_lactate.py) af64b057e12ec621e3ad93c2ae890ef01d72d69d avant exécution. Dépend du runner précédent li_lee_lactate_qc.py (74867db7). Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5.
- Cible = différence post−pré BLa capillaire à 16 km/h après 8 semaines, pas débit glycolytique, VLamax ni seuil. Entrées variations log relatives (100 log ratio) de vitesse moyenne 5km, VO₂max mesuré, vitesse moyenne 50m; toutes entre deux visites. **Ce n'est pas une prédiction antérieure** : entrées POST utilisées seulement pour décrire le suivi. Aucune classification G, pas de MSS/VMA/ASR, pas de décision coach.
- Baselines B0 médiane train, B1 variation 5km, B2 variation VO₂max, B3 les deux, LAB0 variation zéro. M1 les deux + variation 50m. Ridge standardisation train seulement lambda=1. LOAO puis bras réservé complètement, mêmes cas. Intervalles exploratoires résidus nested LOAO 90% ; largeur totale. Critères 7/7 inchangés (échelle mmol/L) explicités dans gel. Pas de réglage après analyse.
- Commandes hors production (chemin S1 privé) :
```sh
python -m py_compile research/historical-physiology/li_change_lactate.py
python research/historical-physiology/li_change_lactate.py --li /chemin/prive/s1.xlsx > /chemin/prive/change1.json
python research/historical-physiology/li_change_lactate.py --li /chemin/prive/s1.xlsx > /chemin/prive/change2.json
cmp /chemin/prive/change1.json /chemin/prive/change2.json
sha256sum /chemin/prive/change1.json
```
Deux sorties identiques (SHA256 839e1eb5eb0d763402f26981af8ecf9979141989db68f1e101dc6f1927dab7fe), compilation réussie ; mauvais classeur rejeté pour empreinte. Seuls agrégats ci-dessous ; pas de lignes individuelles.

## Résultat agrégé
| Split | n | B0 MAE | B1 | B2 | B3 | LAB0 | M1 | Gain vs meilleur standard | Amélioration stricte | 7 critères |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| LOAO | 28 | 0,531 | 0,576 | 0,578 | 0,595 | 0,780 | 0,622 | −17,05 % | 11/28 | 5 |
| CON réservé | 9 | 0,604 | 0,616 | 0,638 | 0,647 | 0,730 | 0,708 | −17,21 % | 4/9 | 4 |
| CPX réservé | 10 | 0,739 | 0,674 | 0,781 | 0,646 | 1,116 | 0,674 | −4,35 % | 5/10 | 3 |
| HRT réservé | 9 | 0,441 | 0,477 | 0,425 | 0,506 | 0,458 | 0,489 | −14,97 % | 3/9 | 5 |

| Split M1 | Biais mmol/L | RMSE | à ±1 mmol/L | Couverture (IC95% exact) | Largeur médiane mmol/L |
|---|---:|---:|---:|---|---:|
| LOAO | +0,015 | 0,785 | 23/28 | 27/28 (81,65–99,91 %) | 2,472 |
| CON | −0,136 | 0,773 | 7/9 | 9/9 (66,37–100 %) | 2,520 |
| CPX | +0,658 | 0,947 | 7/10 | 9/10 (55,50–99,75 %) | 2,779 |
| HRT | −0,402 | 0,612 | 8/9 | 9/9 (66,37–100 %) | 2,622 |

**0/4 splits** atteignent un gain de 15% vs meilleur standard. Dans chaque split le candidat dégrade l'erreur par rapport au meilleur comparateur. La couverture seule ne compense pas cet échec, et les IC larges rappellent la taille réduite. Dans le groupe CON (n=9), changements absolus médian / P90 : vitesse 50m 1,506 / 3,123 log-%, vitesse 5km 0,421 / 2,752 log-%, VO₂max 1,026 / 7,058 log-%, BLa16 0,790 / 1,040 mmol/L. Ce n'est pas un test-retest identique (huit semaines avec entraînement), ni une erreur de mesure pure ni une norme. Ne pas interpréter une variation de quelques pourcents en profil glycolytique modifié.

## Acquisitions arrêtées avant évaluation
Deux pistes avaient été gelées pour de nouvelles questions distinctes, mais le contrôle de doublon par nom plutôt que DOI a été fait trop tard : les sources elles-mêmes étaient **déjà dans le registre**, dont étape 82 et dossier sprint long. Nous n'avons recalculé aucun score de ces études, ni assoupli l'âge. Ne pas les réacquérir une nouvelle fois.
- Sousa 2022/correction 2026 [10.1371/journal.pone.0356340](https://doi.org/10.1371/journal.pone.0356340), CC BY, PMC13485059.1. [Gel ratio WEP/EP vs W′/CP](../research/historical-physiology/sousa2022_reserve_agreement_protocol.md) 786c0dd2 ; fichier S1 corrigé MD5 18f38beb7d8ea59b77c262d8ae1e2372, SHA256 e95871d0dc9bb8c357126827426824383ac06c794192eeb1831bdced1e6eb2bf. 9 paires AO3/AO30, 8 CP/AO3 structurelles; âge non attesté selon le gel de cette nouvelle analyse. **0 paire admissible selon ce gel**, aucun fit, aucun score supplémentaire. Cela ne remplace ni ne réévalue les résultats mécaniques exploratoires antérieurs.
- Skalenius 2019 [10.1371/journal.pone.0217856](https://doi.org/10.1371/journal.pone.0217856), CC BY, PMC6544373.1. [Gel 300m/PB vers lactate futur](../research/historical-physiology/skalenius_temporal_lactate_protocol.md) 2f0b7b32 ; S1 MD5 9eb89d9aeeeb57e7145bd34dd4ae6998, SHA256 f83f5392e186de1442e6ebd2de93189bc75255c91ef3bf9442a44e61ef220849. 23 clés, champs âge et PB absents sur toutes les lignes, 17 paires chrono/BLa connues du rapport précédent. ETT vélo et non ancre CAP. **0 paire admissible**, pas de fit. Ne pas dériver âge à partir d'un numéro ni apparier PB implicites.
- Iaia 2015 DOI 10.1371/journal.pone.0138096 : 13 joueurs, recrutement jeune (adultes non attestés par moyenne), résultats principalement agrégés dans article. Pas de nouvel appariement licite attesté ; pas d'extraction de figures.
- Rodriguez-Muñoz 2024 DOI 10.1080/15502783.2024.2433740 : adultes non entraînés et HIIT/effort modéré vélo réglé par FC, pas sprints maximaux ni ancre aérobie maximale mesurée ; non pertinent pour G-Index, aucun fichier individuel acquis.

## Ce qui change pour le coach / périmètre
Une seconde hypothèse, celle de la **réponse individuelle au changement** dans Li (et non celle déjà évaluée de prédiction future), ne justifie pas le proxy de suivi par 50m. Résultat négatif circonscrit à la cohorte, au protocole et à la lactatémie submaximale, pas à l'ensemble des indices ou à la glycolyse. Pas d'augmentation de n de validation, pas d'évaluation individuelle sur historique libre, ni de retest à protocole identique, centre indépendant ou avis coach. G-Index reste non admis, VLamax mesurée compatible reste distincte, autres facteurs TFCL 2.1 inchangés. Ne pas imposer de test sur la seule base de ce résultat. 
Prochaine voie : ne pas refaire Li, Sousa ou Skalenius ; crible croisé DOI **et** titre/surnom/dataset avant téléchargement ; véritable cohorte indépendante de CAP/vélo endurance avec sprint maximal, ancre aérobie indépendante, et référence glycolytique spécifique séparée, âge et chronologie attestés, puis avis coach aveugle. Maintenir candidature non admise et tous les verrous. Aucune modification du stable, classement, présentation, Brief externe/IA/DET, zones, plans, Nolio, transfert, contact, fusion, activation ou déploiement.
