# Registre de preuves — candidature coach, revue du 18 décembre 2026
**Aucun usage prescriptif admis.** Registre de lecture des résultats, distinct des fixtures de betaScientificAcceptance. Les versions ci-dessous renvoient aux fichiers et prototypes de la révision 0bbc2788ad4c29a695653e53f5360b620ba613bd, sauf le contrôle du miroir ajouté à l'étape 7. Aucune revue indépendante de décisions passée. Le besoin de testing constitue un verrou, y compris sans historique.

| Cible et sport | Protocole, population, version | Résultat et statut | Preuve / blocage |
|---|---|---|---|
| Accumulation sanguine lactate CAP | Sprint 100 m, 16 participants Quittmann, prédicteur T2 vers référence T3 | MAE 0,106 mmol/L/s, baseline 0,147 ; exploration intra-cohorte | [Étape 2](historical-physiology-validation-stage2.md). Validation autre centre, historique préalable et intervalle individuel manquants |
| Accumulation sanguine lactate vélo | Sprint 10, 15 ou 30 s séparément, 13 hommes Porter & Langley, LOAO | MAE par durée 0,127 / 0,150 / 0,031 mmol/L/s ; pas d'usage individuel | [Étape 3](historical-physiology-dqi-beta-stage3.md). Conventions distinctes, incohérences source, pas de validation temporelle/externe |
| Accumulation sanguine lactate vélo, persistance de la référence | Harnish et al. (2023), deux sprints de 15 s, 18 H/12 F, A1 ; protocole 253fc37c | 30 paires ; MAE 0,162, RMSE 0,190, biais +0,038 mmol/L/s ; limites −0,333 à +0,409 | [Étape 8](historical-physiology-vlamax-transport-results.md). Référence calculée sur tests ; transport Porter non exécuté, couverture inconnue, historique libre absent. Décisions verrouillées |
| Traçabilité arithmétique de la référence vélo 15 s | Harnish A1, mêmes 30 participants, 2 visites chacun, protocole c1d3c47, XML à empreinte verrouillée | 60/60 taux sanguins compatibles avec la formule et les arrondis ; écart nominal absolu maximal 0,000500 mmol/L/s | [Étape 9](historical-physiology-vlamax-reference-audit-results.md). Contrôle de source uniquement ; aucune preuve supplémentaire de précision prédictive, d’indépendance du temps alactique ou de validité d’un limiteur. |
| CP et W′ vélo | 3 efforts 12/7/3 min répétés, 10 hommes entraînés Triska | Les limites test–retest dépassent ±10 W et ±2 kJ | [Étape 5](historical-physiology-cp-repeatability-results.md). Répétabilité de paramètres ajustés, sans transfert historique établi |
| MMP vélo 300/1200 s, CP/W′ ajustés | GoldenCheetah libre, dix archives de convenance, deux fenêtres de 90 jours | 1/10 paire future, 0 double ajustement ; critère de 5 échoué | [Étape 7](historical-physiology-official-mirror-results.md). Performance observée uniquement |
| Découplage cardio/puissance vélo | Même cohorte, fenêtres stables de 1200 s | 0/917 séances strictes ; aucun score de durabilité autorisé | [Étape 7](historical-physiology-official-mirror-results.md). Référence physiologique pré/post absente |
| VO2peak vélo / CAP | Trinity GXT adultes, 258/243 tests respectivement, version primaire | MAE 3,30 / 3,30 mL/kg/min ; demi-largeurs internes 13,75 / 9,93 | [Étape 4](historical-physiology-external-aerobic-results.md). Biais CAP +2,83, transfert intercentre et terrain en attente |
| Tlac vélo / CAP | Rupture segmentée des GXT Trinity, modèle primaire | MAE 0,162 W/kg / 0,214 km/h | [Étape 4](historical-physiology-external-aerobic-results.md). Aucun reclassement comme LT1, LT2 ou MLSS |
| LT1, LT2, MLSS (chacun, vélo et CAP) ; économie (chaque sport) | Aucun protocole candidat et population de déploiement admis pour ces cibles | Testing spécifique ou décision verrouillée | Pas de transfert de Tlac, CP/CS ou d'un coût théorique |
| TTE (vélo / CAP) ; durabilité CAP | Effort continu à référence fixée par sport ; comparaison pré/post pour durabilité | Aucune série indépendante avec erreurs et couverture suffisantes documentée | Blocage des décisions qui en dépendent ; ne pas substituer la charge ou la dérive FC |
| VMA et CS/D′ en CAP ; PMA en vélo ; CSS et technique en natation | Ancrages distincts selon les critères du périmètre ; aucune version historique admise | Testing documenté et revue de référence requis | Une vitesse, une puissance et une VO2peak ne sont pas interchangeables |
| DQI, classement, plan, vues Compass/Brief IA/IA/DET, isolation | Prototypes synthétiques, aucune population de décision externe admise | Décisions et plans verrouillés | [Critères](historical-physiology-beta-candidate-criteria.md). Cas datés hors échantillon, revue indépendante, accord coach et isolation effective restent ouverts |

**Empreintes SHA256 des protocoles** (octets du fichier Git). Protocoles et résultats doivent être revus ensemble. Aucun indicateur déclaratif ne vaut admission.

| Protocole dans docs/historical-physiology-…-protocol.md | SHA256 |
|---|---|
| external-pilot | 28f669c0fed1c6224ded1d7e0d85af7dacc791e96323d7c13a6277e88fd1f361 |
| external-cycling | 71cb33b7f78d3f5a00204e0caf8e587393d5772e3cd7a954fdfe93be43a81e2d |
| external-aerobic | 9442afc8246e28276b8ab7a3ee8bcbed2819fe0710819c5c980200f599579d88 |
| cp-repeatability | 461988d81a1779440880aef53334a2c75160728413b9b67060d6b4abb4ed3ac6 |
| goldencheetah | 05c650780e77b1d8668c36078f60d310b3ec9cb44e5dd7fbd0e79b3248f77aa0 |
| official-mirror | e8f08540b75f00a35816b14adecbe4acf411d03d31e15c514fa606023f6465b3 |

Priorité suivante : reprendre le test intercentre gelé avec le CSV Porter à l’empreinte attendue et rechercher séparément une cohorte sprint/lactate avec historique libre antérieur. L’annexe A1 est disponible pour le test à test. Évaluer une version gelée sur sujets et centre distincts avant toute décision. Les dix archives de terrain ne peuvent fournir ces étiquettes.