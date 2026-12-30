# R23a — DET natif : le plafond coach des journées doubles se perd avant le placement

29/12/2026, audit produit, cas synthétiques uniquement, aucun résultat physiologique. [Protocole](tfcl21-a2z-r23-det-race-calendar-protocol.md) commit bacf3602, [runner](../research/historical-physiology/tfcl21DetRaceCalendarAudit.mjs) f1604b65. Main vérifié ad01e92b, draft de départ 968d2d3c, worker distribué det-ccd8cd85b659da80150ed70a469e4d4a01dfc7a097660e05a97d3db3dcfcb410 (gzip SHA256 419ff8aca16368f84c1e3dd274eb20db08427faf6592a0b35e157c5e046f8025, source décompressée 7a8f44c16e1a70e07571aac862771be206300d9d2b3b5b559758cb8f0733fbe1). Toute action locale, aucun appel réseau du worker. 

## Résultat quantifié

8/8 réponses JSON identiques entre archive native et copie observatrice (pas de réécriture du résultat); 8/8 refus, zéro plan produit. 10 traces de layout (2 reprises), 6 contrôles finaux. 7/8 calendriers initiaux violent le plafond déclaré au moins une semaine. Les 6 contrôles finaux atteints signalent exactement les 10 semaines en dépassement; 2 cas s'arrêtent en amont : aucune combinaison V3 couvrant FTP/kg en S1. Les compteurs de doubles sont identiques avec/sans événement course, celle-ci étant seule sur sa journée. 

| Cas | Plafond/j; doubles | Doubles S1→S6, layout initial | Séances S1→S6, course incluse | Résultat |
|---|---|---|---|---|
| C0 | 2; 2 | 2,2,2,1,2,4 | 8,8,8,6,7,9 | S6 refus |
| C1 | 2; 2, samedi | idem | idem | S6 refus |
| C2 | 2; 2; 7 séances | 2,2,2,0,3,2 | 7,7,7,5,7,7 | S5 refus |
| C3 | 2; 1; 6 séances | 1,1,1,0,2,3 | 6,6,6,4,6,8 | refus V3 S1; S5–6 layout hors caps |
| C4 | 2; 3 | 2,2,2,1,2,4 | 8,8,8,6,7,9 | S6 refus |
| C5 | 2; 3, samedi | idem | idem | S6 refus |
| C6 | 2; 1 | 2,2,2,1,2,4 | 8,8,8,6,7,9 | S1/2/3/5/6 refus |
| C7 | 1; 0; 6 séances | 0,0,0,0,0,0 | 6,6,6,4,5,5 | refus V3 S1 |

C0 S6 lun→dim : 0 / 2 / 2 / 2 / 2 / 0 / 1 (course). S6 comprend 2 CAP, 4 NAT, 2 vélo et une course. Ce n'est pas une course comptée deux fois : les quatre doubles sont déjà présents dans le layout. C2 démontre aussi un risque en S5 (pas uniquement en semaine course). C6 S6 9 séances > capacité arithmétique 8 sur sept jours selon ses caps. C2 S5, C3 S5, C4/C5 S6, C6 S1/2/3/5 ont témoin d'un déplacement arithmétique vers lundi vide, sans garantie de récupération/repos (ne pas utiliser), soit 8/12 semaines initiales en dépassement. C0/S6 est arithmétiquement possible sur sept jours mais pas par un seul déplacement; avec repos imposé le nombre de places diminue. Le refus reste une protection valide, non une preuve qu'aucune programmation sportive n'existe.

## Cause vérifiable et portée

- Dans le worker contrôlé, `Ya` appelle `Xs(...,{sessionsPerWeek:$e,maxSessionsPerDay:i.maxSessionsPerDay,bannedSports:je,strengthSessionsPerWeek:...})` (offset 6487735 = début Ya). Le plafond doubles n'est pas transmis. Xs (offset 3379160) ne le conserve pas. Iu (construction) et Sp (solveur de recours) contrôlent maxSessionsPerDay, pas maxDoubleDaysPerWeek. Rm (13653310) observe le placement commun; Dm (13664808) ne le corrige pas et rm (13621051) contrôle enfin le plafond d'origine. Le résultat initial et final a les mêmes comptes dans les 6 chemins atteints.
- Distinction importante : le **code source actuel de main** `src/lib/plan/prepareGenerationContracts.ts:475–481` (blob 8fb5a60c93fa2e04902948548d1cd0937cde4cb4) transmet déjà maxDoubleDaysPerWeek à `computeWeekQuotaEntry`; `src/engines/plan/sessionSizingMatrix.ts:1077–1079` (1fa110181064810fb02655eb2d6dde317b9280d6) le conserve. `src/engines/plan/weeklySlotLayout.ts:153–154,411` (842bd17dd04b40097c8c6abe80bef7ab4f5b0f37) possède des gardes. On ne peut donc pas attribuer automatiquement le défaut DET archivé au moteur IA natif actuel : audit IA séparé (sans LLM). Attention à cohérence source/artefact distribué.
- Risque opérationnel élevé de refus tardif et indisponibilité du DET pour ce cas triangulé, mais aucun plan hors disponibilité n'est livré ici. Ni Brief ni qualité des méthodes physiologiques standard ne sont mis en cause.
- [R23b](tfcl21-a2z-r23b-det-double-cap-protocol.md) candidat local pour rétablir les gardes sans modifier l'archive stable. 

Reproduction : `node research/historical-physiology/tfcl21DetRaceCalendarAudit.mjs <racine archive exacte> > r23.json`. Node syntax check OK; SHA256 sortie locale 42f0457ba90e2814474e7923403a613e291557461587a7f4faf82729ca8a9c36. Une seule série initiale avec exécution native et instrumentée, pas de test indépendant de reproductibilité inter-machine. Aucune intégration, fusion, activation, envoi ni changement de plan réel.
