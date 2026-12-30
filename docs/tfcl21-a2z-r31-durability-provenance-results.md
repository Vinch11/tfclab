# R31 — Durabilité : date de preuve, comparabilité et séparation TTE
29/12/2026 — audit de qualité des informations TFCL 2.1, avant prescription.
[Protocole préenregistré](tfcl-a2z-r31-durability-provenance-protocol.md) commit c7f5bd449dbc80400496427743451c17d5ef267d ; [runner isolé](../research/historical-physiology/tfcl21DurabilityProvenanceAudit.mjs) commit 19dd9ae1bab0c632aa16cf6420d772a871d3b79d. Main ad01e92b6ba3635c85a87af1ceb7eef97c4941e7, départ recherche cd64f33a8de2fadc190b78e2bb9535b56344fbab.

## Décision pour le coach
**Solide sur ce périmètre :** le calcul de découplage signé est mathématiquement correct, y compris allure convertie en vitesse, et la vue Compass CAP récente sépare bien TTE et observation de découplage. L’économie terrain et le découplage ne changent pas ses priorités sur les cas testés. Ne pas modifier ce fonctionnement.
**À corriger (P1 qualité de la référence) :** un test daté après la date de lecture peut prendre la place d'un test antérieur, ou créer une observation en l'absence de preuve passée. Le dashboard et le Snapshot appellent tous deux le sélecteur natif Option through non renseignée. La date reste affichée mais la sélection ne protège pas de l'anachronisme. Ne pas extrapoler à un changement de plan constaté.
**À interpréter (P2 comparabilité)** : une variation de vitesse/FC ou W/FC est un constat, pas une mesure de baisse de CP/CS/VO2 ou une preuve de déficit de durabilité. Le protocole TFCL l'explique correctement ; toutefois le format accepte les intensités différentes, 1 min intermédiaire et un contexte libre. Présenter ces observations, mais signaler l'écart de cible/de durée par défaut et la comparabilité à vérifier. Pas d'interdiction arbitraire d'une session personnalisée. Ne pas ajouter de poids, de verdict par seuil ou de test systématique.

## Données, résultats & seuils préenregistrés
12 scénarios indépendants de tout historique humain (0 personne), date de lecture fixée 29/12. Comparaison sélecteur natif sans borne vs même fonction avec borne passée. H1 sélection 10/12 vs 12/12, 2/12 futures nativement retenues vs 0/12. H2 projection conservant le fait brut, 8/8 observations disponibles après filtrage, 8/8 sans classement ni prescription, 2 écarts objectifs d'intensité, 1 durée inférieure au défaut natif, 1 contexte chaleur/interruption conservé. Pas de preuve de comparabilité prononcée.

| Cas | Natif | Revue bornée / résultat | Commentaire |
|---|---|---|---|
| R01 CAP / R02 vélo | passé | +9,090909% chacun | W ou m/s par battement |
| R03 CAP | passé | +16,666667% | 5:00→6:00/km, FC égale ; charge non concordante |
| R04 vélo | passé | -50% | 200→300 W, FC égale ; contraste non équivalent |
| R05 | 02/01/2027 | 20/12/2026, +9,090909% | futur remplace passé |
| R06 | 02/01/2027 | absent | aucune preuve passée |
| R07/09/10 | absent | absent | date invalide / autre sport / contexte vide |
| R08 | passé | passé | autre athlète/protocole écarté |
| R11 | passé | +9,090909% | seulement 1 min entre blocs, défaut natif CAP 60 min |
| R12 | passé | +9,090909% | contexte libre chaleur/interruption |

Arithmétique 8/8 conforme à l'oracle (tolérance 1e-8 point). Cette cohérence n'est pas une validation des normes, des seuils ni une preuve de reproductibilité humaine.
H3 : 8/8 priorités et axe TTE natifs invariants vs absence de score/drift, 6/6 observations économie/découplage présentes quand renseignées ; 2 témoins absents correctement. Pour 10K, VMA > TTE > VO2 ; Marathon, TTE > VMA > VO2. Ce sont priorités internes dans un scénario, pas une vérité physiologique. Score 70/60/50 selon drift 3/6/9. Contrôle supplémentaire natif détecteur unifié : 8/8 limiteur primaire inchangé, impact économie 0 ; mais 4/8 ajoutent une catégorie neuromuscular (drift 6/9 et score 60/50) malgré impact nul. Donc aucune indépendance de *toute* la chaîne legacy démontrée. Priorité effective des autres composants, complétude, robustesse et score readiness ouverts, pas de réutilisation de la grille R30.

## Traçabilité dans version native
- durabilityDay.ts : validPair / pairedDecoupling / latestPairs / durabilityPlanSession ; protection de format et date civile, option through existe. dashboardAnalysis.ts et SnapshotManager.tsx ne la renseignent pas (stable et brouillon, callsites identiques).
- CompassDurability.tsx : valeur numérique de découplage et contexte, titre Durabilité après effort prolongé, explication correcte, pas un verdict chiffré de qualité de preuve. Le brouillon ne diffère que d'une classe CSS. presentation.ts renomme l'axe radar legacy en « Tenue au seuil · TTE ». runningCompassDiagnostic.ts : axe TTE et priorités séparés des observations économie/drift.
- computeDiagnostic.ts : appel exact detectUnifiedLimiter avec economyScore, sans durabilityDecouplingPct. Ne pas attribuer à la paire un effet de classement dans ce trajet. Détecteur bas niveau accepte néanmoins le découplage facultatif ; son interprétation 5/8 n'est pas validée ici. computeReadinessFromInput construit l'axe robustesse à partir de Économie et W′ et la complétude compte runEconomyScore : piste distincte, non exécutée ici. Ne pas conclure de double comptage effectif.
- Les fondements conceptuels et le protocole TTE/durabilité antérieurs restent applicables : le rapport constate la réalisation logicielle, aucune nouvelle prétention de validation.

## Reproduction et isolation
Node 24.24.0, runner exige les blobs Git SHA1 stricts de son manifeste (racine locale avec stable/ et branch/ aux deux commits ci-dessus ; extrait native TS uniquement converti en modules sans réseau). 2 sorties identiques SHA256 584450d9e95ed19fca8f785034603dbf516099a883bfab0f65b323ce8841a950 ; altération du fichier durabilityDay.ts refusée (exit 1). Aucun rendu React, aucun stockage, LLM, moteur plan complet, Nolio/Garmin ni données client. Résultat de QA d'informations, ni efficacité coach, ni validation scientifique, ni équivalence IA/DET. Candidat limité à observation et revue, aucun changement des produits stables. Aucun seuil d'admission modifié.

## Prochaine action
Priorité amont : vérifier le devenir du score économie lors d'une réédition avec données incomplètes (conservation d'une valeur obsolète), et son éventuelle influence réelle sur le readiness/robustesse et le contrat des moteurs ; distinguer état présent, affichage descriptif et autorisation d'usage. Réutiliser les contrôles R30/R31 sans rerun de la même grille. 