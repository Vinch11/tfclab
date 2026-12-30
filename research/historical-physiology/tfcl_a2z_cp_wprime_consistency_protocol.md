# R-A2Z-03 — Cohérence CP/W′ dans le diagnostic vélo
Préenregistrement avant exécution, 28/12/2026, référence TFCL 2.1 main@6921987fd14c43aa63943d45745623b30e43af8e, reprise du brouillon #595 @aa74a1e5eabe5037c04894404a59e5a9390dd48b. Audit logiciel, pas calibration physiologique. Aucun historique réel.

## Hypothèse et contrat
Les deux surfaces utilisent le même fit natif (travail J = CP W × durée s + W′ J), P5s et FTP en overlay, mais différentes FTP de contexte et différents traitements de cpBounded. Un test critique doit distinguer **désaccord d'observation** et **prescription** : le bloc W′ porte déjà prescriptionApplicable:false, même si son weightedImpact est positif. Ne pas présumer que le rang ni les plans changent. Le correctif isolé applique la même FTP effective et la prudence existante du dashboard aux deux projections, rejette les résultats non finis (défense mémoire), ne réétalonne aucun seuil, ne transforme pas W′ en VLamax, ne retire pas les valeurs calculées finies de la revue visuelle. Les alertes natives et le garde de classement restent intacts.

## Cas gelés (24, tous synthétiques)
Courbe sauf mention CP=250 W, W′=9 kJ, P(t)=250+9000/t pour 30,60,300 s, P5s=1000 W. Identifiants fictifs. Âge/poids non utilisés par le fit testé. FTP snapshot/profil en W ; null = absence. Objectif IM, ambition competitor, sauf dernier cas Marathon. Pas de comparaison populationnelle.
1. FTP 240/null, 2. 230/null, 3. 229/null, 4. 225/null, 5. 224/null,
6. 270/null, 7. 271/null, 8. 275/null, 9. 276/null,
10. null/null, 11. null/240, 12. null/225, 13. null/275,
14. 240/225 (priorité bilan), 15. 550/240 (fallback valide),
16. 240/null avec W′ 15 kJ, 17. 240/null avec W′ 4 kJ,
18. 240/null avec W′ 45 kJ, 19. 240/null avec W′ 46 kJ,
20. 240/null sans P30s (deux points), 21. 240/null P30s=-1 et P60s absent (un point),
22. 240/null P30s=Infinity (hors JSON, test défensif mémoire, ne pas décrire comme historique),
23. 240/null P5s=1500 (overlay seul modifié),
24. 225/null Marathon (contrôle intersport du garde W′).

## Critères numériques gelés avant essai
- 24 × 2 surfaces × 5 contrôles binaires = 240 assertions par variante : (1) FTP utilisée égale référence native effective ; (2) le fit est absent si moins de deux points valides ou non fini, sinon CP et W′ correspondent à la courbe mathématique à ±1 W et ±1 J (arrondi natif) ; (3) CP effective, drapeau cpBounded et qualité égaux au modèle natif évalué avec la FTP effective (hors résultat non fini traité absent) ; (4) observation W′ transmise au bloc = null si fit absent/borné, sinon W′ natif, et valeur du gap respecte les exclusions exactes actuelles (implausible, suspect et W′<5, W′<3) ; (5) le gap W′ n'est jamais admissible à la prescription ni au classement natif, même avec weightedImpact non nul, pour IM et CAP. 100% attendu candidat : invariants déterministes de contrat, pas seuils physiologiques. Rapporter séparément chaque contrôle, comptes de divergences entre surfaces, entrées/observations contradictoires, impacts descriptifs positifs, et admissions prescriptives. Un échec est un résultat, aucun changement de grille après évaluation.
- Vérifier blobs de main et branche, extraits exacts des callsites et du bloc W′, module CP complet et résolution native des références / normalisation / rankPrescriptionGaps. Pas d'appel au moteur complet, UI, DB, IA, DET ou plan ; l'extrait rang est local, non preuve de tous les autres consommateurs. Deux exécutions identiques, SHA256 stdout, syntaxe runner valide. Le test ne valide aucune norme W′ ou FTP/CP, ni la qualité du fit sur humains. Les chemins W′bal et prescription de récupération restent un audit séparé. Aucun fichier stable modifié.
