# VLamax vélo : disponibilité des puissances observées la première semaine

18 décembre 2026. **Huit des dix archives GoldenCheetah présélectionnées permettent d’extraire une puissance moyenne maximale observée sur chacune des durées de 30, 60 et 300 secondes. Dans aucun de ces huit cas les trois maxima ne proviennent de trois séances distinctes.** Le critère de faisabilité d’extraction (au moins cinq archives) est atteint. Aucun de ces maxima ne porte à lui seul la preuve d’un effort maximal volontaire.

Le [protocole](historical-physiology-weekly-power-inputs-protocol.md) a été gelé en d9e4012a8bed7ce92572de276e5a073f83df280e avant ce calcul. Les résultats du pilote sur deux fenêtres de 90 jours étaient déjà connus. Ici, une seule semaine est examinée par archive, à partir de minuit le jour de la première séance cycliste appariée contenant une fenêtre de 180 s. Le point de décision est simulé en fin de semaine ; il ne correspond à aucun prélèvement. La date de départ dépend de la présence du signal. Cette sélection favorise l’observation des puissances chez les archives ancrées.

| Contrôle | Nombre d’archives |
|---|---:|
| Échantillon initial conservé ; empreinte des octets et métadonnées du miroir concordantes | 10/10 |
| Semaine ancrable | 8/10 |
| Fenêtre de 30 s, de 60 s, de 300 s, respectivement | 8/10, 8/10, 8/10 |
| Trois maxima disponibles dans la même semaine | 8/10 |
| Trois séances sources différentes pour les trois maxima | 0/8 triplets |

Le dénominateur principal inclut les deux archives sans ancrage. Le chargeur fixe le sport à partir des métadonnées et exige un canal puissance déclaré. La semaine est définie sur l’horodatage du nom de fichier apparié par le chargeur ; un changement de fuseau ou de décalage peut affecter les limites calendaires. Aucune séance dépassant la coupure n’est retenue. Les fenêtres sont contiguës, avec un échantillon par seconde, sans interpolation. L’égalité entre deux maxima privilégie la séance antérieure. Une même séance peut contenir plusieurs efforts ou des fenêtres qui se recouvrent. Le décompte des séances ne permet pas de trancher entre ces situations.

**Portée scientifique.** Le contrat du [modèle de la branche examinée](https://github.com/Vinch11/tfclab/blob/222e12c2eae35d1480582ac0636574c8e1434c4c/src/lib/v2/maderInverseFitJoint.ts) exige aussi une FTP et une masse. Leur provenance, la maximalité des efforts, leur indépendance et la comparabilité à la semaine de référence n’ont pas été établies ici. Il manque le test lactate apparié pour évaluer la prédiction de VLamax. Le modèle n’a produit aucune estimation dans cette étude. Aucune MAE, couverture d’intervalle, hiérarchie des limiteurs ou simulation de plan n’en découle. Le résultat distinct du pilote temporel CP reste une paire admissible sur dix.

**Source et reproduction.** Originaux GoldenCheetah OpenData, CC0, copies locales des dix ZIP fixés à l’étape 7. Aucun nouveau tirage. Les octets de chaque ZIP ont été revérifiés contre OSF et le Parquet du miroir officiel, à sa révision et son empreinte gelées. Le nouveau programme vérifie aussi l’empreinte de la liste ordonnée des dix condensats afin que toute substitution échoue. [OSF](https://doi.org/10.17605/OSF.IO/6HFPZ) · [Dossier de provenance et préparation des fichiers](historical-physiology-official-mirror-results.md)

Depuis `research/historical-physiology`, lancer `python goldencheetah_weekly_inputs.py osf.json athletes.parquet /chemin/archives` et `python -m unittest -v test_goldencheetah_weekly_inputs test_goldencheetah_field_pilot test_goldencheetah_mirror_audit test_goldencheetah_zip_loader`. Sous Python 3.12.16, les cinq nouveaux tests et les dix-huit tests antérieurs ont réussi. Deux exécutions sur les ZIP, avant et après ajout du contrôle de l’ordre exact par empreinte, ont donné des sorties agrégées identiques.

**Étape ouverte.** Chercher une cohorte indépendante qui relie ces entrées antérieures à des efforts vérifiés, une masse et une FTP datées et un prélèvement sprint/lactate ultérieur selon un protocole comparable. Geler sur ce périmètre le modèle, les intervalles et les tolérances avant lecture des résultats. L’abstention pour la VLamax historique et les décisions de plan dépendantes reste nécessaire.
