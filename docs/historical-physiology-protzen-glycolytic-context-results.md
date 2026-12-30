# Protzen 2020 — G-Index : dépendance de la référence énergétique à la charge (21/12/2026)

**Nouvelle cohorte individuelle, résultat négatif sur l'apport incrémental.** Cible : fraction indirecte d'énergie glycolytique au cours de l'ensemble d'une session 20s:10s à 170 % de la puissance terminale GXT. Ni débit glycolytique, ni VLamax, ni trait invariant d'athlète. Aucun droit de décision.

## Acquisition licite et admission
[Article](https://doi.org/10.7717/peerj.9791) · [Data S1](https://doi.org/10.7717/peerj.9791/supp-1) · [PMC7560324](https://pmc.ncbi.nlm.nih.gov/articles/PMC7560324/), CC BY 4.0, Brésil, 8 hommes cyclistes route/VTT entraînés et 8 étudiants actifs. GXT visite 1 avec mesures gazeuses, 3 conditions ultérieures dans un ordre aléatoire : 115, 130 et 170 % puissance terminale, 20 s travail/10 s pause à cadence prescrite jusqu'à arrêt. Lactate repos et prélèvements 1/3/5/7 min post, O2 pendant l'effort et récupération : fraction issue du bilan énergétique indirect lactate–O2–EPOC (pas mesure du flux). Pas de sprint maximal libre à frais, pas d'ordre de visites individuel, pas d'historique libre, pas de test-retest à charge identique.

[Protocole avant acquisition](../research/historical-physiology/protzen_glycolytic_context_protocol.md) `1b0e5381`. Éditeur direct 403, PMC lien direct HTML ; ZIP officiel Europe PMC par [supplementaryFiles](https://www.ebi.ac.uk/europepmc/webservices/rest/PMC7560324/supplementaryFiles) HTTP200, 196 959 octets, SHA256 694b1aafbbcdf85920b6233371eb68aac76c07b4dfb8e61e0641d1deaca61ef3, neuf membres, fichier peerj-08-9791-s001.xlsx 24 322 octets, SHA256 6e14542fbb427e8e50873be3308f013322535005e1a97e9724561d6fd642c594. Un seul tableau utile, blocs individuels à trois conditions et identifiants par groupe. Inspection de structure : absence de PPO GXT direct, donc arrêt du modèle strict ; **amendement de schéma `d7f9dd2a` avant tout scoring**, analyse réduite par puissance moyenne source/kg, sans prétendre mesurer PPO/PMA ou APR. Runner gelé `a85de27d`. Les âges adultes étaient attestés pour les 16; 1 exclusion gelée sur somme des trois fractions hors 100±1 points ; 15 admissibles (8 cyclistes et 7 étudiants), même ensemble aux deux directions, aucune imputation, aucune reconstitution d'identité.

## Résultats réels LOAO : 130%→170% (15 adultes)
B0 médiane cible des autres personnes, B1r puissance moyenne de la session source/kg, B2 VO2max relative, B3 nombre de répétitions 130 %, B4r B1r+B2, M1r B4r+B3. Ridge alpha 1 standardisée dans apprentissage, borne [0,100]. LAB report identité de part glycolytique 130 %. Aucune variable mécanique 170 % en entrée ou sélection. Cible en points de pourcentage (pp), bande nominale interne 90 % à partir des résidus LOAO internes, sans garantie externe.

| Modèle | MAE pp | RMSE pp | Biais pp | Dans ±10 pp (/15) | Couverts (/15) | Largeur médiane pp |
|---|---:|---:|---:|---:|---:|---:|
| B0 | 3,253 | 4,106 | +0,849 | 15 | 14 | 15,154 |
| B1r | 3,096 | 3,750 | +0,043 | 15 | 14 | 16,285 |
| B2 | 3,564 | 4,334 | +0,180 | 15 | 14 | 18,090 |
| B3 | 3,644 | 4,494 | +0,062 | 15 | 14 | 18,624 |
| B4r | 2,656 | 3,463 | +0,180 | 15 | 14 | 15,298 |
| M1r | 3,064 | 3,888 | +0,230 | 15 | 15 | 15,138 |
| LAB | 7,658 | 8,954 | -6,705 | 10 | 14 | 31,800 |

M1r dégrade l'erreur de 15,36 % contre le meilleur comparateur B4r et améliore seulement 5/15 personnes ; passe 5/7 critères exploratoires mais échoue aux deux critères d'apport (gain ≥10 % et ≥70 % individus améliorés). Limites d'accord -7,645/+8,105 pp. Couverture 15/15 IC95 % exact 78,20–100 %, B4r 14/15 IC95 % 68,05–99,83 %. Ni puissance simple ni combinaison ne démontrent une signature glycolytique, absence d'ancre GXT mécanique indépendante et de référence stable. Le LAB n'atteint pas ≥80 % dans ±10 pp (10/15, IC95 % 38,38–88,18 %), largeur 31,8 pp, limites d'accord -18,745/+5,336. C'est l'erreur de report entre charges, et non une mauvaise répétabilité d'une mesure identique.

### Sensibilité 115%→170%, mêmes 15 personnes
B0 3,253 pp ; B1r 3,427 ; B2 3,564 ; B3 3,368 ; B4r 3,716 ; M1r 3,895 (+19,73 % contre B0, 7/15 meilleurs, 15/15 ±10, 13/15 couverts IC95 % 59,54–98,34 %, largeur 18,173 pp, 5/7 critères). LAB 12,381 pp, biais -12,381 pp, 3/15 ±10 pp (IC95 % 4,33–48,09 %), 14/15 couverts mais largeur 28,20 pp. Cette comparaison montre un changement lié au protocole, pas une classification de l'athlète ni une prescription.

### Population réservée, primaire
Cyclistes (8 pour apprentissage) → étudiants (7 réservés) : B0 4,171, B1r 4,263, B2 5,790, B3 4,551, B4r 4,307, M1r 4,436 pp (+6,35 %, 3/7 améliorés), 7/7 dans ±10, pas de bande 90 % finie (rang 9 sur 8), 3/7 critères. Étudiants→cyclistes : 7 en apprentissage <8, 8 abstentions ; pas de score. Ce n'est pas un centre externe ; aucun recoupement entre les deux groupes.

## Tests et reproduction
```sh
python -m py_compile research/historical-physiology/protzen_glycolytic_context.py
python research/historical-physiology/protzen_glycolytic_context.py /chemin/prive/peerj-08-9791-s001.xlsx > /tmp/protzen1.json
python research/historical-physiology/protzen_glycolytic_context.py /chemin/prive/peerj-08-9791-s001.xlsx > /tmp/protzen2.json
cmp /tmp/protzen1.json /tmp/protzen2.json
sha256sum /tmp/protzen1.json
```
Deux exécutions réelles identiques, SHA256 d79143416c1b3307686c39584b145ebe222b512eeb9b9aa0cc51ec8a91b42912. Compilation réussie et ZIP passé comme XLSX rejeté code 2 (empreinte). Sortie JSON exclusivement agrégée, conditions et incertitudes détaillées, aucun athlète ni ligne brute dans Git. Aucun réajustement ni changement de critère post-score.

**Conséquence coach :** ne pas transformer un bilan de part énergétique mesurée/estimée à une intensité en profil glycolytique général. Les preuves mécaniques et aérobies restent chacun dans leur rôle initial. Aucun G-Index physiologique admis, pas de nouveau test générique, pas d'estimation VLamax. Le G-Index éventuel ne remplace que l'axe diagnostique VLamax ; les autres facteurs TFCL 2.1, le prototype affichage, le classement, le Brief/IA/DET, les zones et plans restent inchangés. Pour la suite : acquisition réelle adultes, efforts courts maximaux frais et indépendants, ancre aérobie de même sport et référence glycolytique distincte, chronologie attestée et décision coach aveugle. 
