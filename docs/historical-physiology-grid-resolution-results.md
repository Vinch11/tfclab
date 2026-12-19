# Étapes 40 et 41 — Une courbe de puissance peut-elle départager deux interprétations de VLamax ?

**Sur l’exemple calculé à 0,38 mmol/L/s, les quatre records simulés valent 589, 473, 330 et 308 W.** Avec la tolérance de 2 % déjà utilisée par le modèle, un profil à 0,36 et un autre à 0,40 sont tous deux compatibles avec cette courbe. Pour une décision qui dépend du côté du repère, le résultat est indéterminé même quand l’ajustement des watts est parfait. Il s’agit d’un contrôle de résolution du modèle ; l’erreur physiologique individuelle sur historique libre reste inconnue.

## 40. Rejeu du calcul effectivement publié

Le [protocole figé](historical-physiology-grid-resolution-protocol.md) réserve deux jeux de durées et fixe le poids à 75 kg et la VO₂max de bilan à 60 ml/kg/min. Les 22 fichiers TypeScript d’entrée des deux bundles ont été comparés octet par octet à la révision [0a680766](https://github.com/Vinch11/tfclab/blob/0a6807661746c5e683b29ade2ce43987c4c84688/src/lib/lab/nolioCalibration.ts). Le prototype appelle directement le générateur et l’ajustement de cette révision. Un contrôle séparé énumère 37 × 76 profils candidats par jeu de durées et compare les watts entiers. Ce contrôle partage le générateur du produit.

| Vérification | Quatre durées | Neuf durées |
|---|---:|---:|
| Profils reconstruits exactement en watts | 76/76 | 76/76 |
| Plage à 2 % comprenant des valeurs strictement des deux côtés de 0,38 | 3/76 | 3/76 |
| Courbes strictement identiques en watts comprenant des profils des deux côtés | 0/76 | 0/76 |
| Désaccords entre les extrémités de plage du produit et le recomptage | 0 | 0 |

Les trois profils ambigus sont ceux générés à 0,37, 0,38 et 0,39. Pour la courbe à 0,38, les deux témoins donnent respectivement 580/470/335/313 W (VO₂ 60,5 ; VLamax 0,36) et 598/476/326/302 W (VO₂ 59,5 ; VLamax 0,40). Pour la comparaison primaire préenregistrée, les profils générés à 0,35 et 0,41 restent discernables avec les deux jeux de durées : leurs plages vont respectivement de 0,33 à 0,37 et de 0,39 à 0,43. Le critère de distinction universelle échoue. La plage à 2 % exprime la proximité entre courbes dans cette grille. Elle ne donne aucune probabilité sur une personne. La proportion 3/76 dépend entièrement de la grille fixée ; elle ne décrit aucune population.

**Reproduction hors production.** Depuis une copie de la révision stable avec les dépendances installées, compiler les deux entrées vers un répertoire temporaire puis exécuter le [script de recherche](../research/historical-physiology/grid_resolution.mjs) de la branche brouillon. Le script contrôle les cas aux frontières du repère et à exactement 2 %, les durées et l’égalité des watts. Les deux jeux de durées réutilisent les mêmes 76 profils.

```sh
out=$(mktemp -d)
./node_modules/.bin/esbuild src/lib/lab/nolioCalibration.ts src/lib/v2/maderPowerDurationCurve.ts --bundle --platform=node --format=cjs --out-extension:.js=.cjs --outdir="$out" --tsconfig=tsconfig.app.json
node /chemin/branche-recherche/research/historical-physiology/grid_resolution.mjs "$out"
```

## 41. Recherche de la comparaison terrain/lactate indépendante

La publication de Dunst et Meixner (2026) décrit 17 cyclistes sur piste de niveau élite (14 hommes, 3 femmes). Tous effectuent le sprint de **12 s avant** celui de **60 s**, à 120 tr/min, dans la même visite, avec récupération individualisée de 30 à 60 min. Le premier fournit une hausse de lactate capillaire rapportée à la durée corrigée du temps alactique. Le second fournit les mesures utilisées pour reconstruire une cinétique, dont le lactate sanguin, les échanges gazeux et l’estimation de la contribution phosphocréatine. La masse et le VO₂peak d’un test incrémental séparé sont décrits. L’article précise qu’aucun plateau de VO₂ n’était exigé. [Article primaire CC BY 4.0, méthodes et figure 4](https://doi.org/10.1007/s00421-026-06397-1) · [Critères fixés avant extraction](historical-physiology-elite-sprint-source-protocol.md)

Le pic instantané reconstruit dépasse en moyenne le taux calculé sur le sprint de 12 s de 0,092 mmol/L/s ; limites d’accord publiées −0,054 à +0,237. Le pic reconstruit et le taux moyen sanguin ont des définitions différentes. Le rapprochement de deux sprints du même athlète est intéressant pour cette comparaison méthodologique. Employer le deuxième sprint comme entrée historique du premier introduirait une information future.

**Résultat d’admission : 0/17 dossier complet vérifiable dans les pièces examinées.** La visite ne livre ni quatre durées mécaniques antérieures admissibles, ni un record antérieur d’au moins 300 s associé au prélèvement. La recherche dans l’article et ses liens n’a pas identifié de dépôt individuel sous licence réunissant les historiques libres, le bilan et la référence. Aucun résultat de VLamax TFCL n’a été imputé à ces 17 personnes. Le test numérique de l’étape 40 et la comparaison de laboratoire de l’étape 41 ne mesurent pas la pertinence d’une décision de coaching.

**Prochaine validation ouverte.** Chercher une cohorte avec une véritable fenêtre antérieure d’entraînement, une date de coupure et un sprint/lactate ultérieur ; rechercher en parallèle les décisions figées et les évaluations indépendantes de leur pertinence. Le repère 0,38 ne doit orienter aucun plan à partir de ces deux étapes.
