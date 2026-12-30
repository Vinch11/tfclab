# R21 — Les anciennes valeurs absolues peuvent survivre à l'actualisation d'un plan IA

29/12/2026 — audit qualité logiciel, priorité P1. Brief existant = référence pratique de Vince, **non modifié**. Cible : moteurs IA/DET, parcours d'intensité et de restitution. Main `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, head d'entrée `aafc37a9d591ac3ac60f650bbe9c7e689b5e0900`. [Protocole avant évaluation](tfcl21-a2z-r21-intensity-revision-protocol.md) `77f9d0e8870020f967677cecd6e7ca51424f1304`; [runner isolé](../research/historical-physiology/tfclA2ZReferenceRevisionAudit.mjs) `159bc85ef307d796e7f068ce83d15b28f2f69914`. 33 scénarios synthétiques gelés, population humaine 0. Aucun accès Nolio/Garmin, aucune écriture/connexion/IA externe.

## Chemin natif vérifié, périmètre

- IA : `useAITrainingPlan.ts:1325` inscrit FTP, VMA, CSS, FCmax, allure seuil et date en physioRefs. `AIPlanViewer.tsx:1141–1178` reconstruit table active et calcule dérive. `refreshPlanValues.ts` ne compare que FTP/VMA/CSS/FCmax, ignore une valeur absente et le seuil, CP/CS n'y sont pas stockées. Le 8% est le seuil logiciel existant de recommandation de régénération, **pas** un nouveau seuil physiologique. Le rendu conserve les parenthèses déjà annotées sans comparaison numérique (`renderIntensities.ts`, alreadyAnnotated/replaceWithAnnotation). Le candidat n'édite pas ces fonctions.
- Bouton « Actualiser mes valeurs » : `refreshPlanAbsoluteValues` enlève des parenthèses absolues au moyen d'une expression régulière globale, ne connaît pas la source de l'intention et réécrit physioRefs. Il ne traite pas les annotations ouvertes natives (`<`, `>`, « plus lent que »). L'état « aucune dérive » est ensuite possible même avec incohérence. 
- Exécution locale des modules natifs intégralement : table ancrée, rendu, dérive, refresh, projection de structure texte (`resolveRacePacesForExport`, `nolioStructureForSession`, `parsePrescription`) et `applyValueCheck` de génération Edge. Le chemin export en lot de `AIPlanViewer.tsx:1401–1403` construit ses détails/structure depuis le texte sauvegardé (et résolution des allures de course), pas depuis la comparaison archivé/courant. `planDeliverySafety.ts` vérifie calendrier/charge en avis, pas ces annotations. **Aucun envoi** : la compilation testée est uniquement dose et structure locale; la valeur de cible que le serveur externe construirait n'est pas testée.
- DET : `AITrainingPlanPage.tsx:4290` passe un fingerprint JSON des données/diagnostic/config/rangs au panel. `DetCoachPanel.tsx` utilise l'effet [revision] pour annuler et effacer le résultat; affiche le texte du worker directement, pas AIPlanViewer. Expression exacte de revision exécutée avec les références synthétiques transportées (gridSnapshot inclus). Pas de montage React, pas de worker DET exécuté ici, pas de conclusion sur les séances DET ni sur les exports DET déjà conservés. Bonne protection architecturale de premier niveau.

## Essai fixé avant exécution

Chaque texte relatif a été rendu avec la table ancienne, puis injecté comme occurrence archivée; oracle de cohérence logiciel = rendu du texte relatif original avec la table active. Comparaison exacte, pas de norme d'allure physiologique. L'archive est une entrée synthétique possible, non preuve de fréquence d'annotations en plans réels. D : cible autonome absolue ou RPE explicitement fixée par fixture.

| Groupe | Cas | Attendu changé | Divergence avant refresh | Dérive non signalée parmi changements | Divergence après refresh | Revue candidate |
|---|---:|---:|---:|---:|---:|---:|
| A, 6 transitions de références | 12 | 12 | 12 | 6 | 0 | 12 |
| B, disparition FTP/VMA/CSS | 6 | 6 | 6 | 6 | 0 | 6 |
| C, témoins sans changement | 6 | 0 | 0 | 0 | 0 | 0 |
| D, absolus autonomes / RPE | 6 | 0 | 0 | 0 | 3 | 3 |
| E, bornes ouvertes natives | 3 | 3 | 3 | 0 | 3 | 3 |
| **Total** | **33** | **21** | **21** | **12** | **6** | **24** |

12/21 changements utiles non signalés (seuil/CS/CP et référence disparue). Sur 21 attendus changés, le bouton corrige visuellement 18 cas (12 A, 6 B où l'absolu disparaît faute de référence, **pas** preuve que la cible relative restante est prescriptible), laisse 3/3 bornes ouvertes obsolètes et inscrit les nouveaux scalaires; 3/3 consignes absolues autonomes sont effacées en D, 3/3 RPE préservés. Après action, les 6 divergences ont zéro alerte de dérive : « synchronisé » ne certifie pas la cohérence. 6/6 C affichent le même texte avant/après; le nettoyage a néanmoins modifié les 6 textes stockés (puis le rendu les recompose).

| Exemples fictifs | Avant / après native | Attendu sur grille active |
|---|---|---|
| CAP, seuil déclaré 260 → 300 s/km, VMA inchangée | Z5 4:17–4:37/km affichée sans alerte, corrigée seulement si action possible | 4:57–5:19/km |
| CAP, CS 14 → 12,5 km/h, VMA inchangée | Z5 4:17–4:36/km sans alerte | 4:48–5:10/km |
| Vélo, CP 250 → 220 W, FTP inchangée | Z5 233–250 W sans alerte | 205–220 W |
| Vélo, FTP 250 → 225 W | Z7 >311W reste >311W **après** refresh | >280W |
| CAP, VMA 16 → 14,4 | Z1 « plus lent que 6:18/km » reste inchangé après refresh | plus lent que 7:00/km |
| Natation, cible autonome 1:35/100m | `20 min (1:35/100m)` devient `20 min` | conserver en revue, ne pas effacer l'intention |

Sur 33/33 fixtures le texte d'export local compile bien une dose 1200 s avant et après ; 21/21 changements attendus contiennent néanmoins l'ancien texte dans la structure locale avant refresh. La réussite de compilation de la dose ne prouve pas une intensité adéquate. 33/33 champs durée/sport/date de l'occurrence synthétique restent intacts.

**Contre-épreuve du validateur de génération, pas nouvelle validation du plan sauvegardé :** en rejouant `applyValueCheck` avec la table active sur le texte archivé (hors chemin réel du refresh), 24/33 cas relativisés, 6/33 explicitement unresolved lorsque référence disparue, mais 22/33 sans unresolved/résidu avec rendu textuel différent de la référence attendue (15 des 15 changements avec ancre présente, 4 des 6 témoins, 3 autonomes). Différences exactes de texte, pas toutes des erreurs d'intensité quantifiées. Ex : `95% FTP (238W)` à FTP225 devient `95% FTP (106% FTP)`, pas une cible unique. Le validateur relativise par rapport à la nouvelle ancre une annotation d'ancienne ancre ; on ne doit pas le réutiliser seul pour rafraîchir. 3 RPE intacts. Tests synthétiques ne démontrent ni présence réelle dans les plans ni gain de performance.

**Contrôle DET distinct :** l'expression revision produite change dans 27/27 scénarios avec référence transportée modifiée (inclut les 6 D), 0/6 témoins. Le panel contient bien l'effet de remise à zéro associé. Pas de garantie UI réactive ci-dessus: test d'expression et trace statique, sans exécuter le worker. C'est un signal favorable; poursuivre le contrôle des cibles propres au worker et de la feuille coach figée après révision, non transposer les défauts IA.

## Proposition isolée — avant toute autorisation

Conserver le texte canonique relatif et les références/dependances de table ayant effectivement produit les annotations. Ne jamais nettoyer à l'aveugle une valeur autonome, ni déduire une intention relative du seul absolu archivé. Revue séparée si changement nécessaire, perte d'ancre ou conflit; proposer le rendu d'origine relative connue sur nouvelle table, noter la divergence, attente du coach. Le prototype dispose de l'intention relative par construction des fixtures, **pas** encore la preuve d'une source canonique persistée en production. 24/24 situations de changement pertinent/perte/absolu signalées et archivées (21+3) ; 9/9 contrôles sans blocage ajouté; 33/33 archives préservées, aucune mutation/livraison ni prescription autorisée. En production il faudrait établir la provenance de l'annotation, persister le contrat utilisé et propager la revue coach aux surfaces, en distinguant nouvelle cible volontaire. Ne pas traiter la disparition d'une référence comme une régénération validée.

Prochain contrôle priorité DET : reprise du runner worker déjà disponible en recherche (R06/R07) avec la **même intention coach** et modification d'ancre CP/CS/FTP/VMA et disponibilité; vérifier l'effet sur la cible chiffrée, les refus et la cohérence du résultat conservé. Pour IA, paquet de correction proposé après accord : rendre comparable ancre/version + source canonique au moment de génération/actualisation, garde de divergence et non-régression zones ouvertes, vérifier la cohérence de cible au-delà du format. Brief conservé.

## Reproduction

38 blobs Git vérifiés avant exécution. Node 24.24.0, date logique fixée. Copie intacte du main de référence (ou répertoire des 38 fichiers listés dans le manifeste interne); depuis branche recherche :

```sh
node research/historical-physiology/tfclA2ZReferenceRevisionAudit.mjs /chemin/source-main
```

Deux runs locaux + relecture du runner committé identiques, SHA256 `86999ffc967a54df74b03d3b34585f09d539bae6f03b94ab892aabc2b7e7e5ff`; altération de refreshPlanValues.ts refusée (exit 1). Aucun fichier de production modifié. Audit logiciel, aucune validation physiologique, décision coaching indépendante ou candidature scientificiquement finalisée. 
