# G-Index — crible primaire PeerJ 19788 (22/12/2026)

[Article, PMID 40755811](https://doi.org/10.7717/peerj.19788), nageurs compétitifs chinois, 24 annoncés (2×12), exercice **vélo ergomètre** 6×20 s all-out / 10 s repos, lactate basal et post 3/5/7/10 min, gaz, pré/post intervention de quatre semaines. Ne pas extrapoler à natation, cyclistes, historique libre ni à VLamax. Gel phase A [23c41b60](../research/historical-physiology/peerj19788_acquisition_protocol.md) avant valeurs; aucun fit.

## Acquisition effective et résultat
[Manifeste OA officiel PMC12318499.1](https://pmc-oa-opendata.s3.amazonaws.com/PMC12318499.1/PMC12318499.1.json) CC BY, non rétracté. Deux XLSM téléchargés (pas de macro exécutée), MD5 vérifiés.
|Fichier|Octets|SHA256|
|---|---:|---|
|peerj-13-19788-s001.xlsm|2993958|f8a71506497738f2c27956bd0ef1dfe39f15df1fc3c928372a44652d726c163d|
|peerj-13-19788-s002.xlsm|2984990|2f52fdc78bbceda7402a5f37748069a914ab93f24cd05b2624fbaa00281d6068|

- 24 feuilles chacune, **23/23 premières feuilles de contenu cellulaire identique** : ne pas compter comme deux cohortes.
- Dernière feuille S1 : 48 lignes numériques avec étiquette de groupe, quatre étiquettes distinctes. Dernière feuille S2 : 48 lignes avec VO₂ pré/post, quatre codes numériques répétés 12 fois chacun, donc pas 48 identifiants uniques. L'article rapporte 24 participants ; la relation 48 lignes/24 sujets n'est pas résolue. Ne pas sélectionner après résultats, ni apparier par ordre de ligne.
- En-tête explicite de nom détecté dans les feuilles communes : aucune identité exportée, aucune tentative de rapprochement nominatif. Fichiers retirés du scratch après audit, à ne pas réacquérir sans pièce nouvelle reliant les mesures sous clé pseudonyme.
- Aucun champ mécanique sprint frais/PMA et aucune clé adulte pseudonyme commune **attestés** par ce crible; aucune chronologie individuelle complète, ni référence indépendante antérieure/ultérieure admise. **0 paire admissible** (pas une preuve que les valeurs n'existent pas). 0 prédiction, erreur et couverture non calculables, 0 avis coach. G-Index non admis; aucune extension du périmètre.

Reproduction : télécharger les deux fichiers depuis les URL du manifeste dans un répertoire privé si la licence et la gestion des identifiants sont satisfaites, puis `python research/historical-physiology/peerj19788_acquisition_audit.py <répertoire-privé>` (openpyxl en lecture seule, empreintes exigées). Sortie exécutée :
```
sheet_counts 24 24
identical_first_23 23
energy_group_rows 48 distinct_group_labels 4
vo2_pre_post_rows 48 distinct_numeric_codes 4 multiplicities {12: 4}
direct_name_header_detected True
```
Audit exécuté sur fichiers réels; ce n'est pas une validation physiologique.

## Alternatives examinées dans la même passe (pas d'acquisition individuelle)
Europe PMC REST (OPEN_ACCESS:Y HAS_SUPPL:Y, sprint/Wingate, lactate/glycolytic) : 112 résultats, première page 100; variantes « raw data/individual data » 37, PLOS/PeerJ + oxygen uptake 28; recouvrements, pas 177 études uniques. DataCite : résultats 10/32, Quittmann 10.17632/ftrbvh82f6.1 déjà au registre (non réacquis). 
- 10.3390/metabo14100538 : skieurs, moyenne d'âge ~16,8, ancre tapis et lactate Wingate vélo, hors périmètre.
- 10.7717/peerj.17271 / 10.6084/m9.figshare.22306735.v4 : boxeurs, batterie de tests, mais pas de cible glycolytique indépendante concordante démontrée ni population adulte/endurance attestée. Non acquis.
- 10.3389/fphys.2026.1956423 : 48 adultes tennis, données sur demande, pas de contact. 10.3390/nu18203430 : 12 cyclistes, annexe graphique, données sur demande. 10.1016/j.redox.2023.102859 : données sensibles sur demande. 10.3390/nu18223851 : annexe régression, pas de paires ; 10.3390/jfmk11030335 : pas d'ancre indépendante. 10.1038/s41598-024-78916-z et 10.1186/s13102-025-01217-z : manifeste CC BY-NC-ND, aucune acquisition. 10.1371/journal.pone.0309529 : annexes acides aminés uniquement. 10.1371/journal.pone.0311833 : annexes lettres, pas de valeurs appariables.
Prochain : dépôt individuel d'endurance adulte vélo/CAP; éviter relecture des sources exclues; rechercher une clé pseudonyme stable, sprint maximal et ancre aérobie de même modalité antérieurs, lactate/énergétique distinct; gel comparateurs avant fit. Ni les codes de groupe ni les valeurs pré/post seules ne peuvent remplacer la preuve individuelle. Aucune modification du Compass, Brief, zones, hiérarchie, IA/DET, plans, Nolio, stable, fusion, activation ou déploiement.
