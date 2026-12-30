# Étape 46 — Que restitue le composant CAP publié face à un sprint/lactate ultérieur ?

Le 19 décembre 2026, le composant CAP stable a été rejoué sur 16 paires externes de sprints de 100 m, espacés de 48 heures. Avec le lactate antérieur masqué, les 16 dossiers ont produit « données insuffisantes ». Avec la seule référence sanguine antérieure fournie, le calcul a modifié quatre valeurs. Deux modifications ont rapproché la sortie du bilan suivant et deux l’en ont éloignée. Aucune décision coach n’a été évaluée dans ce rejeu.

## Population, chronologie et données admises

Quittmann, Abel, Appelhans et Strüder, 16 coureurs de compétition (5 femmes, 11 hommes), trois sprints maximaux de 100 m. T1 est exclu. Seule la visite T2 fournit les entrées, la référence est le taux sanguin calculé en T3, avec la convention d’interpolation du temps alactique et le chronométrage par cellules. La chronologie provient de l’ordre des visites et du délai publié. Le fichier ne fournit pas de dates calendaires par coureur. Il s’agit du même centre et des mêmes personnes aux deux visites. Le travail de l’étape 2 sur cette cohorte était connu au gel. La paire est extérieure à TFCL, mais ne constitue pas un nouveau jeu de confirmation resté aveugle pour le projet. [Données V1, CC BY 4.0](https://doi.org/10.17632/ftrbvh82f6.1) · [Méthodes de l’étude](https://pubmed.ncbi.nlm.nih.gov/31477377/) · [Protocole gelé avant rejeu](https://github.com/Vinch11/tfclab/blob/347dad3e3ef6dafaf4df495ae4eef506d4d03bdc/docs/historical-physiology-running-prior-reference-protocol.md)

**A — Sans lactate.** Aucune durée T2 mesurée par cellules ne valait exactement 15 s. Le fichier ne contient pas la distance parcourue au temps 15 s, une VMA ou une allure seuil mesurée. Sa puissance maximale est estimée à partir de la vitesse laser. Sa comparabilité avec la puissance de course fournie par le capteur attendu par le modèle n’est pas établie. Parmi les 16 dossiers, zéro entrée mécanique compatible a permis d’obtenir un chiffre. Le zéro interne accompagné de la méthode `insufficient` est une sentinelle. L’erreur individuelle de ce parcours est donc inestimable ici.

**B — Réutilisation du lactate de T2.** Pour chacune des 16 paires, appel direct du calcul avec la seule valeur T2 au champ `vlamaxRunMeasured`. Aucune cible T3 en entrée, aucun ajustement sur les participants. Comparateur fixé avant rejeu : reporter la valeur publiée de T2 sans la modifier. Le biais est la sortie moins la référence T3. Les erreurs sont en mmol/L/s.

| Méthode | Paires | Erreur absolue moyenne | RMSE | Biais | Dans ±0,02 |
|---|---:|---:|---:|---:|---:|
| Report exact du bilan antérieur | 16 | 0,038750 | 0,050000 | +0,013750 | 7/16 |
| Composant CAP avec le bilan antérieur | 16 | 0,038125 | 0,049434 | +0,001875 | 7/16 |

Le critère exploratoire gelé de baisse simultanée de MAE et RMSE est atteint dans cet échantillon. Le gain de MAE vaut 0,000625 mmol/L/s. Les quatre valeurs T2 modifiées étaient hors de la plage de bornage du composant. Les douze autres erreurs sont identiques au report. Le nombre de personnes dans la bande descriptive de ±0,02 reste identique. Ce résultat ne démontre ni gain décisionnel, ni précision au centième, ni estimation à partir d’un historique libre. La sortie ne fournit aucun intervalle de prédiction dont évaluer la couverture. La confiance renvoyée vaut 0,30 pour les 16 appels.

## Contrôles et reproduction

Trois contrôles synthétiques exécutés sur le composant stable : une entrée vide rend la méthode insuffisante, 0,503 est restitué à 0,50 et 1,25 à 0,90. Le prédicat séparé `canEstimateVLamaxCap` rend faux dans les 16 dossiers avec seule mesure sanguine. Le rejeu documente l’appel direct au calcul. L’accès effectif depuis Compass et 100 % Lab reste à vérifier par leurs parcours respectifs.

1. Obtenir le fichier public `Supplement_R1.xlsx` de la version 1 ci-dessus dans un répertoire privé hors Git. SHA-256 attendu : `bafce7a588750a5f0ce89ae4205455cf61b41ef0d8d354addbd2fe84d037ca7f`.
2. Depuis une copie de la révision stable `0a6807661746c5e683b29ade2ce43987c4c84688`, avec esbuild 0.25.12, exécuter `./node_modules/.bin/esbuild src/lib/v2/vlamaxCapEstimator.ts --bundle --platform=node --format=cjs --tsconfig=tsconfig.app.json --outfile=/tmp/cap.cjs`. Les deux fichiers TypeScript d’entrée ont été comparés octet par octet à cette révision. SHA-256 du bundle rejoué : `a32c122ab916943d70f85878415e10207dc7e7c66f5f4145f345ba18be22dbbc`.
3. Depuis la branche de recherche, avec Python 3.12, openpyxl 3.1.5 et Node 24, exécuter `python research/historical-physiology/running_prior_reference.py <fichier.xlsx> /tmp/cap.cjs`. Le script contrôle l’empreinte, les 16 identifiants distincts et les colonnes utilisées. Seuls les résultats agrégés sont imprimés. [Script de reproduction](../research/historical-physiology/running_prior_reference.py)

## Décision pour le dossier

L’historique mécanique libre apparié, la compatibilité des entrées avec le modèle publié et l’évaluation indépendante des décisions de coaching restent ouverts. Pour le prochain centre, exiger un historique strictement antérieur pour chaque personne, le sport et les unités concordants, une référence sprint/lactate de protocole identifié et la possibilité de reproduire la séparation temporelle. Pour la décision coach, conserver une appréciation datée indépendante de la sortie et du bilan futur. Les séances GoldenCheetah sans cette référence peuvent renseigner la disponibilité des entrées. Le résultat présent n’autorise ni classement des limiteurs ni modification de plan.
