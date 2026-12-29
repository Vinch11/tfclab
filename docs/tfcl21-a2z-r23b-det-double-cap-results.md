# R23b — un prototype de transmission des disponibilités rend 6/8 cas DET générables, sans admission

[Protocole avant évaluation](tfcl21-a2z-r23b-det-double-cap-protocol.md) c96a2438 ; [prototype](../research/historical-physiology/tfcl21DetDoubleCapPrototype.mjs) 513aae13, [native R23a](tfcl21-a2z-r23-det-race-calendar-results.md). Même 8 cas synthétiques **de développement**, pas un échantillon réservé. Substitutions uniques sur une copie de l'archive décompressée, en mémoire, avec empreintes natives et runner strictement vérifiés. Propagation de l'option Ya→Xs, conservation dans quota, garde avant ajout dans Iu et Sp. Ni fichier de worker modifié dans Git ni export du prototype.

| Cas | Natif | Candidat | Doubles S1→S6 | S1→S6 séances course incluse |
|---|---|---|---|---|
| C0 | refus | plan | 2,2,2,1,2,2 | 8,8,8,6,7,7 |
| C1 | refus | plan | 2,2,2,1,2,2 | 8,8,8,6,7,7 |
| C2 | refus | plan | 1,1,1,0,2,2 | 7,7,7,5,7,7 |
| C3 | refus V3 | refus V3 | 0,0,0,0,1,1 | 6,6,6,4,6,6 |
| C4 | refus | plan | 2,2,2,1,2,3 | 8,8,8,6,7,8 |
| C5 | refus | plan | 2,2,2,1,2,3 | 8,8,8,6,7,8 |
| C6 | refus | plan | 1,1,1,0,1,1 | 7,7,7,6,6,6 |
| C7 | refus V3 | refus V3 | 0,0,0,0,0,0 | 6,6,6,4,5,5 |

- 8/8 réponses, 10 traces initiales (60 semaines avec reprises) et 6 finales (36 semaines) : **0/96 semaines hors plafond**. 6/6 plans date de compétition correcte; 6/6 au plus 9 h connues par semaine, durées structurées cohérentes selon contrôles R22, limites de revue inchangées; 5/6 avec un bloc de durée inconnue signalé (C0, C1, C4, C5, C6), donc volume total non certifié chez ces 5. Les 2 refus V3 restent inchangés, pas de remplacement du limiteur.
- 234 cibles de composantes absolues toutes finies, strictement positives et ordonnées; 382 occurrences structurées; le vélo donne des watts et la CAP des sec/km, avec source athlete_reference_with_doctrine_model. **0/6 plans avec cible absolue structurée de natation dans les composantes inventoriées, malgré CSS renseignée** : cela ne démontre pas l'absence de toute information textuelle, mais aucune affirmation de transport CSS n'est permise. Pas de preview de la copie modifiée (version interne héritée non authentique), ni test de révision FTP/CP/CSS.
- **Réserve importante** : C0/C1 S6 passent de 9 à 7 séances, C6 de 8 à 7 en S1–3; C0/C1/C2/C6 sans vélo autonome en S6 (course triathlon présente). Le calendrier est faisable au regard des caps, pas certifié conforme aux planchers sportifs ou optimal pour l'affûtage; les quotas exacts avant/après n'ont pas été enregistrés par le runner. Aucun plan ne doit être autorisé sur cette seule base. La correction peut déplacer le risque d'un refus tardif vers une composition insuffisante. Niveau de preuve : garde technique corrigée sur développement, non-admission.
- Prochain contrôle : figer une matrice réservée par sport et niveau, capturer quotas/planchers et déficit réel vs disponibilité dès le placement, préserver le refus si déficit non résolu; vérifier cible natation CSS et unités, changements FTP/CP et non-régression CAP. Comparer à l'IA source et ses garde-fous de restitution, sans appel externe. Ne pas modifier le Brief.

Reproduction : `node research/historical-physiology/tfcl21DetDoubleCapPrototype.mjs <racine archive exacte> research/historical-physiology/tfcl21DetRaceCalendarAudit.mjs > r23b.json`. Node --check OK; SHA256 sortie locale 000f8f93fbd706d8b17a615ec4bb64e92eea9b9456bf944e419868d6bb66e46a. Une série, pas de preuve de reproductibilité inter-machine. Aucune donnée humaine, aucun déploiement, activation, envoi ni changement stable/Brief/plans.
