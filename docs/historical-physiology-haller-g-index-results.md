# Haller 2018 — G-Index CAP : stabilité du sprint et contexte de récupération

21/12/2026, recherche uniquement. Population de 9 adultes sains, Allemagne, 5 × 40 m maximal avec récupération 1 ou 5 min, ordre randomisé A long→court/B court→long avec 75 min entre blocs. Temps laser et lactate capillaire à chaque sprint. DOI [10.1371/journal.pone.0191915](https://doi.org/10.1371/journal.pone.0191915), CC BY. [S3](https://doi.org/10.1371/journal.pone.0191915.s003), SHA256 `1e7e22dcf776f8faef0951bb280add27ddf166923947a8b205b5feffca6ca816`. Données uniquement dans scratch privé, rien de personnel dans Git. Pas d'ancre aérobie indépendante, et aucun rapprochement avec l'autre cohorte football du papier.

## Deux questions distinctes, gels successifs
- [Cinquième sprint](../research/historical-physiology/haller_rest_context_protocol.md), 5cea6974, avant acquisition. 9 clés adultes, 189 lignes avec clé, 7 mesures lactate au cinquième sprint récupération courte ; **6/9** paires complètes (temps source + lactate cible), seuil 8. Aucun fit ni MAE/couverture pour ce protocole.
- [Premier sprint ordonné](../research/historical-physiology/haller_first_sprint_protocol.md), c7ef98a8, après crible de disponibilité et avant lecture numérique des résultats. Nouveau endpoint distinct : première répétition bloc 1 → lactate mesuré après première répétition bloc 2 ; 9/9 adultes complets. Ordre assuré par code groupe du plan publié, pas un test-retest frais à une semaine. [Runner](../research/historical-physiology/haller_first_sprint.py), 60463a28 avant score. Pas de modification des critères du cinquième sprint.

| Comparateur | MAE mmol/L | RMSE mmol/L | Biais mmol/L | Dans ±1 mmol/L |
|---|---:|---:|---:|---:|
| B0 médiane train | 0,658 | 0,852 | −0,119 | 7/9 |
| B1 vitesse moyenne 40 m | 0,808 | 0,992 | +0,102 | 6/9 |
| B2 moyenne + vitesse 30–40 m | 4,126 | 10,407 | +3,463 | 6/9 |
| LAB lactate bloc 1 (sans modèle) | 0,764 | 0,952 | +0,436 | 6/9 |

LOAO ridge alpha 1 standardisation train seulement. B2 détériore l'erreur de 526,74 % par rapport au meilleur simple B0 ; pas de gain, 6/9 sous tolérance contre 80% requis, bande nominale 90% non finie (rang 9 sur seulement 8 résidus d'entraînement). Aucun passage ; deux critères numériques observables échouent, deux non évaluables. La forte RMSE signale l'instabilité, aucun retrait post-hoc d'une erreur extrême ni ajustement sur test. Métriques supplémentaires appariées (pas de seuil universel) : écart relatif absolu vitesse moyenne bloc 1→2 médian 4,54 %, MAE 7,40 %, 3/9 dans ±2% ; écart absolu de lactate médian 0,47, MAE 0,764 mmol/L, 6/9 dans ±1. Sous-groupes non estimés (4/5), transparence : le runner agrège les 9 et ne calcule pas d'indicateurs par groupe, aucun claim de transport entre groupes.

## Reproduction et conséquences
```sh
python -m py_compile research/historical-physiology/haller_first_sprint.py
python research/historical-physiology/haller_first_sprint.py /chemin/prive/S3.xlsx
```
Deux sorties réelles identiques, SHA256 `87c3314963d858150827328a6d3de5073928925cb826d39e775ca60696b24552`. Rejet d'un autre XLSX par empreinte vérifié. Bibliothèques numpy/openpyxl. Le modèle ne voit aucune mesure du second bloc. L'échantillon est minuscule, sans test de terrain libre, ancre VMA, VO2 ou CS indépendante, répétition à frais, référence flux, centre externe, ni décision coach aveugle. Lactate échantillonné ≠ capacité glycolytique. Le résultat exclut une promotion du modèle mécanique dans ce contexte, pas la possibilité générale d'un G-Index. Maintenir l'abstention et les observations standard distinctes. Pas de classement, nouveau score, testing générique, plan, stable, déploiement, écriture Nolio, transfert ou contact.

## Déduplication et autres pistes
Deux acquisitions redondantes détectées après gel par contrôle du registre et des rapports : Ferguson 2023 DOI 10.1371/journal.pone.0280658 (déjà dans rapport Lucertini, même S2 empreinte a50968c6…), et de Lange 2025 DOI 10.14814/phy2.70302 (déjà dans rapport taper). Gels de cette passe 29c6f55c et 8a511db8 à marquer supersédés par les cribles antérieurs ; aucune nouvelle analyse ni preuve. Six XLSX de Lange téléchargés avant découverte du doublon, sans ouverture des valeurs, MD5 conformes ; doublons privés supprimés. Pour la prochaine passe rechercher DOI dans registre ET rapports liés avant gel.
Watanabe 2024 DOI 10.1007/s00421-024-05504-4 et étude 800 m 2026 DOI 10.1007/s12662-026-01158-w : données sur demande selon éditeur, ne pas demander. Pas de nouveaux résultats revendiqués.
Prochaine action : trouver une cohorte avec vraie ancre aérobie et sprint maximal antérieur, échantillons lactate/PCr-La-O2 indépendants et protocole concordant ; répéter critères gelés, sans contact ni données sous restriction. Tests de décisions indépendants ouverts.
