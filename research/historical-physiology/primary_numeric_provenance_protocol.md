# Audit primaire de provenance numérique — G-Index, v1 (21 décembre 2026)

## Motif et objet
Le candidat CAP Shahidi 2026 (article DOI 10.1371/journal.pone.0344573, dépôt DOI 10.5281/zenodo.17702665, CC BY 4.0 vérifié DataCite) a une alerte externe précise de provenance numérique : https://blacklight.science/posts/papers-report-rng-data/ rapporte une colonne VO2 de 15 valeurs coïncidant avec 3.58 + 0.25 × RandomState(42).standard_normal(15). Cette alerte n'est pas une constatation indépendante de TFCLab, ni une allégation d'intention. L'accès API Zenodo 403 lors du contrôle de métadonnées n'autorise aucun contournement. Si accès officiel disponible, vérifier la série précise et la concordance avec le dépôt; sinon maintenir la source en quarantaine de provenance, non évaluée. La source est de toute façon à confirmer sur ancre aérobie, sprint vérifié et référence lactatée distincte; pas d'ajustement à partir d'elle.

Cette passe introduit un contrôle négatif ciblé de l'intégrité des données réellement acquises, jusqu'ici non exécuté dans le dossier. Risque direct : l'optimisation d'un G-Index à partir de valeurs générées ou simulées présentées comme observations. **Ce n'est pas un test de validité physiologique ni de fraude**, et un résultat négatif ne démontre ni authenticité ni absence d'autres formes de simulation.

## Corpus gelé (aucune nouvelle lecture Nolio / aucun transfert de données)
Sélection exhaustive des XLSX source déjà acquis pour les cinq derniers rapports G-Index depuis Protzen et des deux acquisitions Saidi/Bizas, dans le répertoire privé disponible ; inclut les sources de QC non admises, pas les sorties JSON, duplicata ZIP, essais logiciels ou pièces non numériques. Pas de remplacement après résultats. Vérifier SHA-256 avant lecture. Liste :
- bizas/blood_lactate.csv 2d3c9641485ef8be34f0fa3c283455047e30bbba834a39f16ac755802d0af650
- chen2026/peerj-14-21296-s002.xlsx 86813154372cc9d9abd818203d92dd707952c789b27924f3ecfe81d1c0eebe49
- fan/S1.xlsx 65100daa9e0631bf62eacc22d2e1f036da0487deb80c3b8cf67d31d5c410fb22
- haller/s3.xlsx 1e7e22dcf776f8faef0951bb280add27ddf166923947a8b205b5feffca6ca816
- hydrogen_soccer/nutrients-1517140-supplementary.xlsx 0cfc767c6905774251f0b7d1b7bf74cc1b8f35fd268fb3e1fc864fd0baae5153
- incline/EPH-111-3412-s001.xlsx afbe53afd966ba83dbf3464908910327dcf327c06e2d1cf23dad07e68808eeb6
- protzen/s1.xlsx 6e14542fbb427e8e50873be3308f013322535005e1a97e9724561d6fd642c594
- saidi/s1.xlsx 5f7313bc447cfdfebc515225153c88863ca011d1a932d78c4f32a62fffb8c274
- simprorun/SupplementaryFile1.xlsx 110b4aa30c5c44a2fa8fca53c041c516f074cb54a0114d701dcd8907fe67f425
- simprorun/Table1.xlsx 2828b11180ff36ccb2bef4b8736480aec6c698b84f2531d55945a4caf5f7cfef
- simprorun/data_alldata.xlsx 6e5fa994a6359659f68a88c5b279a9a4fb668d52fb86dcafe8ed58950d9cb135
- simprorun/data_lactate_rt.xlsx b6bff745631d8f92b80f817b238ce85e9e122d9a788a865e9cea51d2825aee77
- simprorun/data_participants.xlsx 9d2c3e28fd123a3192e89f03c214a19074674bb56e1337490bac5c48b11ba259
- simprorun/data_time_spr.xlsx a5008d89e2d5cbde658df5daf9361712699a2b41cecea04e8d68622bc6308abb

## Test gelé avant score
Toutes fenêtres contiguës, non triées, de 15 cellules numériques finies (lignes OU colonnes, sur chaque feuille ou CSV, sans concaténation de feuilles, ni saut d'une valeur manquante). XLSX data_only, ignorer dates, booléens, textes non numériques; CSV conversion décimale ordinaire. Constantes exclues. Pour chaque séquence, comparer après centrage et normalisation RMS à 32 signatures : graines 0,1,42,123,1234,2024,2025,2026; RandomState MT19937 et default_rng PCG64, N(0,1) et U(0,1), premiers 15 tirages sans réinitialisation intermédiaire. Les deux distributions générées séparément depuis la même graine. Transformation affine positive uniquement. Critère unique alerte : max|z_observé − z_signature| ≤ 1e−10. Longueur 15 pour reproduire exactement la forme documentée; tolérance stricte pour les fichiers en pleine précision, non valable pour données arrondies. Pas de recherche a posteriori d'autres graines, permutation, décalage, seuils ou transformations. Une alerte signale la nécessité de vérifier codebook, génération légitime et provenance ; elle ne suffit pas à attribuer un comportement à une personne. Aucun classement physiologique calculé.

Contrôle positif purement logiciel : série synthétique explicite 3.58 + .25 × RandomState(42).standard_normal(15), attend signature exacte et 1 fenêtre. Contrôle négatif logiciel : même série avec dernière valeur décalée de .01, attend 0 alerte. Ces contrôles ne sont pas preuves scientifiques. Reproduire deux fois sortie agrégée identique, rejeter fichier d'empreinte différente, vérifier nombre de fichiers, feuilles, fenêtres, comparaisons et alertes. Pas de valeurs, coordonnées de cellule ni identifiants individuels en sortie enregistrée (fichier source uniquement si alerte). Toute source absente ou hash erroné fait échouer l'exécution complète, pas d'échantillon substitué.

## Admission
Zéro alerte autorise uniquement la poursuite du contrôle de provenance ordinaire, jamais une admission. Une alerte empêche l'usage physiologique de la source jusqu'à justification. Le G-Index reste uniquement candidat au remplacement fonctionnel de VLamax ; les critères gelés existants (référence glycolytique indépendante, ancre aérobie spécifique sport, chronologie, validation individuelle externe, décisions coach) ne changent pas. Toute autre voie de données ouverte reste prioritaire ; aucune publication, transfert, contact ou modification stable/UI/Nolio/IA/DET/plans.
