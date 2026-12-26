# Étape 48 — Le chrono sur 100 m améliore-t-il un bilan lactate antérieur ?

**Critère primaire non atteint.** Chez 16 coureurs de compétition, ajouter la vitesse sur 100 m au bilan lactate du même jour a réduit l’erreur absolue chez 10 personnes et l’a augmentée chez 6 par rapport à la régression fondée sur le bilan seul. Les six aggravations ont suffi à faire légèrement monter l’erreur absolue moyenne. À 48 heures, le report exact du bilan antérieur a la plus petite erreur moyenne des trois stratégies.

## Protocole et résultats

L’analyse utilise les données de Quittmann, Abel, Appelhans et Strüder (Mendeley Data V1, CC BY 4.0, 2019). Le taux de référence est calculé à partir du lactate sanguin au sprint de T3. Les seules entrées sont antérieures, au sprint de T2. Le chronométrage par cellules aux deux visites crée une dépendance de méthode. Chaque ajustement exclut le coureur évalué. Les 16 sujets ont été admis et les 64 ajustements étaient de rang complet (16 plis, deux régressions, deux conventions). Les travaux précédents sur cette cohorte étaient connus avant le gel. [Données](https://doi.org/10.17632/ftrbvh82f6.1) · [Étude primaire](https://pubmed.ncbi.nlm.nih.gov/31477377/) · [Protocole avant analyse](https://github.com/Vinch11/tfclab/blob/69cf441e85e199685700ca3b7d0caf0c0e7d00eb/docs/historical-physiology-running-conditional-speed-protocol.md)

| Convention et prédicteur T2 | MAE | RMSE | Biais | Couverture observée de l’intervalle à 90 % | Largeur médiane |
|---|---:|---:|---:|---:|---:|
| Interpolation, report exact | 0,03875 | 0,05000 | +0,01375 | — | — |
| Interpolation, régression lactate | 0,04357 | 0,05529 | +0,00257 | 14/16 | 0,19560 |
| Interpolation, régression lactate + vitesse | 0,04369 | 0,05721 | +0,00293 | 14/16 | 0,20646 |
| Convention tpmax_35, report exact | 0,05613 | 0,07764 | +0,01551 | — | — |
| Convention tpmax_35, régression lactate | 0,06412 | 0,08402 | +0,00297 | 14/16 | 0,29876 |
| Convention tpmax_35, régression lactate + vitesse | 0,06322 | 0,08485 | +0,00267 | 14/16 | 0,31846 |

Erreurs et largeurs exprimées en mmol/L/s. Un biais positif indique une surestimation. Pour la convention alternative, ajouter la vitesse réduit l’erreur chez neuf coureurs et l’augmente chez sept. La MAE diminue face à la régression à une variable, mais la RMSE augmente et le report exact garde l’avantage. Dans les deux conventions, l’intervalle médian s’élargit avec le chrono. Les 14/16 sont des observations de couverture interne sur des plis qui se recouvrent. La calibration de ces intervalles dans un autre centre reste inconnue.

## Reproduction et portée

Avec NumPy 2.3.5, SciPy 1.17.0 et openpyxl 3.1.5, exécuter `python research/historical-physiology/running_conditional_speed.py /chemin/Supplement_R1.xlsx`. Le lecteur commun exige l’empreinte SHA-256 `bafce7a588750a5f0ce89ae4205455cf61b41ef0d8d354addbd2fe84d037ca7f`. Sur le premier pli de chaque modèle et convention, le calcul indépendant par projection QR et suppression du résidu reproduit la prédiction et les deux bornes à 10⁻¹⁰ près. Modifier la seule cible réservée laisse les trois sorties identiques. [Script de reproduction](../research/historical-physiology/running_conditional_speed.py)

Le résultat concerne deux sprints protocolés à 48 h dans un même centre. Le report exact suppose déjà un bilan sanguin. Ce test ne valide aucune estimation à partir d’un historique libre sans lactate, ni la version publiée de TFCL, ni une décision de coaching. La prochaine validation exige une cohorte distincte comprenant des entrées historiques réellement disponibles avant le test de référence. Une nouvelle sélection de variables sur ces 16 mêmes personnes ne constituerait pas cette confirmation.
