# G-Index candidat vélo — contraction de la plage heuristique entre modèle et sortie effective

26/12/2026. **Nouveau défaut de transport d'incertitude reproduit sur le chemin natif C1**, et garde-fou isolé testé. Ceci est une preuve technique d'un risque distinct, pas une évaluation physiologique, pas un taux de fiabilité par athlète ni un incident observé en production.

## Protocole et reproductibilité

- [Gel préalable](../research/historical-physiology/g_index_native_interval_transport_protocol.md) `d14eb18dbef4aee97e9cf10198a6786a822955a7`, [runner](../research/historical-physiology/gIndexNativeIntervalTransportAudit.mjs) `07828933dad75ca133b0348165bcc6475eaa645e`, blob `002c0544f0f0895e59466364d4f1b5ef9aa22020`. Aucun changement du protocole ou runner après évaluation.
- Stable de référence 6921987fd14c43aa63943d45745623b30e43af8e, 18 fichiers vérifiés par empreinte blob comme le contrôle temporel précédent. La sortie `rangeMin/rangeMax` de `computeVLamaxBikeV2Enhanced` est calculée selon confiance et divergence. Le bloc C1 de `computeVLamaxEffectif` appelle `computeVLamaxV2` avec la valeur et le nombre de sources mais **pas** cette plage. V2 reconstruit sa marge par source/fraîcheur/« stabilité » interne, et `fieldRange` reprend cette nouvelle plage si les conditions Bike Day passent. L'exécution exacte de ces fonctions est la vérification; pas d'interprétation d'un écran. Plusieurs indices dérivés des mêmes puissances ne constituent pas des sources biologiquement indépendantes.
- 4 scénarios mécaniques artificiels gelés × 3 qualités de protocole × 3 anciennetés, 36 comparaisons appariées. Sport vélo, FTP 240 W, masse 70 kg, P5 et efforts courts renseignés, ni VO₂max, ni TTE, ni précédente valeur; date/cutoff valide et objectif vide. Les 36 entrent en C1 `tfcl_v2_enhanced` et le point est strictement identique amont/aval. Aucune personne, population réelle, sprint lactate ou ancre PMA indépendante. Pas de nouveau seuil, pas de réexécution des anciens balayages ou cohortes.

## Résultat (sur ces 36 scénarios uniquement)

| Qualité protocole interne | n | Plage aval perd une partie de l'amont | Réduction médiane de largeur | Bande amont déterminée | Bande aval déterminée | Aval déterminé mais amont indéterminé | Garde : bande déterminée |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1 | 12 | 12 | 0,080 | 0 | 9 | 9 | 0 |
| 3 | 12 | 12 | 0,025 | 9 | 9 | 0 | 9 |
| 5 | 12 | 12 | 0,025 | 9 | 9 | 0 | 9 |
| Total | 36 | **36** | **0,040** | 18 | 27 | **9** | 18 |

Les 36 plages sont strictement plus étroites après transport. Réduction maximale de largeur 0,10 sur l'échelle native. À 1/30/60 jours, 12/12 pertes chaque fois, respectivement 3/3/3 déterminations aval ambiguës en amont. Pour 24/36 cas récents, C1 fournit aussi `details.fieldRange` : **24/24** ne contiennent pas l'ensemble de la plage amont, contre aucun champ terrain délivré à 60 jours (12/12). Cela ne les transforme pas en mesures terrain, ni en intervalles de couverture démontrée. Les 9 cas de fausse détermination arithmétique sont tous à qualité interne 1. Catégories historiques vélo (4) non validées et non destinées à l'utilisateur.

Exemple strictement artificiel gelé : FTP 240 W, Pmax5s 720 W, P30 336 W, P60 288 W, P5 280 W, qualité 1, âge 1 jour. Point 0,27, plage enhanced [0,20 ; 0,37], plage effective [0,22 ; 0,32], champ terrain présent. La coupure historique 0,35 est franchie par la plage enhanced mais non par la plage aval. Le moteur effectif ne rend pas à lui seul une classe G-Index; c'est une classification exploratoire directe de sa plage qui produirait une bande trop certaine. Ce résultat ne prouve pas l'ampleur du phénomène chez les athlètes.

## Garde-fou expérimental

`preserveNativeHeuristicEnvelope` conserve l'enveloppe des deux plages cohérentes (union convexe), exige la même bande sur les deux et sur l'enveloppe. Aucune modification du point, des coefficients, de la marge native ni des limites physiologiques. Aucune plage si manque ou incohérence, point hors plage, bornes non finies/hors bornage, sport/source non admise ou warning. Résultat : **36/36** enveloppes contiennent les deux plages, 0/36 détermination malgré ambiguïté d'une plage, 18/36 bandes exploratoires déterminées (contre 27/36 aval seul). 9/9 tests de refus ciblés, plus un test direct de chevauchement de coupure. Ce garde-fou est uniquement une fonction de recherche; non intégré, ne fournit aucune catégorie physiologique ou zone/écart objectif, et ne restaure aucune indépendance des sources. Si l'accès amont manque, abstention et non substitution d'une plage arbitraire. CAP unifié n'expose pas cette plage amont; le problème temporel/EWMA a déjà été analysé séparément, pas de réouverture ici.

Node v24.24.0, contrôles syntaxe OK, deux sorties identiques (troisième après téléchargement du runner commité également identique), SHA256 `1a56c8aff330ba29e65a343ef10c483b094d9ad3420c1c029a2dd8127990d3ca`, altération d'un blob natif refusée avant sortie. Rejouer avec la source stable téléchargée localement et ses dépendances épinglées au manifeste :
```sh
node --check research/historical-physiology/gIndexNativeIntervalTransportAudit.mjs
node research/historical-physiology/gIndexNativeIntervalTransportAudit.mjs /prive/native > /prive/one.json
node research/historical-physiology/gIndexNativeIntervalTransportAudit.mjs /prive/native > /prive/two.json
cmp /prive/one.json /prive/two.json
sha256sum /prive/one.json
```

## Recherche d'une pièce primaire compatible en parallèle (aucun nouveau fit)

Pistes précises vérifiées au niveau documentaire : [Thron 2024](https://doi.org/10.1519/JSC.0000000000004801), notice [KIT 1000171375](https://publikationen.bibliothek.kit.edu/1000171375), 34 jeunes coureurs, mesures sprint 100 m/MAS/MSS et lactate; pas de fichier d'appariement public attesté, âge adulte individuel non établi. [Thèse KIT 2026](https://doi.org/10.5445/IR/1000192809) ouverte CC BY 4.0 sous exceptions, pas de données brutes appariées repérées dans le texte/annexes examinés. [Sondermann 2025, KIT 1000184755](https://publikationen.bibliothek.kit.edu/1000184755) : résumé de congrès, 40 sujets entraînés, TT 3/12/4 min, sprint 100 m lactate et gaz rampe, pas de données individuelles attestées; ne pas assimiler à la cohorte SimProRun de 29 sans preuve de correspondance. [Mota 2026](https://doi.org/10.3390/sports14120556) 16 vététistes, FTP 8/20/60 min, supplément agrégé sur biais proportionnel, données sur demande, pas de référence glycolytique distincte attestée. Aucun téléchargement de valeurs, pas de contact. Ne pas répéter ces contrôles sans pièce d'accès nouvelle. 

**Limite et prochain verrou :** les 36 scénarios ne démontrent ni erreur, couverture probabiliste, reproductibilité biologique, catégories individuelles, apport incrémental vs métriques standard, ni adéquation objectif/distance/ambition, ni utilité coach. Le prochain essai scientifique exige une pièce ouverte contenant le calcul native C1 (vrais FTP et P5, efforts courts et chronologie/provenance) et un sprint/lactate distinct; ou CAP avec entrées natives et référence distincte compatible. Ne pas recycler les cohortes négatives ni réestimer les critères. G-Index non admis, pas de nouvelle voie de test client, TFCL 2.1 et tous ses autres facteurs inchangés. Aucun transfert, contact, Nolio, classement, zones, plans/séances, stable, intégration, fusion, activation ou déploiement.
