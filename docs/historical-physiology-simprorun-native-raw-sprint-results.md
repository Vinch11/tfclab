# 26/12/2026 — G-Index CAP : réponse lactatée brute d'un sprint distinct, sans dénominateur mécanique

**Nouvelle acquisition primaire : 28 lignes de lactates sprint 100 m, 25/29 personnes complètement appariées.** Le test retire le dénominateur temps/délai alactique du marqueur sanguin publié. En ajoutant le G-Index candidat aux mêmes ancres, aucune des trois variantes natives ne passe les critères préfixés : gain de 0,42 % dans le meilleur cas contre sa propre ablation (seuil 10 %), et 3/7 critères atteints pour chaque variante. L'ajout d'informations gazeuses (sans G) réduit l'erreur de 5,26 % vs son ablation, pas de preuve du seuil de gain requis. **31/298 ordres strictement comparables (10,4 %) sont inversés entre delta brut et taux calculé**; 2 des 300 paires sont à égalité pour le delta. Ce ne sont ni des changements de classe physiologique ni de la répétabilité biologique. Aucun verdict d'adéquation à l'objectif.

## Protocole, licence, acquisition
- [Protocole préenregistré](../research/historical-physiology/simprorun_native_raw_sprint_protocol.md) 4b836b52, addendum schéma et empreinte 3cac3cbb avant lecture des valeurs ; [runner](../research/historical-physiology/simprorun_native_raw_sprint.py) 199549f1 avant toute évaluation. Reprise 9f271b88 (OBLA/MLSS), aucune répétition de cette substitution.
- Sondermann et al. [10.3389/fphys.2026.1912310](https://doi.org/10.3389/fphys.2026.1912310), [données auteurs CC BY 4.0, d113606e](https://github.com/yannickmaxschwarz/SimProRun/tree/d113606e8b93412146da068b8c435ea7081f6142). Nouvelle pièce [data/lactate/spr.xlsx](https://github.com/yannickmaxschwarz/SimProRun/blob/d113606e8b93412146da068b8c435ea7081f6142/data/lactate/spr.xlsx) 11511 octets, blob cad1c573b4a860d6fa607aba8e1aa9933b18dbe1, SHA256 825b602cb255aca8c9248173b194b2de99a47b626873d6e58c1a1a6ac254bdb4. Originaux alldata.xlsx et dictionnaire déjà acquis, SHA256 conformes au gel. Le [script auteur](https://github.com/yannickmaxschwarz/SimProRun/blob/d113606e8b93412146da068b8c435ea7081f6142/analysis/analysis.Rmd#L54-L64) atteste que delta = pic post - R ; nous joignons exclusivement par ID pseudonyme, pas par indice de ligne. Tous 11 échantillons post (0–10) présents, R seul, pas de A/WU dans le calcul, aucune reconstitution du lactate à partir du taux publié.
- 29 personnes dans classeur des ancres, 28 dans fichier sprint ; zéro clé dupliquée de part et d'autre, zéro clé sprint sans ancre ; 1 sans clé sprint et 3 avec une ancre/groupe invalide, **25 complets** (19 endurance et 6 sprint, hommes entraînés, âge individuel non attesté). Pas d'exclusion sur l'erreur ou l'amplitude. Le sprint précède la rampe et la détermination MLSS ; efforts distincts mais **pas chronologie historique antérieure**. Cohorte déjà utilisée, nouvelle pièce et nouvelle cible, pas réplication externe. Le delta sanguin dépend notamment clairance, distribution et prélèvements ; ne constitue ni une mesure de flux glycolytique, ni VLamax compatible, ni catégorie de référence. L'article et le script auteurs évoquent déjà le delta et des corrélations ; ici erreur individuelle hors pli du candidat versionné et de son apport incrémental.

## Essai exact de transformation native (LOAO)
Stable source TFCL 6921987f ; adaptateur `simprorunNativeCapAdapter.mjs` blob 22fb3b715456b1a1ed510278b39d2da38314d295, vérification des 4 blobs natifs. G1=P1 ratio seuil/VMA, G2=P2 ratio + économie (Modèle C actif sur 25/25) + post-traitement natif. A=VMA mesurée du palier rampe, L=MLSS spécifique (adaptation expérimentale dans champ allure seuil), R=L/A, E=économie mesurée à MLSS, V=VO₂max mesuré, F=fraction VO₂ à MLSS. G1/G2 dérivent des mêmes entrées, pas de signal indépendant. V/F proviennent de gaz expirés mais F partage le protocole de E et le dénominateur V ; ne pas compter plusieurs preuves biologiques. Aucun sprint/chrono/valeur lactate du test cible utilisé comme prédicteur. On prédit le delta en mmol/L par OLS dans les seuls plis d'apprentissage, **pas** une calibration du point natif sur une échelle VLamax. IC80 internes descriptifs, fondés sur résidus train imbriqués (pas garantie de couverture externe). Aucun ajustement du calcul natif.

| Modèle | Entrées | MAE | RMSE | Biais | max abs | ±1 /25 | Couvert /25 | Largeur médiane |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| B0 | médiane | 1,078 | 1,318 | +0,013 | 2,855 | 13 | 21 | 3,560 |
| B1 | R | 0,968 | 1,205 | −0,013 | 2,903 | 15 | 20 | 3,450 |
| B2 | A,R | 0,917 | 1,143 | −0,031 | 2,423 | 16 | 20 | 3,509 |
| B3 | A,R,E | 0,940 | 1,213 | −0,025 | 3,031 | 16 | 20 | 3,799 |
| B4 | A,R,E,V,F | 0,890 | 1,214 | +0,019 | 3,085 | 16 | 20 | 2,694 |
| M1 | B2,G1 | 0,913 | 1,147 | +0,003 | 2,685 | 15 | 20 | 3,228 |
| M2 | B3,G2 | 0,958 | 1,226 | +0,011 | 3,440 | 17 | 20 | 3,435 |
| M3 | B4,G2 | 0,939 | 1,269 | +0,035 | 3,340 | 14 | 20 | 2,752 |
| C1 | G1 seul | 1,027 | 1,254 | −0,012 | 2,821 | 13 | 20 | 3,704 |
| C2 | G2 seul | 1,012 | 1,257 | −0,013 | 3,080 | 13 | 20 | 3,681 |

Toutes les lignes: 25 prédictions, zéro abstention du **modèle affine**, distincte de l'abstention de catégorie native ; 20/25 couverts IC95 Wilson 60,9–91,1 %, B0 21/25 (65,3–93,6 %). Les intervalles sont tous plus larges que 2 mmol/L, aucune méthode n'atteint 80 % des erreurs dans ±1. 

| Comparaison figée | Gain MAE (positif favorable) | Améliorés /25 | IC95 Wilson améliorés | IC95 bootstrap différence MAE (mmol/L) |
|---|---:|---:|---:|---:|
| M1 vs B2 | +0,42 % | 14 | 37,1–73,3 % | −0,093 à +0,092 |
| M1 vs B4 | −2,51 % | 14 | 37,1–73,3 % | −0,174 à +0,126 |
| M2 vs B3 | −1,93 % | 13 | 33,5–70,0 % | −0,114 à +0,068 |
| M2 vs B4 | −7,59 % | 9 | 20,2–55,5 % | −0,203 à +0,078 |
| M3 vs B4 | −5,45 % | 2 | 2,2–25,0 % | −0,082 à −0,020 |
| B4 vs B3 (gaz) | +5,26 % | 13 | 33,5–70,0 % | −0,149 à +0,231 |

**M1, M2, M3 et ajout gazeux B4 : 3/7 critères exploratoires seulement** (MAE≤1, couverture≥80 %, aucune abstention affine ; échec gain≥10 %, améliorés≥70 %, ±1≥80 %, largeur≤2). B4 est le meilleur comparateur standard sur ces cas, classement descriptif pas choix de modèle pour production. IC bootstrap apparié descriptif, non test formel d'une différence entre modèles indépendants : plis partagent des données. Leave-one-groupe-out : test de 6 sprinteurs train 19 endurance, B4 MAE 1,917 et 0/6 couverts ; M3 MAE 1,702, 3/6 couverts ; B2 MAE 1,586, 4/6 couverts. Test des 19 endurance impossible avec les 6 seuls sprinteurs (min 8 train gelé, abstention 19/19 tous modèles). Ne pas généraliser à une spécialité non représentée.

## Résultat secondaire : cible et disposition native
Parmi 300 paires différentes, 267 concordantes, 31 discordantes, 2 égalités delta seul, zéro égalité taux seul/double ; donc **10,4 % de renversements parmi 298 strictement ordonnées**. Le taux Gref est calculé dans le même sprint que le delta, non référence indépendante supplémentaire ni répétition. On ne peut appliquer aux mmol/L du delta des seuils numériques en mmol/L/s. P1 et P2 : chacun 7/25 mathématiquement déterminés et 18/25 indéterminés ; bandes centrales P1 = 0/0/4/8/13, P2 = 0/1/5/7/12. Pas de classe physiologique de référence, d'erreur ordinale de classe, d'équivalence de protocole ou de zone objectif/ambition. Les résultats ne justifient pas de demander des gaz expirés systématiquement aux clients.

## Reproduction et verrous
Python 3.12.16, numpy 2.3.5, openpyxl 3.1.5, Node 24.24.0, compilation Python et syntaxe JS OK. Deux exécutions identiques, SHA256 agrégat 1b07fa4ac05d5caa539a3edf546218b21fc752bf049930585e303e49a2bb22ba. Deux rejets effectifs (octet ajouté à spr.xlsx et blob CAP modifié) sans sortie. 
```sh
# dossier local privé : alldata.xlsx, dict.pdf (data_dictionary.pdf d'origine), spr.xlsx
python research/historical-physiology/simprorun_native_raw_sprint.py /prive/sources /prive/native > /prive/results.json
```
Prochain essai admissible : jeu **nouveau** ouvert avec entrées natives exactes strictement antérieures, ancre indépendante du même sport et référence compatible répétée, puis décision/ambition/objectif réservé et avis indépendant. Ne pas répéter cette cible/ces modèles, ne pas introduire un score propriétaire ou une catégorie à partir du delta. Ce résultat exclut une promotion des transformations examinées sur cette seule cible exploratoire, pas une preuve d'impossibilité universelle. Aucune donnée individuelle déposée, aucun changement de stable, Nolio, classement, zones/plans/séances, interface, contact, transfert, fusion, activation, envoi IA externe, intégration ni déploiement.
