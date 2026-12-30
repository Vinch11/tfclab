# TFCL Signature — preuve de cohérence d'une tenue CAP avant toute estimation (21/12/2026)

**Résultat négatif sur l'admissibilité de la source, pas sur un estimateur.** De Nardi et al., 2023, [publication et protocole](https://doi.org/10.1371/journal.pone.0288700), [S1 XLSX](https://doi.org/10.1371/journal.pone.0288700.s001), CC BY. 12 adultes amateurs analysables selon l'âge par classe; 13 recrutés dont une exclusion des auteurs. Visite 2 rampe gaz, puis six sessions randomisées. Fichier acquis et haché `58f86bbc9421245c3a9b8adcf62c52ac70cc194429933fa2ef2855b030bfde4c`; unités confirmées dans XML des tables 1 et 2 (km/h, secondes, mètres, mL/kg/min). Aucune valeur personnelle ou ligne brute dans Git.

## Deux essais enregistrés, aucun ajustement sur le test

- [Gel TTE primaire](historical-physiology-denardi-tte-aerobic-protocol.md) commit e86a03cd; runner 594d9a5f, SHA256 c2a1e81fbd736aeab79a6cc37b359ba3c41043246bfc1e0da205c562d2a10a3e.
- [Gel exposition ventilatoire distincte](historical-physiology-denardi-ventilatory-exposure-protocol.md) dfd3de2c; runner e2f29ccd, SHA256 18b9c8b30a2e88e96a3756081ccd27af69ee93da496550eb6406c638c0d7c45c. Ce deuxième essai étudie VO2 de fin de 3000 m à vitesse ventilatoire, pas TTE. Les agrégats publiés étaient connus; scores individuels non vus au gel. Le premier seuil n'a pas été modifié.

Chaque écart relatif testé : |distance − vitesse prescrite × temps|/(vitesse prescrite × temps), tolérance technique préfixée 3%. Pas de garantie de constance de la vitesse ou d'identité physiologique quand dans la marge.

| Cible (CAP tapis) | Condition | N | Écarts >3% | Dans la marge |
|---|---|---:|---:|---:|
| TTE à 110% MAS | Contrôle | 12 | 10 | 2 |
| TTE à 110% MAS | PBC | 12 | 6 | 6 |
| 3000 m à vVT1 | Contrôle | 12 | 9 | 3 |
| 3000 m à vVT1 | PBC | 12 | 9 | 3 |
| 3000 m à vVT2 | Contrôle | 12 | 11 | 1 |
| 3000 m à vVT2 | PBC | 12 | 12 | 0 |

57/72 expositions (mêmes 12 personnes, pas 72 sujets indépendants) contredisent la relation attendue dans cette marge; 0/6 conditions complètes admissibles pour les plans d'analyse gelés. Pas d'erreur d'identifiant, âge, type numérique ou ordre VT1≤VT2≤MAS dans les checks. Audit de l'unité TTE : moyennes distance 893,333 m / 987,5 m, temps 200,917 s / 222,25 s (CON/PBC), MAS 14,675 km/h cohérentes avec les tableaux publiés; rapport vitesse moyenne impliquée/MAS médian 1,0482 et 1,0924 au lieu de 1,10 attendu. Cette divergence peut venir des modalités du tapis, de la fenêtre enregistrée ou d'une convention non documentée; le présent résultat **n'affirme pas que l'étude est erronée**. Il manque la trace de vitesse réellement maintenue / distance et la définition exacte de la fenêtre de temps. Ne pas corriger d'office ni extrapoler à Nolio. Aucun contact avec les auteurs. 

**Aucun fit, MAE, couverture, intervalle ou tri scientifique calculé**, en accord avec le gel (aucune sélection des 15 expositions arithmétiquement concordantes après résultats). Pas de conclusion sur le potentiel prédictif de VT2/MAS, le report VO2, la qualité de TTE, la durabilité, les seuils ou les interventions. Les 3000 m à vitesse fixée restent des expositions planifiées, non TTE. Le contrôle arithmétique seul n'établit ni maximalité ni mesure physiologique, et PBC n'est pas une répétition équivalente.

## Réduction d'un risque concret dans Signature

[Garde préenregistrée](historical-physiology-signature-exposure-guard.md) addb9e6b. Le booléen `atReference:true` ne suffit plus aux observations CAP dans `signatureDurationReview`. Rechercher distance/temps dans la trace de l'effort existant avant d'afficher une TTE à ancre CS; si source manquante ou contradiction, revue source explicite, pas de TTE scalaire ni changement de durabilité calculé à partir de TTE. Ne pas écraser le repère CS, garder toutes les autres mesures distinctes. Ni retest automatique ni dispense. Les observations mécaniquement cohérentes restent **non admises**. Le helper isolé accepte une référence de vitesse propre au protocole pour l'audit; MAS et VT2 **ne sont pas** converties en CS. Garde CAP seule, vélo inchangé dans cette passe, pas une preuve physiologique/serveur ou de décision coach. 

- Rejeu réel local `denardi_exposure_replay.py` puis Node `runReferenceExposureAudit.mjs`: 6/6 nombres d'incohérences identiques aux runners indépendants Python, 72 expositions au total; aucun identifiant dans le pipe local, aucune ligne publiée. 
- 11 nouveaux tests ciblés sur contrôle de source, durée, distance, borne et paire TTE; 53/53 tests de l'adaptateur, 277/277 tests Node ciblés de la suite locale (7 fichiers .test.mjs). Aucun changement du classement, prescription/plan ou export, 4 vues communes, verrou. Tests synthétiques = garde technique seulement.
- [Démo statique fictive](../research/historical-physiology/signature_source_demo.html), exemple à CS 14,4 km/h, durée 40 min, distance incompatible; vérification statique CSP deny-all, absence de balise active/commande interactive. Pas de test navigateur/app/serveur dans cette passe.

## Reproduction

Dans le checkout brouillon, obtenir le S1 depuis son DOI dans un dossier **hors Git**. Avec Python 3, openpyxl, NumPy, SciPy, Node :

```sh
python research/historical-physiology/denardi_tte_screen.py /chemin/prive/source.xlsx
# Sortie stderr score not_run (exit non nul attendu)
python research/historical-physiology/denardi_ventilatory_exposure_screen.py /chemin/prive/source.xlsx
python research/historical-physiology/denardi_exposure_replay.py /chemin/prive/source.xlsx
node --test research/historical-physiology/*.test.mjs
```

Deux exécutions identiques sur les trois runners, fichier non conforme refusé par chaque runner avant parsing. Aucune modification du stable, IA/DET/Brief externe, plans/zones, Nolio, classement ou déploiement. Aucun transfert, aucun contact.

## Suite

TTE et VO2 à vitesse ventilatoire restent ouverts : une autre série de mesures primaires avec vitesse/distance/durée effectivement concordantes, ordre antérieur et référence indépendante permettrait de lancer ces analyses. Pas de nouveau seuil ni recalibration sur cet échec. Poursuivre source adulte sprint bref + lactate compatible et historique strictement antérieur, paire sprint/ancre aérobie indépendante + performance ultérieure pour G-Index/Goal Fit, et revue humaine aveugle des décisions. Malaga PhysioNet 1.5.0 exige formation/certification humaine non attestée : aucune donnée accédée. Aucun accès Nolio supplémentaire. Aucun passage du verrou scientifique.
