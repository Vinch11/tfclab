# Étape 82 — comparaison individuelle de tests CAP sur tapis non motorisé (20/12/2026)

**Résultat négatif utile pour refuser une substitution de protocole.** Dans la population examinée, EP 3 min n'est pas interchangeable avec CP issue de trois efforts indépendants : 0/8 dans la marge exploratoire ±0,15 W/kg, erreur moyenne absolue 1,886 W/kg, même la moyenne LOO fait mieux (1,678). Le VO2peak *mesuré par gaz* pendant AO3 n'est pas interchangeable au niveau individuel avec celui de la rampe dans la marge choisie (5/8 dans ±5); aucune estimation VO2 historique testée. WEP ne remplace pas W'. Aucun rang/zone/test prescrit.

## Provenance et méthode
- [Article Sousa et al. 2022](https://doi.org/10.1371/journal.pone.0266012), [correction 2026](https://doi.org/10.1371/journal.pone.0356340), [supplément corrigé XLSX](https://doi.org/10.1371/journal.pone.0356340.s001), CC BY (auteurs crédités). Téléchargement officiel PLOS réussi ; empreinte SHA256 `e95871d0dc9bb8c357126827426824383ac06c794192eeb1831bdced1e6eb2bf`. Ne pas utiliser l'ancien supplément : la correction concerne une valeur VO2 de vérification individuelle et ses analyses.
- [Gel préalable](historical-physiology-tethered-running-protocol.md) commit 98722bae71db9772593a826be4cce00f4d5b3ed2. Résultats agrégés du papier connus au gel, critères propres définis avant lecture individuelle. Aucun ajustement. Schéma attendu vérifié : 9 lignes appariées phase 1, 8 phase 2, identifiants alignés sans doublon par phase ; 17 hommes récréatifs d'un seul centre. Les deux phases n'ont pas été combinées. Le supplément fournit les valeurs dérivées par protocole, pas les séries brutes nécessaires pour réajuster CP.
- [Runner](../research/historical-physiology/tetheredRunningPairs.py), commit b4b27d89383db22234eee5040856a282d5cac8ae. Entrée locale seulement ; Python 3.12.16 / openpyxl 3.1.5 / scipy 1.17.0. Commande `python research/historical-physiology/tetheredRunningPairs.py /chemin/prive/source.xlsx` ; deux exécutions identiques octet pour octet et compilation Python réussie. Aucune ligne individuelle dans le rapport ou le code, aucune donnée Nolio. 

## Résultats agrégés
MAE, RMSE, biais (alternative − référence), limites d'accord descriptives et erreur individuelle maximale dans l'unité de la cible : W/kg EP/CP, J/kg WEP/W', mL/kg/min VO2peak. Marges de tri fixées dans le protocole. IC95 % exact de la proportion dans marge ; **ce n'est pas la couverture d'un intervalle prédictif**. Baseline moyenne référence LOO sur autres sujets (comparateur interne, pas historique). Critères de tri, non admission, cinq par contraste.

| Contraste | Paires | MAE | RMSE | Biais | Limites d'accord | Erreur max | Dans marge (IC95 %) | MAE LOO | Tri |
|---|---:|---:|---:|---:|---|---:|---|---:|---:|
| CP2_CP1_shared | 8/8 | 0,165 | 0,244 | 0,066 | -0,426 à 0,558 | 0,568 | 5/8 (24.5–91.5 %) | 1,678 | 3/5 |
| EP_CP1 | 8/8 | 1,886 | 2,097 | 1,258 | -2,256 à 4,773 | 3,043 | 0/8 (0.0–36.9 %) | 1,678 | 1/5 |
| EP_CP2 | 8/8 | 1,827 | 2,053 | 1,192 | -2,310 à 4,695 | 3,104 | 0/8 (0.0–36.9 %) | 1,686 | 1/5 |
| VO2_AO3_INC | 8/8 | 4,646 | 5,420 | 1,788 | -8,933 à 12,509 | 8,576 | 5/8 (24.5–91.5 %) | 9,242 | 4/5 |
| VO2_AO3_VB | 8/8 | 5,196 | 6,306 | -2,883 | -14,634 à 8,868 | 10,646 | 4/8 (15.7–84.3 %) | 10,422 | 2/5 |
| VO2_VB_INC | 8/8 | 5,392 | 7,289 | 4,671 | -7,052 à 16,395 | 14,856 | 6/8 (34.9–96.8 %) | 9,242 | 2/5 |
| WEP_W1 | 8/8 | 268,093 | 319,212 | -149,313 | -740,484 à 441,858 | 511,430 | 2/8 (3.2–65.1 %) | 284,464 | 2/5 |
| WEP_W2 | 8/8 | 219,699 | 265,085 | -98,074 | -614,101 à 417,953 | 477,550 | 2/8 (3.2–65.1 %) | 254,682 | 2/5 |
| repeat_EP | 9/9 | 0,841 | 1,169 | -0,197 | -2,593 à 2,198 | 2,840 | 2/9 (2.8–60.0 %) | 2,305 | 2/5 |
| repeat_WEP | 9/9 | 86,713 | 91,889 | 27,971 | -153,991 à 209,933 | 137,268 | 1/9 (0.3–48.2 %) | 114,363 | 2/5 |
| Répétition VO2peak phase 1 | 0/9 | — | — | — | — | — | — | — | non fourni |

La CP2/CP1 partage les efforts et ne constitue pas un second contrôle indépendant. Phase 1, deuxième AO3 moins première ; phase 2, AO3 postérieur à la rampe et à trois essais CWR. Le test de vérification gazeuse est aussi l'effort CWR le plus intense ; éviter le double comptage. Aucune comparaison ne passe 5/5 critères, y compris les comparaisons gazeuses. Le faible effectif ne permet pas une validation externe ni une borne inférieure de précision suffisante; pas de couverture probabiliste.

## Effet sur le parcours coach
EP n'est ni CP ni CS ; WEP n'est pas W' ni VLamax ; les deux valeurs gazeuses restent des mesures protocolées de VO2peak et non une prédiction sans gaz. Étiquette du protocole et de la méthode obligatoire ; aucune substitution, aucun ajout au classement, ni prescription. Aucun changement de code Compass, Brief, IA/DET, Nolio ou stable. Ce résultat ne vaut que pour la CAP tethered, pas vélo, pas le test TFCL 6 min, ni CAP terrain au capteur de puissance. 
La prochaine preuve prioritaire reste le sprint/lactate individuel compatible et historique antérieur apparié, ou une source ouverte de mesure pré/post indépendante applicable directement au modèle publié. Les deux revues humaines demeurent indisponibles ; aucune sortie scellée ouverte.