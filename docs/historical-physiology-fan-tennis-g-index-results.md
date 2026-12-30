# Fan 2025 — evidence temporelle indépendante, tennis (G-Index R&D)
21/12/2026, recherche isolée, **résultat négatif sur l'apport incrémental**. Ni admission G-Index, ni VLamax, ni preuve de coaching. 
- Fan J, Sun K, Liu X, Zhu T, Li Y. PLOS ONE 20(9), e0332705. https://doi.org/10.1371/journal.pone.0332705 — CC BY. S1 Data https://doi.org/10.1371/journal.pone.0332705.s001 ; acquisition officielle https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0332705.s001.
- [Protocole avant acquisition](../research/historical-physiology/fan_tennis_longitudinal_lactate_protocol.md), commit `61c104c12636bcbe8ca92e701ca8443e29f1fbe2` ; [runner et cartographie gelés avant scoring](../research/historical-physiology/fan_tennis_longitudinal_lactate.py), `548babea67958d6ebe0b4097ae82f9cc3de8afcb`.
- Cible : concentration sanguine mesurée 15 s après TEST progressif d'épuisement tennis à huit semaines, mmol/L. Test à arrêt possible sur critère technique, pas un sprint/lactate VLamax, ni taux de production de lactate, ni énergie glycolytique. Entrées terrain préintervention : meilleur sprint navette 20 m de RSA (photocellules; procédure de contrôle de maximalité), niveau HTT indépendant, déclin sur 10 répétitions. Aucune entrée postintervention. HTT n'est ni MAS/VMA ni VO2peak, aucun ASR/APR calculé.
## Admission des lignes
S1 SHA256 `65100daa9e0631bf62eacc22d2e1f036da0487deb80c3b8cf67d31d5c410fb22`. XLSX deux feuilles : Sheet2 statistiques agrégées non utilisées; Sheet1 bloc PRE/POST par ligne, âge individuel et clé numérique. 14 clés distinctes dans chaque bras, réutilisées entre bras; clé composite bloc + numéro justifiée par étude parallèle randomisée, aucune jointure sur biométrie ou ordre entre feuilles. 28/28 adultes et lignes complètes pour les colonnes gelées, **28/30 déclarés** : 2 personnes absentes du fichier individuel (cause non attestée). Deux lignes de résumé par bloc exclues. Libellé de bloc source RSG, tandis que le texte publié parle SIT (ne pas inférer une identité de protocole supplémentaire ; le code maintient RSG/HIIT). Des valeurs Sdec sont des formules avec résultats XLSX enregistrés, pas une mesure indépendante du meilleur sprint. Les profils individuels restent hors Git.
## Évaluation par athlète (LOAO), n=28
MAE et biais en mmol/L; bande empirique nominale 90% par résidus imbriqués LOAO, non garantie de couverture conformelle. IC binomial exact descriptif pour la proportion de couverture, prudence sur dépendance entre plis. Largeur médiane en mmol/L. LAB (non terrain) reporte la lactatémie pré sans ajustement, pas de bande.
| Modèle | MAE | Biais | Dans ±1 | Couverture | Largeur |
|---|---:|---:|---:|---:|---:|
| B0 médiane train | 1,125 | +0,202 | 10/28 | 26/28 | 4,300 |
| B1 meilleur sprint | **0,807** | +0,001 | 20/28 | 26/28 | 3,460 |
| B2 HTT | 0,919 | −0,002 | 15/28 | 26/28 | 3,658 |
| B3 sprint+HTT | 0,847 | +0,012 | 19/28 | 26/28 | 3,391 |
| M1 B3+déclin | 0,888 | +0,018 | 18/28 | 26/28 | 3,492 |
| LAB persistance | 1,264 | +1,249 | 16/28 | — | — |
M1 vs B1 : **+10,06% d'erreur**, amélioration stricte chez **7/28**, 18/28 (64,3%) à ±1 ; 26/28 (92,9%, IC95% 76,5–99,1%) couverts. **4/7 critères exploratoires**, échecs gain, amélioration individuelle et seuil proportion ±1. Même B1 seul n'atteint pas 80% ±1 (20/28). Aucun modèle admis.
## Bras réservé entier (14 train, 14 test dans chaque sens)
| Test | B0 | B1 | B2 | B3 | M1 | M1 vs meilleur | M1 améliorés | ±1 | M1 couverture | Largeur | Critères |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| HIIT | 1,199 | 0,786 | 0,956 | 0,842 | 0,847 | +7,70% | 4/14 | 8/14 | 14/14 | 5,418 | 3/7 |
| RSG | 1,038 | 0,969 | 0,923 | 0,989 | 0,993 | +7,64% | 6/14 | 7/14 | 12/14 | 3,540 | 3/7 |
HIIT M1 biais −0,342, IC95% couverture 76,8–100%; RSG +0,539, IC95% 57,2–98,2%. LAB MAE 1,383 et 1,144 respectivement. Aucune direction ne passe. Bras réservés = intervention différente au sein d'un même essai, non validation par centre ni population. Baseline sélectionnée a posteriori uniquement pour comparaison descriptive la plus exigeante prescrite, sans sélection du candidat selon résultat.
## Reproduction
```sh
# Télécharger le S1 officiel hors Git, vérifier la licence et SHA256 ci-dessus.
python -m py_compile research/historical-physiology/fan_tennis_longitudinal_lactate.py
python research/historical-physiology/fan_tennis_longitudinal_lactate.py /chemin/prive/S1.xlsx > /tmp/fan-aggregate.json
sha256sum /tmp/fan-aggregate.json
```
Deux exécutions identiques octet pour octet, SHA256 `8676faeb221202bf41790b21db37a2cceedc670cc1c6453f641cedabdd82d423`; rejet de /dev/null (empreinte invalide), compilation OK. Python/NumPy/openpyxl/SciPy 1.17.0; aucun ajustement après scores.
## Interprétation et décision
La combinaison de trois observations dans **ce protocole intermittent** ne surpasse pas le meilleur prédicteur mécanique simple. Ne pas généraliser à la CAP linéaire/vélo, ni conclure que le meilleur sprint est un G-Index validé. Lactatémie à 15 s dépend de durée, production, transport, clairance, intensité, et arrêt technique; il ne s'agit pas d'une référence glycolytique suffisante pour l'admission demandée par Vince. Pas de test-retest hors intervention, de validation externe, de mesure énergétique indépendante, d'historique libre, d'avis coach indépendant, de preuve de décision utile. Pas de nouvelle classification, de score 0–100, de recommandation ou de demande automatique de testing. L'historique existant demeure prioritaire; les autres facteurs TFCL 2.1 restent intacts. Recherche suivante **sur CAP/vélo en priorité**, adultés appariés avec vraie ancre aérobie de même sport et référence énergétique indépendante, effort antérieur vérifié; ne pas relancer ce fichier ni les études déjà négatives. Maintenir G-Index (fonction diagnostique VLamax seulement) non admis, VLamax documentée distincte; pas de modification des projections HTML/React, stable, classement, IA/DET, zones, plans, Nolio, transfert, fusion, activation ou déploiement. 
