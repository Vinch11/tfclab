# VLamax vélo : prédire la référence du second sprint avec la puissance du premier

18 décembre 2026. **Chez les dix cyclistes réservés à l’évaluation, la puissance relative réduit la MAE de 0,0036 mmol/L/s par rapport à la moyenne d’ajustement.** Le biais atteint +0,172 mmol/L/s. Les dix références se trouvent dans un intervalle de largeur totale 0,865 mmol/L/s. Ces résultats laissent verrouillées l’estimation quantitative à partir de l’historique et les décisions de coaching qui en dépendent.

## Population et chronologie

Harnish, Swensen et King (2023), table A1, CC BY 4.0. Deux visites ordonnées dans la semaine chez 30 cyclistes, 18 hommes et 12 femmes. La puissance moyenne du sprint cycliste standardisé de 15 s en visite 1 est l’unique prédicteur. La cible de visite 2 est le taux calculé à partir du lactate sanguin et du temps alactique estimé selon la puissance. Les dates calendaires individuelles et l’historique libre antérieur restent indisponibles. L’équipement diffère entre sexes. [Article et annexe A1](https://doi.org/10.3390/physiologia3040040) · [Audit de la référence et empreinte du XML](historical-physiology-vlamax-reference-audit-results.md)

Le protocole a été enregistré avant le calcul au commit acf87586f9e0648ec536212363dd8f8ecd1c4b6d. Un découpage déterministe par personne a attribué dix paires à l’ajustement, dix au calibrage de l’intervalle et dix à l’évaluation. Zéro exclusion. Aucun ajustement après lecture des résultats. Les agrégats de persistance sur l’ensemble de la cohorte étaient déjà connus à l’étape 8. L’évaluation reste exploratoire, dans un seul centre. [Protocole](historical-physiology-vlamax-prior-power-protocol.md)

## Erreurs individuelles agrégées chez les dix sujets réservés

| Prédicteur de la référence de visite 2 | MAE | Médiane de l’erreur absolue | RMSE | Biais |
|---|---:|---:|---:|---:|
| Puissance en W/kg de la visite 1 | 0,2041 | 0,1815 | 0,2505 | +0,1719 |
| Moyenne des références d’ajustement | 0,2077 | 0,1829 | 0,2506 | +0,1647 |
| Référence lactate de visite 1 | 0,1450 | 0,1680 | 0,1624 | +0,0266 |

Unité mmol/L/s. Le biais positif indique une surestimation moyenne. La régression ajustée vaut 0,624983 + 0,010739 × puissance moyenne en W/kg. Une entrée d’évaluation sur dix se situe hors de la plage de puissance d’ajustement. La persistance obtient la plus petite erreur moyenne et suppose un premier test avec prélèvement.

L’intervalle conforme nominal à 90 % utilise le maximum des dix erreurs absolues de calibrage. Sa demi-largeur est 0,4324 mmol/L/s. Couverture observée 10/10, intervalle binomial exact descriptif à 95 % de 69,2 % à 100 %. Aucune borne inférieure négative chez ces dix personnes. La fréquence observée reste compatible avec une couverture sensiblement inférieure à la cible.

## Interprétation et reproduction

Les deux critères exploratoires gelés sont atteints sur ce découpage. Le gain de MAE est faible en valeur absolue, sans seuil de pertinence coach établi. La largeur et le biais limitent l’interprétation individuelle. L’évaluation ne porte ni sur le modèle publié de TFCLab, ni sur des séances de terrain libres, ni sur une autre cohorte. Aucun classement de limiteurs, aucune décision de plan ni aucune candidature bêta fondés sur ce résultat.

Depuis `research/historical-physiology`, exécuter `python vlamax_prior_power.py article.xml` sur le XML officiel à empreinte verrouillée. Avec Python, NumPy 2.3.5 et SciPy 1.17.0, les quatre nouveaux tests et les sept tests de transport et d’audit ont réussi via `python -m unittest -v test_vlamax_prior_power test_vlamax_transport test_vlamax_reference_audit`. Tests synthétiques de séparation des personnes, d’ordre des lignes, de refus de paires invalides, de sélection de variables et de bornes de calibrage. Un second calcul avec la bibliothèque standard reproduit les deux MAE principales, la largeur et les dix références couvertes. Le prototype lit une annexe publique locale et renvoie des agrégats. La vérification de l’isolation de l’ensemble de la bêta reste ouverte.

**Prochaine validation.** Reprendre le test de transport Porter → Harnish avec le fichier autorisé et l’empreinte préspécifiée. Chercher séparément une cohorte avec historique préalable daté, mesures appariées, conventions de lactate documentées et séparation des personnes et des centres. Conserver les verrous sur les décisions dépendantes. [Protocole intercentre](historical-physiology-vlamax-transport-protocol.md) · [Registre](historical-physiology-evidence-register.md)
