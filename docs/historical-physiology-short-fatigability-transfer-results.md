# Étape 61 — Le sprint après 2 min n'est pas le sprint après 4 min

19 décembre 2026. Analyse secondaire, indépendante de TFCL/Nolio, version agrégats 61. [Protocole](historical-physiology-short-fatigability-transfer-protocol.md) gelé au commit `11ea3df14d680ff19e4f44af3fa3bcdfdf4c588c` avant lecture détaillée des résultats (résumé déjà connu et déclaré au gel).

## Provenance et admissibilité
- du Plessis et al. (2022), *PLOS ONE*, doi:[10.1371/journal.pone.0259034](https://doi.org/10.1371/journal.pone.0259034), article sous CC BY, discussion et tableau 2. Version miroir textuelle [PMC9126395](https://pmc.ncbi.nlm.nih.gov/articles/PMC9126395/), consultée le 19/12/2026.
- 16 cyclistes de haut niveau (Australie), tests intra-individuels à jours différents, charge constante sévère 2/4 min à 109% de la puissance prédite au VO2peak, sprints de 10 s avant et après (8 premières secondes analysées). Départs de sprint distincts frais/chargé ; cadence variable. Population et dispositif spécifiques à la poursuite cycliste.
- [Dryad 10.5061/dryad.76hdr7sxv](https://doi.org/10.5061/dryad.76hdr7sxv), version 11/05/2022, catalogue six fichiers dont données de sprint ; page consultée le 19/12 affichant une connexion obligatoire pour télécharger. Licence propre au fichier non confirmée. Aucune connexion, obstruction contournée, donnée individuelle téléchargée ou répliquée. Voie B du protocole ; voie A ouverte. Le DOI Zenodo référencé par Dryad est classé article, pas une preuve d'accès aux fichiers.

## Résultat principal : transfert identité de la perte relative 2 → 4 min

Dans la discussion les auteurs rapportent des pertes de puissance de pointe sur les mêmes 16 sujets : 32 ± 8% puis 47 ± 9% (moyenne ± SD). Biais 2−4 = −15 points. La corrélation 0,92 du tableau 2 est établie sur les variations en **watts**, pas sur les pertes en pourcentage : interdiction de la réutiliser pour cette cible.

| Calcul | Résultat |
|---|---:|
| Biais nominal de l'identité | −15 points |
| Borne inférieure nominale MAE | 15 points |
| RMSE compatible avec tout r admissible (moments publiés pris exacts) | 15,03–22,27 points |
| Borne inférieure conservatrice MAE (arrondis au point le plus proche) | 14 points |
| RMSE compatible, arrondis inclus | 14,00–23,66 points |

Formule gelée, avec SD échantillonnales et n=16 ; bornes aux extrêmes de corrélation et d'arrondi ; elles ne sont ni IC ni intervalles prédictifs. Il n'y a pas d'erreur individuelle évaluée sur des paires brutes, ni validation d'un modèle affine, ni couverture. Le transfert immédiat d'une valeur relative n'est pas interchangeable, même si les variables sont associées. Aucune marge de coaching universelle déduite.

## Contrôle secondaire exploratoire non préenregistré : watts
Le tableau 2 publie les variations de puissance de pointe −379,1 ± 153,9 W et −553,2 ± 215,9 W, r=0,92. Pour conserver le signe perte positive du protocole on inverse le signe des moyennes (pas celui de la corrélation). Sur ces moments arrondis, l'identité donne biais −174,1 W, SD des écarts 95,71 W, RMSE descriptive **197,23 W** et MAE ≥174,1 W. Limites d'accord descriptives −361,69 à +13,49 W (pas une couverture observée, ni preuve de normalité). Ce calcul secondaire postérieur au gel ne change pas la cible primaire et ne peut servir à sélectionner un modèle. Le SEE 85,1 W publié décrit une régression dans cet échantillon, pas sa performance hors échantillon. Aucune confusion watts/points/SEE.

## Conséquence coach et limites
La perte de puissance de pointe au sprint après charge sévère est une observation d'attribut mécanique aigu, distincte de la VLamax, du TTE à une intensité de référence et de la durabilité après une charge d'endurance. Une durée de 2/4 min imposée ne démontre pas une durée limite ; le test n'établit ni CP, ni PMA indépendante, ni transfert à CAP ou triathlon. Ne pas convertir une perte à 2 min en perte à 4 min sans validation de la fonction de transfert. Ne pas utiliser l'association lactate/VO2/fatigue pour attribuer un rang de limiteur causal. Aucun score, priorité, prescription, export Brief ou changement du parcours coach existant ; la revue descriptive est actualisée avec cette contre-preuve. Pas de nouvelle validation de la VLamax sur historique ni de jugement coach indépendant.

## Reproduction
```sh
cd research/historical-physiology
node --test shortFatigabilityTransfer.test.mjs
node shortFatigabilityTransfer.mjs
```
6/6 tests logiciels réussis le 19/12, calcul isolé à partir de moments agrégés ; aucune fixture n'est une preuve physiologique. Données individuelles : 0 paire effectivement lue. Prochaine validation : retrouver une cohorte sprint/lactate avec historiques libres antérieurs appariés et convention exacte, ou un jeu de décisions de coaching datées avec jugement indépendant ; pour cette étude, obtenir les paires par voie autorisée et vérifier les modèles et les intervalles LOAO avant toute éventuelle validation externe.

### Repérage avant la prochaine passe VLamax (sans analyse de données)
- Wang et al., Shanghai, 14/12/2026, [10.1186/s13102-026-02316-1](https://doi.org/10.1186/s13102-026-02316-1), version acceptée anticipée, 18 étudiants masculins, sprint 15 s et 10/30/75 s séparés. Licence article CC BY-NC-ND 4.0 ; la licence propre au complément n'est pas établie. Ne pas importer/adapter ces données dans le projet sans droit compatible ; aucun téléchargement du complément. Pas d'historique libre attesté dans le résumé.
- Sablain et al. 2025, [10.1007/s00421-025-05751-z](https://doi.org/10.1007/s00421-025-05751-z), quatre sprints de référence et seuil expert, catalogue [UGent](https://biblio.ugent.be/publication/01K5BYQ94J4STJ4TQBQNF0QD3A) réservé à UGent ; pas d'accès au fichier restreint. Aucun historique libre attesté.
- Ne pas réouvrir les mêmes sources sans nouvelle voie légitime. Priorité à un accès réellement exploitable et à une comparaison prospective, non à une nouvelle approximation de la même cohorte.
