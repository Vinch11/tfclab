# Étape 5 — Résolution individuelle de deux tests de puissance critique à vélo
17 décembre 2026. **Recherche sur la répétabilité. Les deux critères de résolution échouent.** Aucun coefficient de production proposé.

Protocole figé dans `cebd8fca11ada598b5af210e1bc5f1a6a10ba8d0` avant accès aux résultats. Réanalyse du supplément S1 de Triska, Karsten, Heidegger, Koller-Zeisler, Prinz, Nimmerichter et Tschan (2017), PLOS ONE, [article, licence Creative Commons Attribution et disponibilité des données](https://doi.org/10.1371/journal.pone.0189776), [S1](https://doi.org/10.1371/journal.pone.0189776.s001). Téléchargement effectif le 17/12/2026. SHA-256 du XLSX : `734745bf2602201dc2c2e2894ac2ccdab1d5bc1550acec2fc048ca5e706059de`. Seuls les résultats agrégés sont conservés dans le dépôt.

## Comparaison prévue
Dix triathlètes masculins entraînés, une série de familiarisation exclue, deux déterminations ultérieures sur ergomètre. Chaque détermination utilise trois efforts maximaux de 12, 7 et 3 minutes. Étude réalisée sur trois semaines. S1 fournit les estimations de CP et W′ déjà ajustées par les auteurs. Comparaison intra-athlète Test II moins Test I, sur les mêmes lignes. Colonnes D/F en W, E/G en J convertis en kJ ; exclusion des colonnes d'erreur standard. Vérification d'échelle : moyennes I puis II de 301,9 et 303,7 W, et de 14,575 et 14,710 kJ. Les dates individuelles ne figurent pas dans S1. Aucun réajustement des courbes à partir des puissances brutes.

| Paramètre | Paires | Écart moyen signé | Écart absolu moyen | SD des écarts | Limites descriptives à 95 % | Dans la marge préfixée |
|---|---:|---:|---:|---:|---:|---:|
| CP (W) | 10 | +1,80 | 7,40 | 11,45 | −20,64 à +24,24 | 7/10 dans ±10 W |
| W′ (kJ) | 10 | +0,135 | 0,842 | 1,276 | −2,366 à +2,635 | 8/10 dans ±2 kJ |

Aucune paire manquante. Les deux paramètres passent le seuil de faisabilité (8 paires). Les limites dépassent les marges dans les deux sens pour les deux paramètres. Un petit biais de groupe coexiste ici avec des variations individuelles supérieures aux marges. La proportion dans la marge est empirique sur ces dix paires. Aucune couverture d'intervalle de prédiction n'a été validée sur un nouvel athlète ou un autre centre. Les deux mesures ont leur propre erreur ; l'écart ne mesure pas une erreur contre une vérité indépendante. L'échantillon étroit et un seul protocole empêchent d'adopter ces bornes comme règle TFCL universelle.

**Conséquence de recherche.** Une variation isolée de 10 W ou 2 kJ ne suffit pas à modifier une priorité sur la foi de cette source. Maintenir le testing comparable et la revue coach, notamment sans historique. Aucun seuil d'admission DQI dérivé ici. Ces essais n'établissent ni TTE au seuil, ni MLSS, ni VLamax, ni validité des priorités. Aucune écriture Nolio, intégration ou activation.

**Reproduction.** Depuis `research/historical-physiology`, exécuter `python cp_repeatability.py /chemin/S1.xlsx` et `python -m unittest -v test_cp_repeatability`. Quatre tests synthétiques passés : signe et conversion, égalité à la marge, effectif et données manquantes, dispersion malgré biais nul et entrées invalides. Ces tests vérifient le calcul. La suite produit complète n'a pas été exécutée.

**Prochaine étape.** Préenregistrer un échantillon licencié GoldenCheetah et une séparation par athlète et période avant extraction. Étudier la sensibilité de CP aux efforts réellement disponibles, en distinguant baisse de performance et absence d'effort maximal documenté. Chercher ensuite une réplication avec essais standardisés dans un autre centre. Ne pas utiliser les bornes du présent petit groupe comme vérité terrain.