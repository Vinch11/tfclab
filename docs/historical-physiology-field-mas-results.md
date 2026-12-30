# Étape 79 — 20 comparaisons réelles de vitesse CAP, terrain vs tapis

20/12/2026, recherche isolée. **Non-interchangeabilité ; pas de validation de la VMA physiologique, du test TFCL 6 min, de la VLamax ou d'une décision coach.**

## Acquisition réellement exécutée
Bennett T et al. (2024). *Validation of field-based running tests to determine maximal aerobic speed in professional rugby league*. PLOS ONE 19(7):e0306062. [Article](https://doi.org/10.1371/journal.pone.0306062), [données S1 XLSX](https://doi.org/10.1371/journal.pone.0306062.s001). Article CC BY, supplément déclaré disponible. [Fichier éditeur](https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0306062.s001) : téléchargement réussi, 17 764 octets, SHA256 `4c775c483acf287a61fd458aa210f5353c3be10f11cc1f2a41a742bbc1cfdd61`. Aucun fichier brut ni identifiant dans Git. Données traitées seulement localement et supprimées après l'exécution.

[Protocole](historical-physiology-field-mas-protocol.md) gelé avant acquisition/lecture individuelle, commit `9d868ee2cf01c864c38ec2a8153bec66a8cfafe0`. Agrégats publiés connus ; analyse individuelle nouvellement exécutée sans ajustement. Source : 20 joueurs professionnels masculins du même club, trois visites. Tapis d'abord (rampe terminale à épuisement), 5 min terrain à J+5, navettes 1200 m à J+8. **Référence = vitesse terminale sur tapis, pas vitesse effectivement mesurée à VO2max**. Aucune antériorité du terrain sur la référence ; aucune mesure de VO2 utilisée ici.

Le runner `research/historical-physiology/field_mas_agreement.py` (commit `af74251025fc9de5767ff6e63dd65888dea9db64`) vérifie SHA256, libellés, blocs de visite et doublons. Appariement par identifiant de sujet, 20/20 sujets par bloc, 20/20 triplets et zéro exclu. Les deux colonnes d'unités concordent sur 60/60 vitesses (écart max inférieur à 2e−15 km/h). Utilise m/s × 3,6 comme gelé. Les autres variables du fichier ne sont ni extraites dans la sortie ni utilisées dans l'analyse.

## Résultat individuel (erreur terrain – tapis)
| Métrique | 5 min terrain | Navette 1200 m |
|---|---:|---:|
| Comparaisons appariées | 20 | 20 |
| Biais (km/h) | −1,685 | −2,781 |
| MAE (km/h) | 1,740 | 2,781 |
| RMSE (km/h) | 1,925 | 2,930 |
| Limites d'accord descriptives (km/h) | −3,558 ; +0,188 | −4,640 ; −0,921 |
| Dans ±0,5 km/h | 1/20 | 0/20 |
| Dans ±1 km/h | 4/20 (20 %) | 1/20 (5 %) |
| IC exact 95 % de cette fraction | 5,7–43,7 % | 0,1–24,9 % |
| Couverture d'intervalle prédictif | inconnue | inconnue |
| Critères de tri | 1/4 (effectif) | 1/4 (effectif) |

Différence moyenne appariée d'erreurs absolues, 5 min moins navette : −1,040 km/h. Le test de 5 min est plus proche de cette référence, mais 16/20 écarts dépassent 1 km/h ; 19/20 pour la navette. Biais XLSX un peu différent du résumé publié arrondi du 5 min ; aucune correction post-hoc ni remplacement de la source individuelle. Les deux comparateurs sont non entraînés et testés sur le même jeu complet, sans estimation d'intervalle prédictif. Le tri est exploratoire et ses marges ne sont pas un standard scientifique homologué.

## Reproduction
Avec Python 3, openpyxl 3.1.5 et scipy 1.17.0, obtenir localement le XLSX officiel si accès licite, hors du dépôt ; vérifier l'empreinte, puis :
```sh
python -m py_compile research/historical-physiology/field_mas_agreement.py
python research/historical-physiology/field_mas_agreement.py /chemin/prive/bennett.xlsx > /tmp/mas1.json
python research/historical-physiology/field_mas_agreement.py /chemin/prive/bennett.xlsx > /tmp/mas2.json
cmp /tmp/mas1.json /tmp/mas2.json
```
Compilation et 2 exécutions réussies ; sorties agrégées identiques octet pour octet. Ce ne sont pas des validations logicielles du moteur stable.

## Conséquence pratique et prochaine preuve
Même si la source appelle les trois vitesses « MAS », conserver provenance et protocole distincts. Aucune conversion automatique entre navette, vitesse moyenne 5 min, test 6 min et vVO2max, ni rang VMA, ni modification de zones. Ce résultat porte uniquement sur la cohorte rugby et les protocoles étudiés. Répétabilité, référence gazeuse et validation par centre/temps restent manquantes. La petite cohorte, le contexte de rugby et le test tapis antérieur interdisent une extrapolation aux triathlètes ou aux historiques antérieurs. On ne doit pas calibrer sur ce jeu après échec.

Prochaine source recherchée : adultes avec vitesse réellement associée aux gaz VO2 et efforts antérieurs indépendants (ou CP/CS/PMA appariés), priorité longitudinale sprint/lactate. Le runner VLamax exact est prêt mais non évalué sur paire admissible ; 0/40 avis humains indépendants du parcours coach (étape 77). Pas de nouvelle donnée de décision, pas de réouverture des cas scellés. Aucun changement Compass/Brief/IA/DET, plans, zones ou Nolio ; aucun déploiement. 
