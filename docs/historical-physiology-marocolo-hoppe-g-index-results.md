# G-Index — contrôle de l'entrée sprint GPS et stabilité de la référence lactate de circuit (22/12/2026)

**Pas de G-Index admis.** Deux sources nouvelles, non répétées après crible du registre (DOI/titre/auteurs). Aucun changement du classement ni de l'interface, aucun accès Nolio/Garmin. La question est très ciblée : une référence ou une entrée historique qui n'est pas appariable/reproductible ne doit pas être promue en étiquette glycolytique. Les résultats restent spécifiques au protocole ; les deux études ne constituent pas une calibration physiologique du G-Index.

## 1. Hoppe et al. (2018), Allemagne — données réellement acquises, aucune paire critère identifiable

- [Article](https://doi.org/10.1371/journal.pone.0192708), [S1](https://doi.org/10.1371/journal.pone.0192708.s001). Six hommes sports collectifs, 10 répétitions d'un circuit instrumenté avec sprint rectiligne de 30 m; Vmax théorique modélisée à partir des capteurs et d'un chronométrage indépendant publié dans l'article. Pas de MSS lancée directement mesurée. [Gel](../research/historical-physiology/hoppe_sprint_input_protocol.md) commit `574e16cc5cbaf5731bd67c7b780d0b9271c78891` avant accès au fichier.
- Manifeste [PMC OA Cloud](https://pmc-oa-opendata.s3.amazonaws.com/PMC5805339.1/PMC5805339.1.json) : CC BY, non rétracté ; [fichier](https://pmc-oa-opendata.s3.amazonaws.com/PMC5805339.1/pone.0192708.s001.xlsx), 78 134 octets, MD5 `abcedf8180ec5a37fe1c3c6450c4ee3c` conforme, SHA256 `5551d3d38a599eda3fc330835c64054264904b1f958f850d25f813e8216bf5bc`.
- Trois onglets : 10 Hz GPS 108 lignes (2 identifiants **d'appareil**, 53/55), 18 Hz GPS 96 (46/50), 20 Hz LPS 101 (50/51). Au total 305 enregistrements instrumentaux, **0 paire admissible** : colonne Device uniquement, pas de clés sujet/essai et aucune mesure de référence chronométrique dans le classeur. Les enregistrements ne sont pas 305 athlètes. Le critère publié dans l'article n'est pas accessible individuellement dans ce fichier. Impossible d'évaluer erreur d'entrée, biais de sélection du meilleur sprint ou couverture/équivalence selon gel. Pas de substitution d'un autre capteur au critère.
- Conséquence : ne pas admettre l'équivalence d'un pic GPS historique à une MSS validée à partir de cette source. Ce n'est pas un verdict négatif contre les GPS modernes ; l'évaluation est **non réalisée**.

## 2. Marocolo et al. (2017), Brésil — 13 adultes appariés, transfert de lactate de circuit

[Article](https://doi.org/10.7717/peerj.4118), [gel](../research/historical-physiology/marocolo_yoyo_lactate_protocol.md) `f21e6261ed0fa5eede134f6e3a608a0e624348b5` avant téléchargement. Crossover randomisé contrôle/sham/IPC, 3–5 jours entre visites, 13 footballeurs amateurs; YoYoIE2 progressif, mesure capillaire à 4 min de fin de l'effort. Il ne s'agit pas d'un sprint isolé, d'une lactatémie de pic garantie, d'une VLamax, d'une ancre VMA ni d'une fraction glycolytique. La distance parcourue est un résultat mécanique de test intermittent, pas MSS. Le « contrôle → » indique la condition de référence et non l'ordre réel des visites.

[Manifeste](https://pmc-oa-opendata.s3.amazonaws.com/PMC5712465.1/PMC5712465.1.json) CC BY, non rétracté ; [S1 XLSX](https://pmc-oa-opendata.s3.amazonaws.com/PMC5712465.1/peerj-05-4118-s001.xlsx), 16 660 octets, MD5 `7a097193724443f7bca801760ec4b196` conforme ; SHA256 `cfc08dabf1b3ec6c07f4ed2022f8e3c35b6b211c96c83f73c11e48c54046a93c`. Une feuille Plan1 ; 13 lignes sujet numérotées explicites, âge en colonne H, performances par condition B:D, lactate M:O (PCI=IPC, SHAM, CON), lignes de résumé exclues ; deux autres onglets vides. **13/13 adultes**, aucune exclusion ou donnée nécessaire manquante pour les deux comparaisons. Aucun appariement par ordre entre onglets, aucune réidentification, ni donnée individuelle dans Git.

Validation leave-one-athlete-out, même 13 individus pour les quatre comparateurs. B0 moyenne de référence des autres participants, B1 report de la valeur individuelle mesurée au contrôle, B2 ridge standardisé sur distance cible, M1 B2 + distance et lactate contrôle. B2/M1 utilisent la distance contemporaine → ne constituent pas une estimation historique. B1/M1 utilisent un résultat sanguin de recherche, non une proposition de prélèvement client. Aucun réajustement des critères après score.

| Condition cible | Modèle | MAE | Biais | RMSE | à ±1 | Couverture | Largeur médiane |
|---|---|---:|---:|---:|---:|---:|---:|
| Sham | B0 | 2,690 | 0,000 | 3,173 | 2/13 | 12/13 | 12,491 |
| Sham | B1 | 2,769 | +1,292 | 3,303 | 2/13 | 12/13 | 13,400 |
| Sham | B2 | 2,903 | +0,014 | 3,428 | 2/13 | 12/13 | 13,901 |
| Sham | M1 | 3,035 | +0,253 | 3,603 | 2/13 | 12/13 | 14,201 |
| IPC | B0 | 2,191 | 0,000 | 2,795 | 4/13 | 12/13 | 11,545 |
| IPC | B1 | 3,054 | +1,608 | 3,662 | 4/13 | 12/13 | 15,600 |
| IPC | B2 | 2,480 | −0,039 | 3,102 | 5/13 | 12/13 | 11,095 |
| IPC | M1 | 2,800 | −0,057 | 3,434 | 3/13 | 12/13 | 13,682 |

Unités des erreurs et largeurs : mmol/L. Intervalles résiduels à 90% exploratoires, LOAO imbriqué, couverture 12/13 = 92,31% dans tous les cas, IC binomial exact 95% 63,97–99,81% (n petit et résidus LOAO dépendants : IC descriptif seulement). Très grande largeur, non utilisable comme précision individuelle. B0 meilleur dans les deux comparaisons. M1 dégrade MAE de **12,84%** (sham) et **27,82%** (IPC), 4/13 et 5/13 strictement améliorés, **2/7 critères gelés** dans chacune (biais et couverture uniquement), 0/2 atteignent le gain requis 15%. Même B1, véritable observation de lactate au contrôle, échoue au critère individuel dans ces deux conditions. Pas de lien causal attribué à IPC, ni interprétation d'une p-valeur non significative comme équivalence. Ce n'est pas un test-retest identique, la variation de distance et de condition contribue potentiellement au désaccord. Aucun centre indépendant réservé; aucun test de décision coach, ni incidence sur un plan.

## 3. Reproduction et isolation

[Runner](../research/historical-physiology/marocolo_hoppe_input_audit.py) verrouillé `723a6fdbea7a561fcb2028a652e0d556a3a5aec0` après lecture des en-têtes et avant toute erreur/score. Python 3.12.16, NumPy 2.3.5, SciPy 1.17.0, openpyxl 3.1.5. Obtenir les deux fichiers OA aux URL ci-dessus, vérifier les empreintes, les conserver hors Git. Commande depuis la racine :

```sh
python research/historical-physiology/marocolo_hoppe_input_audit.py --hoppe /chemin/prive/pone.0192708.s001.xlsx --marocolo /chemin/prive/peerj-05-4118-s001.xlsx
```

Deux sorties JSON agrégées identiques octet pour octet, SHA256 `ba629968f7ee983dd097d469048bc21b87f3c025fdff6420cf24f52d952157c1`. Compilation Python réussie ; empreinte erronée rejetée avant analyse. Ni archive individuelle ni résultats par sujet versionnés. Ce sont des contrôles reproductibles, pas des preuves d'admission.

## 4. Décision de recherche (pas décision d'entraînement)

Lactate à un temps post-effort de circuit ne doit pas devenir une étiquette glycolytique stable pour apprendre sur historique. L'échec est strictement limité à ce protocole/échantillon ; il ne valide ni n'invalide le G-Index sur référence PCr-La-O₂ distincte ou lactates de sprint standardisé. La lacune prioritaire reste **association individuelle de courts maximaux fiables + ancre aérobie indépendante même sport + référence glycolytique spécifique séparée**, puis avis coach indépendant daté. Les pistes Lan 2025 PMC12489132, soccer PMC13075250, SIT/BFR PMC13370709 sont sur demande (ne pas les acquérir), du Plessis/Dunst/Falk Neto/Chen déjà recensés (ne pas répéter). Piste nouvelle Bennett 2024 DOI 10.1371/journal.pone.0306062, S1 disponible en principe, mais terminal speed tapis seulement, aucun sprint ni ancre VO₂ gaz attesté : non prioritaire tant que voie G-Index directe ouverte. Ne pas répéter Marocolo/Hoppe sans pièces réellement nouvelles. Pas de norme, score, hiérarchie, testing automatique ou prescription. VLamax documentée distincte et toutes autres métriques TFCL 2.1, verrous, démo existante et critères d'admission inchangés. Aucun accès Nolio ni écriture, aucun contact, transfert, fusion, activation ou déploiement.
