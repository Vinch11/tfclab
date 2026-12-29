# R28 — Contrat catalogue injecté IA et signalements perdus entre fenêtres
Préenregistrement du 29/12/2026, main ad01e92b6ba3635c85a87af1ceb7eef97c4941e7, entrée brouillon f98c2439be257eb9a7056f07f6816d86caa56dc0. Suite distincte de R27 : provenance des fiches et remontée des alertes, non dose. Aucun humain, Nolio/Garmin, IA externe ni livraison.

## Hypothèse et critères
Chaque séance non-custom avec catalogId doit être comparée à l'union réellement injectée **pour sa fenêtre de génération** (contrat B5 actuel union des chunks internes, pas une nouvelle règle par chunk). Une carte autorisée ailleurs n'est pas preuve ici; une carte autorisée ici ne doit pas être rejetée parce que la dernière fenêtre ne l'a pas reçue. Une liste absente/vide est non vérifiable, pas conforme. Vérifier 100% des occurrences par oracle d'appartenance insensible à la casse, zéro faux positif et manquement sur cas vérifiables, 100% signalements non vérifiables; 100% conservation des alertes sport/objectif natives en numéros globaux corrects (sportObjective natif ne couvre que contamination trail), 100% couverture/immutabilité des entrées/structure. Comparer les contrôles natifs de chaque fenêtre, l'assemblage (champ utilisé par le viewer), B5 au moment du save/edit (liste dernière fenêtre) et naïve union de toutes les listes (contre-exemple). Le candidat doit être isolé, sans prescription/sauvegarde, sans extrapolation comportement de l'UI. B5 et validation de contenu catalogue sont distincts : une fiche existante compatible peut rester non attestée dans l'injection. Un échec de transport est une anomalie logicielle, non une erreur physiologique, et pas une fréquence réelle.

## Fixtures gelées
3 fenêtres de 2 semaines chacune (S1–2, S3–4, S5–6), une séance CAP mardi par semaine, durées 30 min, détails 30 min Z2, pas de calcul de dose/charge. Catalogue local de base (entrées exactes A=A_RUN_Z2_EASY, B=B_RUN_THRESHOLD, C=D_RUN_REGEN, D=C_RUN_STRIDES; uniquement pour classification B5; aucune allégation d'adéquation des contenus). Seules les listes injectées sont des fixtures, jamais réellement envoyées. Base listes [A], [B], [C], séances [A,A] ; [B,B] ; [C,C]. Objectif Marathon, cas K Trail; aucune donnée personnelle.
| Cas | Variation |
|---|---|
| A | Base distincte, toutes les occurrences admises localement |
| B | Toutes listes [A,B,C], séances base |
| C | Fenêtre 2 semaine locale 1 = C (autorisé plus tard) |
| D | Fenêtre 2 semaine locale 2 = D (jamais injecté) |
| E | Fenêtre 1 semaine locale 2 = B (autorisé ensuite) |
| F | Fenêtre 3 semaine locale 1 = A (autorisé auparavant) |
| G | Liste fenêtre 2 absente (undefined) |
| H | Liste fenêtre 3 vide [] |
| I | Fenêtre 2 semaine locale 1 custom ID D, détails «30 min Z2 + sentier technique» |
| J | S1, S3 et S5 custom sans ID, détails «30 min Z2 + sentier technique» chacun |
| K | Comme J mais objectif Trail (contrôle objectif natif) |
| L | W1 local 1 ID a_run_z2_easy; W2 local 1 custom ID D, détails neutres; W3 local 2 custom sans ID |

## Méthode
Exécuter extraits exacts checkB5, checkB5ToValidationIssues et validateSportObjective et mergeWindowIntoPlan, projection JSON native, avec catalogue de base exact local; map attribution vide (non généré, seulement diagnostic). Vérifier source réelle pour la déduplication B5/trace, windowRepairIssues (extrait exact), réécriture computeFinalValidationIssues qui ne recalcule pas B5 ni validateSportObjective, lastAllowedCatalogIdsRef remplacé à chaque preparation, et chemins de restitution/sauvegarde/édition. Pas de runtime React, catalogue complet, génération, save, export, B13–B15 ou checkSessionCatalogue; ne pas prétendre qu'aucune autre alerte ne survient. Tester un avertissement natif quota de contrôle via merge (local S2 de chaque fenêtre; marqueur indépendant) uniquement pour vérifier son transport, pas sa validité. Exécuter deux fois, vérifier SHA1 blobs et deux empreintes stdout, refus d'altération. Quantifier par cas/occurrence faux positifs, faux négatifs, non évalués, visibilité de B5 et sport/objectif, et prototype par provenance de fenêtre. Tous les cas ci-dessus inclus, pas d'ajustement à l'issue de l'essai. Aucun changement de code consommé/Brief/stable ni de seuils scientifiques.