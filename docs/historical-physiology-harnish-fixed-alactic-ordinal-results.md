# G-Index vélo — répétabilité des classes et convention alactique fixe (26/12/2026)

**Résultat négatif sur une dépendance de référence, pas une validation du modèle natif.** Réutilisation de la même cohorte Harnish 2023, aucune nouvelle personne ni donnée Nolio. Protocole [gelé](../research/historical-physiology/harnish_fixed_alactic_ordinal_protocol.md) commit 756b90306d99e639ef1978194ed44e3cc7881665, [runner gelé](../research/historical-physiology/harnish_fixed_alactic_ordinal.py) commit 741f0b721b6b847457aa94290cd0bfc9a71aebf2, tous deux antérieurs au calcul.

## Source et hypothèse

Harnish et al., *Reliability of the 15-s Maximal Lactate Accumulation Rate (VLamax) Test for Cycling*, Physiologia 2023, [DOI](https://doi.org/10.3390/physiologia3040040), [Table A1 officielle HTML](https://www.mdpi.com/2673-9488/3/4/40#app1-physiologia-03-00040), CC BY 4.0. 60 lignes, 30 adultes appariés (18 hommes cyclistes, 12 femmes entraînées dont non cyclistes), deux sprints 15 s. Même table déjà acquise, empreinte identique; aucune exclusion après contrôle des paires et reconstruction du taux dans la précision définie. Meixner 2024 [DOI](https://doi.org/10.14814/phy2.16086) sert uniquement de provenance du choix a priori 3,5 s; aucune donnée individuelle Meixner utilisée, aucun contact. La comparaison antérieure durée entière 15 s, et l'audit ordinal Harnish publié, ne testaient pas cette convention fixe avec seuils de classes et maintien de l'incertitude.

H = taux sanguin publié avec délai alactique individualisé; F = (lactate pic − pré)/11,5. Deux définitions opérationnelles, aucune mesure directe du flux glycolytique. Les quatre bandes numériques historiques vélo (coupures 0,35/0,55/0,75, stable 6921987f) sont des conventions non validées. Aucun cinquième seuil créé. Pas de comparaison avec un vrai G-Index individuel estimé de l'historique (FTP/P5 et chronologie non disponibles). Le résultat ci-dessous porte sur la stabilité de la référence candidate et non l'erreur d'une prédiction. 

## Résultats agrégés appariés n=30 (visite 2 moins visite 1)

| Mesure | H publié | F fixe |
|---|---:|---:|
| MAE répétition (mmol/L/s) | 0,16153 | 0,13768 |
| RMSE | 0,19000 | 0,16760 |
| Biais | −0,03807 | −0,03971 |
| Max erreur absolue | 0,48600 | 0,29565 |
| MAE normalisée sur moyenne des taux | 24,71 % | 22,47 % |
| Couverture heuristique ±0,06 | 3/30 | 10/30 |
| IC95 Wilson couverture | 3,5–25,6 % | 19,2–51,2 % |
| Classe exacte | 14/30 | 14/30 |
| IC95 classe exacte | 30,2–63,9 % | 30,2–63,9 % |
| Adjacente | 14/30 | 15/30 |
| Non adjacente | 2/30 | 1/30 |
| IC95 non adjacente | 1,8–21,3 % | 0,6–16,7 % |
| MAE ordinale | 0,600 | 0,567 |
| Première visite ±0,06 dans une seule bande | 17/30 | 16/30 |
| Exacte parmi les conservées | 9/17 | 9/16 |
| Répétition exacte certifiée à l'arrondi | 13/30 | 13/30 |

Gain relatif de MAE **14,77 %**, 21/30 strictement améliorés (70 %), 1 égalité; gain absolu 0,02385 mmol/L/s, IC bootstrap apparié 95 % [0,00246; 0,04548] (2000 rééchantillonnages, seed 595). L'effet relatif est moindre après normalisation, qui ne constitue pas une preuve d'équivalence des échelles. Au seuil préfixé : gain et proportion améliorés passent; non-adjacent 3,33 % passe ponctuellement (IC large), classe exacte 46,67 % échoue à 80 %, couverture 33,33 % échoue à 80 %. **Conjonction exploratoire échouée.** L'abstention heuristique retire 14/30 avec seulement 9/16 classes restantes reproduites. La largeur 0,12 est une convention de sensibilité, ni intervalle calibré ni couverture externe. 

Matrices visite1 (lignes) → visite2 (colonnes), bandes croissantes:
- H: [[0,0,1,0],[2,4,1,0],[1,6,3,3],[0,0,2,7]].
- F: [[0,1,0,0],[3,4,1,0],[1,5,5,3],[0,0,2,5]].
- Distribution visite1 H 1/7/13/9, F 1/8/14/7; visite2 H 3/10/7/10, F 4/10/8/8.
- 10/30 exacts avec les deux conventions, 4 uniquement H, 4 uniquement F, 12 aucune.
- Dissociation nominale entre H et F : 7/30 visite1, 8/30 visite2; respectivement 7/30 et 7/30 certainement dissociées même aux arrondis sources. Ambiguïté d'arrondi H 1 puis 0, F 0 puis 3.

## Reproduction et conséquences

Extraire uniquement les 60 lignes A1 à partir du HTML officiel avec leurs préfixes L342–L401, séparateurs pipe, LF final. SHA256 fichier `ead57eee77c02665cbb662050be07ff737576b61f7f5efe4c6477dcb6e805a78`. Exécuter `python research/historical-physiology/harnish_fixed_alactic_ordinal.py /chemin/local/A1.txt`. Deux sorties JSON identiques SHA256 `1af3bdb77774e9e8bda023fe26b302918d73d1eee55c32fecc7c0d0dc61f565f`. Compilation Python réussie; source modifiée rejetée avec code non nul, stdout vide. Pas de données individuelles dans Git ni de publication de données. Le fichier temporaire source a été supprimé. 

La convention fixe réduit l'erreur de répétition numérique mais ne résout pas la stabilité ordinale: aucune base pour déduire une classe glycolytique certaine ou une cible souhaitable. Les seuils ont été appliqués tels quels et non ajustés. La cohorte, le protocole et les échelles sont limités; pas de test longitudinal de l'estimateur natif, de réplique externe, de mesure indépendante de flux, de performance réservée ou de revue coach. Ne pas adopter 3,5 s ni prescrire un nouveau test sur cette base. Prochaine action conditionnelle: obtenir des paires ouvertes avec entrées natives vélo (FTP et 5s vérifiés, provenance/version et antériorité) ou CAP compatibles et référence répétée distincte; conserver toute référence de bilan spécifique au protocole. Pour objectif/ambition, performances ultérieures réservées et revue indépendante restent indispensables. Aucune classe physiologique, plage ou verdict validé. Aucun changement de production, Nolio, classement, zones, plans/séances, fusion, activation ou déploiement.
