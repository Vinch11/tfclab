# R-A2Z-16 — Un objectif triathlon ne doit pas devenir un diagnostic CAP à cause du bilan actif

**29/12/2026 — audit technique de qualité TFCL 2.1, risque élevé conditionnel.** Version de référence `main@ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, head brouillon initial `f000c91b90c957cb2f2f3386707d0d5d8ff55549`. [Protocole avant évaluation](tfcl-a2z-16-discipline-routing-protocol.md) gelé au commit `0b431af8f24e3435d9658dac927976cf7609e2a8`. [Runner isolé](../research/historical-physiology/tfclA2ZDisciplineRoutingAudit.mjs) `3ca77d947b753291523f81ad46b184ec98a22466`. Aucun athlète ni historique individuel, aucune donnée physiologique mesurée.

## Le point concret

Le Compass/dashboard détermine le mode CAP depuis l'objectif (RunningFocusMode), tandis que l'entrée commune du Brief IA et du plan IA utilise l'objectif **OU** le champ `sport_main === "run"` du bilan actif. Pour IM/703, le même bilan peut conduire à un diagnostic binaire différent : le dashboard conserve son itinéraire vélo principal (Compass triathlon affichant les deux disciplines), le Brief/IA bascule sur CAP. Le désaccord affecte le choix de source VLamax, du repère de tenue et de la branche FatMax ; le limiter perd même la branche FTP/kg sans recevoir VMA en compensation, car les cibles triathlon n'ont pas de VMA.

### Chaîne réelle vérifiée (main exact, lignes)
- `src/contexts/RunningFocusModeContext.tsx` provider → `getRunningFocusModeState(objectif)`, `state.isActive` ; `src/hooks/useDashboardAnalysis.ts` transmet `isRunningOnly` ; `src/lib/diagnostic/dashboardAnalysis.ts`: 49–57 override VLamax, 105/113 tenue et focus, 153 FatMax, 206–209 référence CAP distincte, 223–224 Compass triathlon. 
- `src/lib/diagnostic/athleteDiagnosticInput.ts`: 69–77 choix binaire, 83–90 override explicite, 120/128 repère de tenue et sport, 166 FatMax. `src/lib/vlamaxEffectif.ts`: 293–294 donne la priorité à l'override explicite, et `src/engines/diagnostic/computeDiagnostic.ts`: 195–197 réutilise le résultat précalculé, 91–116 le transmet avec sport et FatMax au limiter. 
- `src/lib/v2/unifiedLimiterDetection.ts`: 604–605 cibles natives, 615–617 sélection de la branche, 619–660 calcul aérobie. Avec sportFocus run et cible VMA absente, ni VMA ni FTP/kg n'est émis. `src/lib/aiBrief/briefLimiters.ts`: 27–39 calcul partagé puis sélection des limiteurs et politique sprint ; `src/pages/AITrainingPlanPage.tsx`: 1211–1222 même entrée, mais objectif de préparation explicite. Cet audit n'a PAS généré de plan ni exécuté le service externe/DET, ni quantifié une modification effective de rang ou de sprint policy. La divergence de leurs entrées communes est démontrée ; une extrapolation aux décisions finales reste une investigation.

## Résultat gelé

42 cas synthétiques : 36 combinaisons des neuf objectifs réellement proposés × quatre types de bilan, plus 6 sentinelles d'absence. 14 assertions par cas (six directement concernées par le défaut, huit témoins de protection et d'intégrité).

| Résultat | Natif | Candidat de recherche |
|---|---:|---:|
| Cas avec toutes les assertions | 36/42 | 42/42 |
| Assertions | 552/588 | 588/588 |
| Cas IM/703 perdant l'entrée FTP/kg au Brief/IA | 6/12 | 0/12 |
| Cas IM/703 utilisant le mauvais itinéraire CAP | 6/12 | 0/12 |
| Cas IM/703 avec valeur CAP seule et absence de valeur vélo où la route CAP transmet la sentinelle opposée | 2/2 | 0/2 |
| Cas CAP conformes (objectif explicite, quatre StartToRun sans cible VMA) | 30/30 | 30/30 |
| Compass conserve triathlon et référence CAP séparée | 12/12 | 12/12 |
| Entrées inchangées | 42/42 | 42/42 |

Exemple de trace synthétique IM, bilan sport_main run, valeur sentinelle vélo 0,32 et CAP 0,61 (ces nombres **ne sont ni des VLamax évaluées, ni des catégories ou normes**). Dashboard : focus bike/override velo, sélection 0,32, branche FTP/kg, tenue à référence vélo et appel FatMax. Natif Brief/IA : focus run/override cap, sélection 0,61, tenue repère CAP, aucun FatMax, **aucune expression aérobie**. Candidat : mêmes sélections que dashboard, CAP séparée au Compass. Dans les deux cas de donnée vélo manquante mais CAP disponible, le candidat ne sélectionne pas la sentinelle CAP ; en absence des deux, garde la sélection vélo sans valeur. La démonstration concerne le routage, non la capacité éventuelle de l'estimateur réel à produire une valeur à partir d'autres données.
 
### Solution proposée, uniquement dans le runner

Pour les objectifs explicites du formulaire, remplacer le sélecteur de l'entrée commune uniquement par `isRunningFocusModeActive(obj) ? "run" : "bike"`, même fonction native que le contexte dashboard. Conserver la distinction « focus diagnostic binaire » et « sport du Compass » : le triathlon continue d'afficher ses disciplines séparées et le bilan CAP n'est pas effacé. Ne pas généraliser à un objectif inconnu, une préparation atypique multi-objectifs ou un ordre manuel du coach avant vérification ; aucune décision de classement, de charge, de zone ou de sprint autorisée automatiquement. Une Signature TFCL, même renommée, doit d'abord conserver une modalité et une provenance correctes ; aucune adoption du candidat C0/C1 ici.

## Reproduction et portée

1. Obtenir localement les 21 fichiers exacts de main `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7` (manifest SHA Git dans le runner ; ne pas substituer la branche PR ancienne).
2. Depuis le brouillon : `node --check research/historical-physiology/tfclA2ZDisciplineRoutingAudit.mjs`, puis `node research/historical-physiology/tfclA2ZDisciplineRoutingAudit.mjs /chemin/vers/sources-main > audit.json` (Node 24.24.0). Le runner charge modules natifs purs avec TS strip ; retire un import de type TS, adapte les chemins, extrait exactement les branches des consommateurs et du limiter et les atteste par hash. Les adaptateurs sentinelles VLamax, fieldHold et FatMax tracent le choix de discipline/repère ; ajustement d'âge et poids de la branche expression sont des adaptateurs identité pour la sélection, aucun statut quantitatif évalué. Le code de projection CAP a été remplacé par ses lignes natives exactes après la première exécution, sans changer aucune sortie ni cas.
3. Deux exécutions finales bit à bit identiques, SHA256 `b5df839545305368c895c900dc24dff135714df985c3dafb6f3d14dcdd2c5292`. Altération d'un blob par ajout de fin de ligne : exit 1, stdout 0 octet. Les appels Brief/IA et le transport limiter ont été vérifiés statiquement sur les sources, non exécutés en application complète. Aucune DB, UI, Nolio, service IA externe, pipeline DET ou intégration réelle.
4. Le comparateur est la logique native actuelle, et le critère un invariant de type (pas une fréquence de risque, ni une erreur physiologique, ni une validation de plans/coaching). Pas de contrôle des hypothèses des cibles physiologiques historiques ici. Les critères scientifiques demeurent intacts.

**Pour Vince avant bilan :** si la préparation est IM/70.3 et le dernier bilan porte seulement sur la CAP, vérifier que les entrées vélo (FTP/kg, référence de tenue, origine de l'estimation) sont correctement présentes dans le diagnostic utilisé pour rédiger le plan ; comparer avec le Compass, ne pas utiliser une hypothèse CAP comme substitut d'un manque vélo. Si divergence, revue manuelle et aucune prescription fondée sur le facteur contradictoire. Le stable n'est pas corrigé ici. Prochain risque utile : cohérence de source VLamax/VO₂ par sport dans l'export/diagnostic lorsque la discipline est effectivement concordante (données manquantes ou provenance contradictoire), ou frontière correspondante DET ; puis rassembler les risques critiques et contrôles coach avant le 01/01 sans généraliser les tests à l'efficacité réelle.
