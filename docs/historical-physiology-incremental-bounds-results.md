# Étape 43 — La relation avec la vitesse marathon peut-elle déjà être expliquée par la vitesse à frais ?

**Oui, les deux corrélations marginales publiées sont compatibles avec un gain nul.** Elles sont aussi compatibles avec un gain positif. Les données résumées ne permettent donc pas d’attribuer un poids individuel à la durabilité en plus de la vitesse au seuil déjà présente dans Compass. [Gel avant calcul](historical-physiology-incremental-bounds-protocol.md) · [Étude et deux valeurs divergentes du coefficient à frais](https://pmc.ncbi.nlm.nih.gov/articles/PMC12547624/)

Posons X = vitesse au seuil à frais, D = variation relative de cette vitesse après charge et Y = vitesse marathon. Pour les deux lectures de a = corr(X,Y), fixer b = corr(D,Y) à 0,680. La corrélation manquante ρ = corr(X,D) détermine le gain de R² d’une régression linéaire en échantillon avec constante : ΔR² = (b−aρ)²/(1−ρ²). Une matrice admissible impose |ρ−ab| ≤ √[(1−a²)(1−b²)]. Dans les deux cas, ρ = b/a est admissible, ce qui donne zéro gain. Une seconde matrice témoin à ρ = ab donne un gain positif sans changer les corrélations publiées.

| Source du coefficient à frais | ρ pour un gain nul | Autre ρ possible et gain (points de R²) | Intervalle total du gain en points de R² |
|---|---:|---|---:|
| Tableau 2, a = 0,937 | 0,72572 | 0,63716 ; +1,16 point | 0 à 12,20 |
| Texte, a = 0,973 | 0,69887 | 0,66164 ; +0,23 point | 0 à 5,33 |

Un point désigne 0,01 de R². Les extrémités supérieures sont des cas limites mathématiques à prédiction parfaite en échantillon. Compte tenu de l’arrondi, le maximum théorique varie entre 12,11 et 12,30 points pour le tableau et entre 5,23 et 5,42 points pour le texte. La borne inférieure reste zéro dans les deux cas. Ces témoins utilisent seulement les deux corrélations ; ils ne reconstituent pas les 18 athlètes. Le lien algébrique de D avec X, le biais de sélection et les trois bilans postérieurs au marathon rendent d’autant plus nécessaire le rejeu sur des observations antérieures et réservées.

**Reproduction.** `python -B research/historical-physiology/running_incremental_bounds.py` vérifie le témoin de gain nul et les deux extrémités théoriques pour les deux lectures, au centre et aux bornes d’arrondi des deux coefficients. [Calcul isolé](../research/historical-physiology/running_incremental_bounds.py) · [Contrôle des sources et du TTE](historical-physiology-running-durability-pair-results.md)

**Décision pour le dossier.** L’étude étaye la mesure de la dégradation de la vitesse au seuil dans ce protocole. Elle laisse ouvert son apport prédictif individuel, seul ou associé au TTE. L’accord sur les priorités et les plans reste à mesurer contre une appréciation indépendante datée.
