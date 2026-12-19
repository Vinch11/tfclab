# Étape 37 — Ce que le coach gagne en relisant le fichier vélo entier

Dans les deux nouvelles fenêtres temporelles, **la suite d’un enregistrement existant a résolu 9 des 11 lectures restées en suspens après le préfixe**. Dans les neuf cas, elle a permis de confirmer l’absence de passage dans le fichier. Les quatre passages positifs étaient déjà visibles au premier examen. Le critère préenregistré d’au moins **un passage positif supplémentaire n’a donc pas été atteint**. Aucun nouveau test physique ne fait partie de ce parcours documentaire. [Protocole gelé avant évaluation, d4842f6f](historical-physiology-retrieve-suffix-protocol.md)

## Qu’a-t-on effectivement relu ?

Le calcul a vérifié les empreintes des archives réservées de rang 2, 4, 6, 8 et 10 du manifeste des dix archives GoldenCheetah. Pour les semaines 3 et 4 après l’ancrage fixé, six des dix périodes contenaient des séances vélo rattachées, deux étaient vides et deux inaccessibles. Trois archives ont contribué 17 enregistrements aux comparaisons. Les comparaisons ne portent que sur la bande cycliste de 190–210 W et des passages d’au moins 30 s à 1 Hz. [Source publique CC0](https://huggingface.co/datasets/GoldenCheetah/opendata-test)

| Lecture des 1 200 premiers échantillons au maximum | Référence sur le fichier entier | Séances |
|---|---|---:|
| Passage visible | Passage confirmé | 4 |
| Fichier achevé, absence étayée | Absence confirmée | 1 |
| Fichier achevé, signal insuffisant | Indéterminé | 1 |
| Lire la suite existante | Absence étayée dans le fichier | 9 |
| Lire la suite existante | Signal encore insuffisant | 2 |
| Lire la suite existante | Nouveau passage confirmé | 0 |

La décision d’existence était documentée pour 5/17 fichiers dès la première lecture et pour 14/17 après consultation du fichier entier. Trois restent indéterminés. Aucune conclusion négative anticipée sur les onze préfixes tronqués. Les observations positives du préfixe étaient corroborées dans 4/4 cas. Le calcul du fichier complet et le rejeu séquentiel distinct ont concordé sur les 17 séances. Aucune séance sélectionnée ne débordait de la fenêtre ; l’abstention en cas de dépassement a été vérifiée uniquement par test logiciel. Le contrôle des dates porte sur l’horloge de l’archive. Aucun passage positif nouvellement récupéré dans les trois archives contributrices.

## Limites pour l’usage en coaching

Les deux lectures portent sur la même mesure de puissance. La fin de fichier était connue dans l’expérience. Si l’API ne certifie pas cette fin, un extrait vide de passage reste un extrait. Les semaines sont nouvelles pour cette question, les athlètes proviennent d’archives déjà explorées. Les séances imbriquées dans trois archives ne représentent pas 17 évaluations indépendantes d’un coach. La nouvelle lecture ne mesure ni le nombre de tests physiques réellement évités ni la justesse d’un changement de plan. Une absence dans la bande ne renseigne ni sur la durée soutenable au seuil ni sur la VLamax.

**Reproduction.** Depuis `research/historical-physiology`, lancer `python -B -m unittest -v test_coach_file_retrieval` puis `python -B coach_file_retrieval.py /chemin/osf.json /chemin/archives`. Cinq tests unitaires réussis, dont un passage positif qui traverse la limite des 1 200 points et un refus sur séance dépassant la coupure de fin. Le script ne sort que les décomptes agrégés. [Prototype](../research/historical-physiology/coach_file_retrieval.py) · [Tests](../research/historical-physiology/test_coach_file_retrieval.py)
