# G-Index — contrôle de provenance numérique ciblé sur données primaires (21/12/2026)

**Conclusion : le G-Index physiologique reste non admis.** Nouvelle protection de provenance motivée par une alerte externe précise sur une nouvelle source potentielle, et exécutée sur les vrais fichiers déjà détenus, sans réajuster ni répéter les modèles négatifs. Le contrôle ne mesure pas la glycolyse et ne constitue pas une validation des sources ou du diagnostic.

## Source candidate et alerte
Shahidi, 2026, *Assessing lactate stability at the minimum lactate steady state velocity in male trained middle-distance runners*, [article](https://doi.org/10.1371/journal.pone.0344573), 15 hommes, [dépôt](https://doi.org/10.5281/zenodo.17702665). Données CC BY 4.0 confirmées via [DataCite](https://api.datacite.org/dois/10.5281/zenodo.17702665). Le protocole décrit une hyperlactatémie induite avant un effort constant de 30 min ; ce n'est pas à lui seul un étalon d'un profil glycolytique de sprint.
Un [audit public Blacklight (déc. 2026)](https://blacklight.science/posts/papers-report-rng-data/) rapporte une concordance exacte sur 15 valeurs de VO2 avec une séquence pseudo-aléatoire (graine 42). Nous n'avons pas vérifié cette concordance dans le dépôt primaire : deux routes officielles API record/files retournent HTTP 403, aucun fichier individuel de cette source acquis. **Ne pas utiliser le dépôt comme référence physiologique** tant que provenance et mesures ne sont pas établies; ne pas affirmer une fraude, ni généraliser à d'autres travaux. Aucun contact ni contournement.

## Protocole gelé et exécution
- [Protocole](../research/historical-physiology/primary_numeric_provenance_protocol.md), commit `8e768ede6110b034ca4a589c205720a52a264c2f`, **avant score**. [Runner](../research/historical-physiology/primary_numeric_provenance.py), commit `8a36cfded66067824cc5f8bcad16f78fe6082668`, avant exécution. Toutes empreintes source figées dans ces fichiers.
- 14 fichiers sources licites et préexistants, 28 feuilles/CSV, fenêtre contiguë 15 valeurs, 32 signatures standardisées MT19937/PCG64, N/U, huit graines fixes, résidu maximal normalisé ≤1e−10. Aucun élargissement après résultat.
- Python 3, numpy 2.3.5, openpyxl 3.1.5. Deux exécutions identiques, SHA256 sortie agrégée `f2c7d129582a6e17df0af3bee592f25ab36428b48ecee3878ed0eb94db256818`. Compilation réussie et mauvais hash explicitement rejeté. Contrôles **synthétiques uniquement** : exact 1 alerte, perturbé 0 alerte; ils ne constituent pas une preuve physiologique.

| Source (version fichier dans protocole) | Feuilles/CSV | Fenêtres non constantes comparables | Alertes |
|---|---:|---:|---:|
| Bizas lactate | 1 | 0 | non évalué |
| Chen 2026 S2 | 1 | 908 | 0 |
| Fan S1 | 2 | 145 | 0 |
| Haller S3 | 1 | 1106 | 0 |
| Botek S1 | 2 | 1600 | 0 |
| Berlin incline S1 | 5 | 146 | 0 |
| Protzen S1 | 3 | 0 | non évalué |
| Saidi S1 | 3 | 605 | 0 |
| SimProRun SupplementaryFile1 | 1 | 617 | 0 |
| SimProRun Table1 | 5 | 1050 | 0 |
| SimProRun data_alldata | 1 | 657 | 0 |
| SimProRun data_lactate_rt | 1 | 32 | 0 |
| SimProRun data_participants | 1 | 60 | 0 |
| SimProRun data_time_spr | 1 | 34 | 0 |
| **Total** | **28** | **6960** | **0** |

227 fenêtres constantes/dégénérées exclues ; 222 720 comparaisons par signatures, 0 alerte exacte. **12 fichiers sur 14 effectivement évalués selon ce test**, 2 sans fenêtre; le même athlète peut apparaître dans plusieurs fenêtres, le nombre de comparaisons n'est pas un effectif de validation. Pas de valeurs brutes ni d'identifiants en Git. La procédure ne permet pas de détecter les données arrondies, permutées, simulées autrement, ou la contamination d'un sous-ensemble ne formant pas 15 valeurs contiguës, ni confirmer la vérité clinique. Pas de taux de faux positifs/negatifs estimé, pas de test statistique généralisable. Les sources conservent leurs exclusions et résultats précédents.

Reproduction privée à partir des 14 fichiers exacts cités dans les rapports sources (ne pas les ajouter au dépôt) :
```bash
umask 077
python -m py_compile research/historical-physiology/primary_numeric_provenance.py
python research/historical-physiology/primary_numeric_provenance.py /chemin/prive > /chemin/prive/audit1.json
python research/historical-physiology/primary_numeric_provenance.py /chemin/prive > /chemin/prive/audit2.json
cmp /chemin/prive/audit1.json /chemin/prive/audit2.json
sha256sum /chemin/prive/audit1.json
```

## Recherche d'une nouvelle référence et limites d'accès
Criblage sur métadonnées/méthodes sans fichier individuel ni recalibration :
- Kaluza, DOI [10.58145/AKF/UGOSCK](https://doi.org/10.58145/AKF/UGOSCK), dépôt public polonais CC BY 4, 49 hommes, 20 s sprint, pas de lactate ni ancre aérobie indépendante documentée.
- Suttmeyer DOI [10.51224/SRXIV.271](https://doi.org/10.51224/SRXIV.271), OSF 6xf4n : dossier protocole uniquement, aucune donnée appariable disponible.
- Meixner 2026 [10.1096/fba.2025-00330](https://doi.org/10.1096/fba.2025-00330), 71 cyclistes sprint 15 s, lactate répété : données non publiques pour motifs éthiques/confidentialité. Meixner [10.1007/s00421-026-06270-1](https://doi.org/10.1007/s00421-026-06270-1) même limitation ; pas de demande.
- Lara 2019 [10.1371/journal.pone.0210275](https://doi.org/10.1371/journal.pone.0210275) : tables groupées, S1/S2 figures TIF sans paires individuelles exploitables, pas de numérisation.
- Mencikova 2024/25 [10.57995/3959-zb25](https://doi.org/10.57995/3959-zb25), Abertay, 26 adultes, Wingate 30 s/VO2max, feuille CC BY mais lactatémie indépendante non décrite parmi mesures du protocole accessible ; ne pas télécharger sans cible attestée.
- Quittmann 100m [10.17632/ftrbvh82f6.1](https://doi.org/10.17632/ftrbvh82f6.1) : cohorte déjà analysée étape 2 (16 participants), aucun doublon. 
- Les 10 archives GoldenCheetah ne sont pas réacquises ; elles ne sont pas des références glycolytiques.

## Conséquence pour le coach et prochaine étape
Aucune nouvelle paire physiologique admissible, erreur individuelle/couverture G-Index non évaluables sur cette passe, aucun avis coach indépendant. Le contrôle positif/absence d'alerte sur corpus ne change aucun seuil ni statut. Garder observations mécaniques standard à part ; abstention sur seul axe G-Index, VLamax documentée distincte non écrasée ; aucun test lactate imposé au client. Prochaine recherche : cohorte CAP/vélo adulte avec jointure licite, sprint maximal documenté et ancre aérobie de même sport antérieurs à référence glycolytique distincte, puis protocole gelé de calibration et revue coach. Ne pas répéter l'audit sans nouveaux fichiers, ni redemander les pièces indisponibles à Vince. Aucun changement de présentation, stable, classement, IA/DET, zones, plans, transfert, contact, Nolio, activation, fusion ou déploiement.
