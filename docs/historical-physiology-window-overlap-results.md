# Chevauchement des fenêtres P30, P60 et P300 dans la première semaine

18 décembre 2026. **Sur les dix archives retenues, deux seulement fournissent trois maxima dont les fenêtres ne partagent aucun échantillon de puissance.** Le critère de faisabilité de 5/10 fixé avant calcul échoue. Six des huit triplets complets réemploient au moins un échantillon. Pour deux d’entre eux, la fenêtre de 30 s est entièrement incluse dans celle de 60 s, elle-même incluse dans celle de 300 s.

| Comparaison entre fenêtres gagnantes | Triplets concernés sur les 8 complets |
|---|---:|
| 30 et 60 secondes partagent des échantillons | 4 |
| 30 et 300 secondes partagent des échantillons | 3 |
| 60 et 300 secondes partagent des échantillons | 4 |
| Au moins une paire se chevauche | 6 |
| Les trois fenêtres sont disjointes | 2 |

Les trois premières lignes peuvent compter le même triplet. Le dénominateur de faisabilité inclut aussi les deux archives sans semaine ancrable. Les dix ZIP revérifiés correspondent aux empreintes OSF et au miroir officiel à la révision 351f8bcbc501db27c3b9b81a91752d6da4d4a3fc. Toutes les valeurs agrégées de l’étape 15 ont été reproduites avant interprétation, dont huit semaines ancrées, huit triplets et zéro triplet provenant de trois séances différentes. Aucun changement de semaine, de cohorte ou de départage après évaluation. [Étape 15](historical-physiology-weekly-power-inputs-results.md) · [Source CC0 et contrôle du miroir](historical-physiology-official-mirror-results.md)

**Portée pour la décision.** Dans les six triplets avec réemploi, le dossier ne peut pas compter les trois maxima comme trois observations disjointes. Le chevauchement peut être normal dans une courbe de puissance et n’établit pas à lui seul un biais du modèle. Pour les deux triplets disjoints, les intervalles sont distincts au sens des indices enregistrés. Leur maximalité, leur séparation par une récupération appropriée et l’absence de duplication entre enregistrements restent inconnues. Le fichier ne fournit ici ni référence VLamax appariée ni estimation de sensibilité, de biais ou de couverture physiologique.

**Méthode et reproduction.** Le [protocole](historical-physiology-window-overlap-protocol.md) est gelé au commit 82205e5aac1f3c746d8443b3f13270e6f3755231. Le calcul conserve en mémoire l’index de départ du premier maximum de chaque durée. Il compare des intervalles semi-ouverts dans la même séance et rend seulement les décomptes. Depuis `research/historical-physiology`, lancer `python goldencheetah_weekly_inputs.py osf.json athletes.parquet /chemin/archives --include-overlap` avec les fichiers de l’étape 7. Sans l’option, les sorties conservent le format de l’étape 15.

Les 27 tests des quatre suites GoldenCheetah antérieures et de la nouvelle suite ont réussi : `python -m unittest -v test_goldencheetah_field_pilot test_goldencheetah_mirror_audit test_goldencheetah_zip_loader test_goldencheetah_weekly_inputs test_goldencheetah_window_overlap`. Un contrôle supplémentaire par énumération directe sur 100 séries synthétiques (graine 16) a retrouvé les valeurs et indices retenus. Les tests portent sur le calcul, les huit triplets sur les données de terrain.

**Suite ouverte.** Rechercher des entrées datées issues d’efforts protocolés avec une FTP et une masse traçables et une référence lactate ultérieure chez les mêmes personnes. Conserver la provenance des fenêtres lors du futur contrôle d’admission et tester l’effet de leur dépendance sur des erreurs individuelles mesurées. Aucune priorité de coaching ou modification de plan ne se déduit de ces décomptes.
