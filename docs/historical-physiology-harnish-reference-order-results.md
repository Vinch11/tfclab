# 26/12/2026 — Référence vélo 15 s : l'ordre relatif des athlètes est-il reproductible sans classes ?

**Résultat négatif distinct des grilles antérieures.** Les frontières historiques ne sont pas la seule difficulté : même en les supprimant, le taux sanguin publié ne conserve que 162/219 (74,0 %) ordres intra-groupe, 55 inversions et 2 indéterminés. Aucune classe physiologique ni zone d'objectif validée. Pas de nouvelle cohorte.

[Protocole avant analyse](../research/historical-physiology/harnish_reference_order_protocol.md) commit 94b40f46; [runner](../research/historical-physiology/harnish_reference_order.py) 18e6d863. Reprise dd940f60. Harnish 2023 [DOI](https://doi.org/10.3390/physiologia3040040), [Table A1 publique](https://www.mdpi.com/2673-9488/3/4/40#app1-physiologia-03-00040), licence CC BY 4.0. 60/60 lignes mêmes 30 adultes, USA : 18 H cyclistes entraînés et 12 F entraînées dont certaines non cyclistes, ergomètres/protocoles différents. Deux sprints vélo 15 s. Table A1, clé session, colonnes sexe, HLa-1, Pk BLC, VLamax et Avg W/kg (moyenne 15 s, pas APR, P5 ni FTP). H = taux sanguin calculé publié, D = pic moins pré sans dénominateur, P = moyenne 15 s par kg. Comparaisons par paires de personnes, pas observations indépendantes. Pas de fit ni d'estimation native calculable, FTP/ancre indépendante manquants.

| Contraste | Groupe | Concordants | Inversés | Indéterminés | % concordants toutes paires |
|---|---|---:|---:|---:|---:|
| H1 → H2 | H | 113 | 38 | 2 | 73,9 |
| H1 → H2 | F | 49 | 17 | 0 | 74,2 |
| H1 → H2 | intra-groupes | 162 | 55 | 2 | 74,0 |
| D1 → D2 | H | 104 | 36 | 13 | 68,0 |
| D1 → D2 | F | 43 | 13 | 10 | 65,2 |
| D1 → D2 | intra-groupes | 147 | 49 | 23 | 67,1 |
| P1 → H2 | H | 91 | 49 | 13 | 59,5 |
| P1 → H2 | F | 32 | 31 | 3 | 48,5 |
| P1 → H2 | intra-groupes | 123 | 80 | 16 | 56,2 |

Parmi déterminés : H 162/217 (74,7 %, IC95 bootstrap stratifié par personne 64,2–83,8 %), D 147/196 (75,0 %, 60,8–86,3 %), P 123/203 (60,6 %, 45,8–74,7 %). 2000 réplications, seed 595. Sensibilité tous sujets (mélange protocoles, non primaire) H 320/435 concordants, 111 inversés, 4 indéterminés ; D 296/435, 90, 49 ; P 243/435, 173, 19. **0/6 conjonctions exploratoires** (>=80 % concordants toutes paires et <=20 % indéterminées, chacune des deux strates/sexe pour les 3 contrastes); tous passent uniquement le volet indéterminées. Le retrait du dénominateur n'apporte donc pas une référence ordinale robuste ici ; la puissance moyenne seule n'est pas un substitut. Ce ne sont ni taux d'erreur d'un G-Index ni des classements de personnes; les 219 paires ne valent pas 219 athlètes. Pas d'inférence causale, pas de test de stabilité par centre ni de jugement coach.

Reproduction : copier les lignes L342–401 de table A1 exactement comme dans le rapport ordinal antérieur, conserver localement hors Git. SHA256 input ead57eee77c02665cbb662050be07ff737576b61f7f5efe4c6477dcb6e805a78. `python research/historical-physiology/harnish_reference_order.py /chemin/prive/table.txt`. Compilation réussie, deux runs identiques SHA256 9b560370aec44f6f9853e361ccbf08f7c1918c1627eb00009748cb70a2842b7b ; refus checksum altéré sans sortie individuelle. Données locales brutes supprimées après analyse ; aucun brut commité. Pas de changement des critères d'admission.

Prochaine action conditionnelle : **nouvelle cohorte** avec entrées natives exactes strictement antérieures, ancre aérobie indépendante, référence distincte compatible répétée. Défendre d'abord reproductibilité et incertitude individuelles, puis classes gelées sur développement/test par athlète/temps/centre, zone d'objectif avec performance réservée et ambition indépendante. Ne pas répéter ces contrastes ni redéfinir des seuils. Sources contrôlées dans cette passe en complément : Gough 2025 DOI 10.28985/1425.jsc.06, prépublication précise données sur demande seulement, aucun fichier individuel attesté ; Wingate hypoxie PMC7739589, données sur demande ; pas d'appel ni d'acquisition. Aucun avis humain indépendant, aucune finalisation, aucun changement stable/Nolio/classement/zones/plans/séances/Compass/Brief, aucun transfert externe, contact, fusion, activation ou déploiement.