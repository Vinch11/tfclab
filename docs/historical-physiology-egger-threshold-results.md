# Étape 85 — répétabilité réelle de lactatémie vélo au même niveau

20/12/2026, recherche uniquement, **NO-GO**. Nouvel ensemble primaire acquis : Egger F, Meyer T, Hecksteden A, PLoS ONE (2016), [article DOI](https://doi.org/10.1371/journal.pone.0165010), [S1 Data](https://doi.org/10.1371/journal.pone.0165010.s001), CC BY. 15 hommes entraînés adultes, 6 route, 5 VTT, 4 triathlètes, Saarbrücken. GXT avant séances de charge constante, 100 W +50 W/3 min ; séances constantes de 60 min, espacement ≥48 h, ordre randomisé. Comparer les visites par étiquette du fichier, **pas** selon une chronologie individuelle non fournie. Protocole gelé `1b7e1c2c`, cartographie en-têtes masqués `9d37ffce`, runner gelé `44f9d914`, [protocole](historical-physiology-egger-threshold-protocol.md).

## Résultat direct (15/15 appariés)

| Critère fixé | Résultat individuel agrégé | Tri |
|---|---:|---|
| Bracket IAT↔charge stable/instable intégralement vérifiable, n=15 | 0/15 : 60 min manquantes aux 15 charges au-dessus de l'IAT; W4 GXT non reconstructible | Non évaluable (admission échoue) |
| Concordance répétée du statut lactate stable (<1 mmol/L entre min 10 et 60), n≥14/15 | 13/15 (86,7 %, IC95 % exact 59,5–98,3 %). 12 deux stables, 1 deux instables, 2 discordants (première table stable, seconde non) | Échec |
| Différence des moyennes lactate répétées à même W, n≥14/15 dans ±1 mmol/L | 12/15 (80 %, IC95 % exact 51,9–95,7 %) | Échec |
| MAE moyenne lactate ≤0,5 mmol/L | 0,607; RMSE 0,733; biais +0,033; LOA descriptives −1,451 à +1,518 | Échec |

Pour les 12 paires avec ≥3 autres personnes au même W : moyenne de lactate de la première table conservée, MAE 0,642 contre moyenne de groupe LOAO 1,315 mmol/L (RMSE 0,783 contre 1,692). L'individualisation par observation répétée fait mieux que la moyenne de groupe sur ces cas, mais ne satisfait pas le tri absolu. La moyenne publiée est utilisée telle quelle ; ce n'est pas le critère de stabilité 10→60. 14/15 ont les 3 charges inférieures stables sur les valeurs tabulées. La publication rapporte une confirmation du cadre IAT/MLSS, mais nous ne pouvons pas reconstruire la référence complète de 60 min au niveau supérieur; les cellules manquantes ne doivent pas être assimilées à stabilité ni à épuisement. Les lactates sont arrondis au dixième et le seuil strict peut être sensible à cet arrondi. Aucune erreur IAT−MLSS ni couverture estimée. LOA descriptives, pas intervalle de prédiction. Pas de W4/FTP/CP/VO2peak/VLamax déduits.

**Implication coach :** même une séance locale standardisée à charge identique ne garantit pas une nouvelle réponse lactate stable. Conserver la date, la durée et les observations avec leur statut ; ne pas présenter cette charge comme MLSS exacte, ne pas déduire une zone, une prescription ou un limiteur. Ce résultat porte uniquement sur l'accord des observations répétées à charge constante dans ce laboratoire, pas le moteur historique ni la décision de coaching. Le Brief descriptif actuel conserve déjà ce verrou; aucun changement d'interface ni nouveau test fictif nécessaire.

## Reproduction
```sh
# dossier local privé, télécharger le supplément officiel sous CC BY
curl -L 'https://journals.plos.org/plosone/article/file?type=supplementary&id=10.1371/journal.pone.0165010.s001' -o egger.pdf
sha256sum egger.pdf
python -m py_compile research/historical-physiology/egger_threshold_repeat.py
python research/historical-physiology/egger_threshold_repeat.py egger.pdf > report.json
python research/historical-physiology/egger_threshold_repeat.py egger.pdf > report-repeat.json
cmp report.json report-repeat.json
```
PDF SHA256 `770da9a85fbd6df3cbf6ad089522bf240c039aa77b2648f1ade33ed881c3e1df`; runner SHA256 `a1aeeef01365f1031b1132e98dce589fc2eb62b3901e3151cad761d02d392512`; agrégats SHA256 `f024f625ec31f5b719e8be62067e301fa537bea405173adec29bd80944433f80`. Compilation et 2 exécutions identiques vérifiées. Parseur vérifie empreinte, unicité/completude des identifiants par table, positions des cellules manquantes. Aucun dossier individuel, PDF ou extrait de données dans Git. Aucun appel Nolio ni changement Compass/IA/DET, aucune mise en production.

## Prochaine action
Priorité VLamax historique antérieur apparié indépendante inchangée, aucun nouveau cas admissible cette passe. Archive Trinity originale pour pilote gelé vélo de l'étape 83 encore HTTP 403 (une tentative, aucune autre archive substituée). Chercher une nouvelle cohorte avec vraie référence et données individuelles, idéalement longitudinales, et maintenir la revue humaine aveugle scellée (aucune note reçue). Pas de finalisation scientifique.
