# 27/12/2026 — G-Index natif : une estimation peut orienter le Brief hors classement

**Résultat de protection, pas validation physiologique.** Départ recherche `e2a74df758bafd26717e42bd1f663e0d772668a8`; source native exacte du socle `6921987fd14c43aa63943d45745623b30e43af8e`. [Protocole](../research/historical-physiology/g_index_legacy_sprint_policy_protocol.md) gel primaire `9ffb3328afa60d329ace46ca61baf35b653f099b`, complément après inspection statique et avant toute exécution `d5b9f6aaf762010ce3812598fa1fb7dc179305df`. [Runner](../research/historical-physiology/gIndexLegacySprintPolicyAudit.mjs) `205955c86e3a8fff4746f930e88ec5947789a8eb`. Aucun changement du produit. Motivation : critique transmise par Vince, qui n'est pas une référence physiologique ni une revue coach indépendante. Le test vise un nouveau risque concret de consommation de C0/C1 dans les parcours existants (l'étape 55 testait le transport et les garde-fous du prototype, non ces deux fonctions natives).

## Résultat 1 — politique de sprint

Grille gelée : 3 objectifs × 5 ambitions × 71 valeurs (0,20–0,90 au centième), témoin null pour chaque contexte. Appel exact de `resolveSprintPolicy`, avec dépendances natives. Comparaison du champ policy et de l'objet de retour entier au témoin.

| Gaps fixés | Contrastes avec null | Contextes changés | Policy différente | Objet différent |
|---|---:|---:|---:|---:|
| Aucun | 1 065 | 0/15 | 0/1 065 | 0/1 065 |
| Uniquement VLamax limiting (fixture, pas diagnostic humain) | 1 065 | 8/15 | 184/1 065 | 184/1 065 |

Le premier critère d'invariance passe dans ce périmètre seulement. Le second échoue : pour chacune des quatre ambitions non-finisher, la valeur dans la grille fait passer de ban (null) à none sur 25 points pour IM70.3 (0,20 à 0,44) et 21 pour IM (0,20 à 0,40). Ces bornes correspondent aux maxima **historiques non validés** de CAP dans la fonction; ce ne sont ni des normes physiologiques ni les seuils de cette recherche. Aucun effet sur 10 km ni sur finisher, quelle que soit la valeur dans cette grille à gap fixé. Le scalaire en entrée n'a pas de provenance; le comportement avec null ne saurait constituer un mécanisme d'abstention sûr en présence de ce gap. Le test ne démontre ni l'apparition de ce gap avec une estimation réelle, ni une erreur de coaching en pratique.

## Résultat 2 — texte d'orientation même hors classement

Appel exact de `vlamaxProfileLines` sur 5 combinaisons sport/objectif, 71 points chacune, un sport à la fois et `measured:false`. Aucun historique humain, pas de pondération par fréquence. Témoin sans valeur : zéro ligne pour les 5 contextes.

| Objectif | Sport | Points émettant une orientation /71 | Au-dessus du repère historique | Sous minimum historique |
|---|---|---:|---:|---:|
| 10 km | CAP | 58 | 43 | 15 |
| 70.3 | CAP | 60 | 52 | 8 |
| 70.3 | Vélo | 60 | 58 | 2 |
| IM | CAP | 61 | 56 | 5 |
| IM | Vélo | 62 | 62 | 0 |
| **Total** | | **301/355** | **271** | **30** |

Critère gelé zéro orientation issue d'une estimation non admise : **échoue**. 54/355 sans ligne; aucune classification inattendue. Sur les 355 contrastes à valeur identique en changeant seulement le booléen `measured`, 301 sorties ne changent que de libellé et 54 restent identiques (vides); **0/355 différence de contenu au-delà du libellé**. Le booléen de la fixture ne constitue pas une mesure. Les comparaisons historiques ne sont pas validées; aucune recommandation d'entraînement produite par la fonction n'est reprise dans ce rapport. Ce résultat porte sur la grille et non la proportion d'athlètes.

## Chemin attesté par lecture du socle, distinct des appels précédents

- `src/lib/vlamaxEffectif.ts` (blob `96f93c5ac724978434ef3255e139617fd8a6d887`) : C0 CAP l. 432–472 et C1 vélo l. 544–582, quand entrées suffisantes, construisent des résultats avec source estimation. `wrapV2Result` à 661s conserve notamment le statut verrouillé.
- `src/lib/raceSimulation/raceCardData.ts` (blob `3e53cdc065c532516a33f0390d7f84bfe35557ce`) l. 23–38 : `raceCardAthlete` appelle le calcul effectif par discipline; `vlamaxOf` accepte toute valeur positive et conserve uniquement valeur et `measured: !!isLocked`, non l'intervalle de confiance.
- `src/pages/AiBriefPage.tsx` (blob `1ddfe9ab9b2fde501817e535e102376015958784`) l. 66–85 transmet ce lecteur natif ainsi que les limiteurs et la politique à `buildAiBrief`. Dans `aiBrief.ts` l. 618–626 : si VLamax non classée et politique différente de ban, appel à `vlamaxProfileLines` ; si ban et non classée, autre contrainte. Sans réécriture coach, la première orientation peut ainsi entrer dans les limiteurs auto. Lignes 632, 648 et 747, section 4 export Markdown; page l. 110–113 copie locale possible par action de l'utilisateur. Aucune copie/envoi exécuté. Exclusion du rang seule n'empêche donc pas ce chemin conditionnel.
- `src/lib/diagnostic/athleteDiagnosticInput.ts` l. 84, 151 calcule et transmet en amont l'effectif; `src/engines/diagnostic/computeDiagnostic.ts` (blob `30247cafe5fe1333ebdc590f3e655f8b9070f531`) l. 86, 161, 191–196 renvoie cet effectif. `briefLimiters.ts` l. 28–37 utilise tous les gaps et seulement la valeur positive ou null de l'effectif pour la politique; rang/ordre/exclusions traités séparément. La présence effective du gap limitant sur cas réel n'a pas été vérifiée.

## Reproduction et isolation

Depuis un checkout du socle exact (ou répertoire reproduisant les blobs source), exécuter avec Node 24.24.0, ici dans un répertoire temporaire, hors application :

```sh
node --check research/historical-physiology/gIndexLegacySprintPolicyAudit.mjs
node research/historical-physiology/gIndexLegacySprintPolicyAudit.mjs /chemin/vers/socle-exact > result.json
sha256sum result.json
```

Le runner vérifie quatre SHA Git avant tout appel; extrait les fonctions/helpers natifs aux lignes épinglées, importe la table native sans modifier les calculs, strippe les types avec Node (API expérimentale) ; pas de mock du résultat, pas de reprise des textes dans l'artefact, aucune dépendance réseau, aucun import du produit ni appel IA. Deux exécutions identiques octet pour octet, SHA256 `68fad1220259053b6016900170724ad1c1fc0e450f9276b8435e222ec518535e`. Mutation d'un blob local : échec avant calcul, exit 1, stdout 0 octet. Contrôle syntaxique vert. Pas de test E2E navigateur/serveur ou effet d'un Brief sur IA réel.

## Implication pratique et prochaine preuve

**Non-admission du G-Index en l'état maintenue**, aucun nouveau profil, classe ou zone souhaitable à afficher. Vérification du chemin natif supplémentaire : même en excluant l'axe du rang, le texte peut porter une orientation issue d'une valeur non calibrée; étiqueter « estimation » ne suffit pas à isoler le diagnostic. Ce risque est distinct de la calibration. Pour les bilans imminents la recommandation de recherche est de ne pas s'appuyer sur une telle orientation non validée. Toute éventuelle neutralisation de cette influence dans le Compass/Brief/IA/DET stable nécessite une autorisation distincte de Vince; ni correction ni activation ici. Pas d'ordre de modifier les autres facteurs TFCL 2.1, pas de test sanguin imposé. Valeur sprint/lactate compatible documentée à distinguer d'une estimation; les cibles historiques elles-mêmes restent non validées.

N humain = 0. Aucune acquisition individuelle, MAE, couverture, reproductibilité biologique, gain au-delà des standards ou décision indépendante évalués ici. Cette passe ne peut pas finaliser la démonstration glycolytique. Prochaine recherche d'admission : pièce nouvelle, licite, datée, entrées natives C0/C1 et référence glycolytique indépendante répétée, puis essai réservé et décision contre baseline/indépendant ; ne pas répéter des grilles ou cribles sans pièce/hypothèse nouvelle. Aucun contact, aucune donnée réelle dans Git, aucun transfert, changement Nolio/stable, classement, zones, plan/séance, fusion, activation ou déploiement.
