# TFCL · lecture croisée des limiteurs (recherche isolée)

Demande Vince, 29–30 décembre 2026 : conserver le workflow Testing Days et la fonction de limiteur à part entière de la dominante glycolytique, améliorer la lecture différentielle et rendre l'évolution comparable au stable. A terme, deux modes de la même application doivent partager le même dossier athlète et les mêmes actions ; le mode sélectionné ne doit jamais dupliquer les dossiers ni altérer les observations. La bêta doit présenter Compass, hiérarchie, rapports et Brief enrichis.

## Livrable de recherche, pas une intégration stable

- Module `differentialLimiterReview.mjs`: G-Index toujours visible comme piste distincte, lecture séparée de la réserve mécanique, capacité aérobie, CP/PMA ou CS/VMA, TTE et durabilité ; borne inférieure et découplage proxy restent distincts.
- Projection commune de l'aperçu coach et affichage HTML / harnais React existant, textes coach et athlète dans l'aperçu Brief local. Rien n'est ajouté au Testing.
- `differentialGIndexReplay.mjs`: utilise le calcul natif épinglé via `gIndexLocalCoachReplay.mjs`, sans modifier ses coefficients. Conserve les écarts signés aux deux repères historiques; seul un intervalle heuristique entièrement au-dessus ou en dessous des deux repères donne une piste directionnelle expérimentale. Un désaccord, une frontière, une entrée refusée ou un contexte incomplet reste indéterminé. Ni seuil, ni score, ni poids ni classification ajoutés.
- Pas de classement prescriptif : la hiérarchie stable reste intacte, un G-Index non admis ne peut occuper un rang calculé. Il reste potentiellement rang 1, 2 ou 3 à terme quand la validité et la pertinence pour le but seront établies.
- N'exécute pas de nouveau test obligatoire ni de saisie supplémentaire dans l'app. Pas d'appel réseau ni de données réelles ou de plan exporté. Les vues de rapport sont des extraits de recherche, pas des modifications des rapports de production. L'interface de comparaison stable/bêta réelle doit être testée indépendamment ; ce commit ne crée pas une route de production.
- Aucun déploiement, fusion, modification des zones, rangs ou plans. La PR de recherche reste non admise.

## Validation logicielle

9 tests ciblés nouveaux/partagés réussis, 20 tests de non-régression de projection existants réussis, 0 échec. Contrats testés sur cas fictifs uniquement. Compilation React complète, rendu navigateur, persistance, environnement bêta réel, critères scientifiques et activation non vérifiés ici. Le lecteur de comparaison ne prouve pas l'aptitude individuelle et ne s'applique pas aux résultats réels sans validation.

## Sources de la démarche

Quittmann et al. 2025, PMID 41171430 (validité de la VLamax non établie pour la prédiction ≥1 min); Sitko et al. 2022, PMID 35835698 (temps à FTP estimée variable, mesurer séparément); Maunder et al. 2021, PMID 33886100 (durabilité distincte des caractéristiques à frais); Kolsung et al. 2020, DOI 10.3389/fphys.2020.01098 (effort variable différent de l'effort constant, sans diagnostic de glycolyse individuelle).


## Contre-vérification du calcul natif du brouillon Lovable — 30/12/2026

Rejeu JavaScript/TypeScript local (Node 24) des fonctions natives extraites du **commit de brouillon `fcb1c260679504254c9159cf88954e30f84e29c2`**, sans modifier leurs coefficients ni leurs branches exécutables. Seuls import type-only et résolution d'extensions ont été adaptés au moteur Node. Ce sont des cas artificiels d'arithmétique et non des mesures d'athlètes ou une validation scientifique. Le C1 vélo a le même blob que la branche épinglée (`0127f08527eae65784d56f64e36577c6cd35d588`), le C0 CAP est une version différente (`bd932a34627e15ad117fef40da66dc1fa10e4c1f`).

### Bike Day sans P60 ni Pmax5s présumée

FTP 300 W, puissance 5 min 350 W, qualité protocole fixée à 3 pour le rejeu, pas de TTE, VO₂max ni poids. Aucune conversion 10 s → 5 s.

| P30 (W) | Sortie native | Enveloppe heuristique | Qualité CP native |
|---:|---:|---:|---|
|450|0,34|0,24–0,44|implausible ; P30 écartée du Score G|
|550|0,34|0,24–0,44|implausible ; P30 écartée du Score G|
|650|0,39|0,29–0,49|suspecte ; poids réduit|
|750|0,43|0,33–0,53|suspecte ; poids réduit|
|850|0,47|0,37–0,57|suspecte ; poids réduit|
|950|0,50|0,40–0,60|suspecte ; poids réduit|

La présence de `components.r30` ou `S30` **ne suffit pas** à prouver que le signal est utilisé : lorsque la qualité CP est « implausible », la formule supprime les indices courts malgré la présence de leurs ratios. À FTP 300 W et P5 420 W, la sortie native est 0,79 pour P30 de 470 à 1020 W par pas de 100 W, avec qualité CP implausible dans les sept cas : preuve logicielle que le résultat numérique ne démontre pas à lui seul une distinction de profils. Pour P5 330 W, la sortie passe de 0,35 à P30 730 W à 0,20 à P30 830 W (CP implausible, exclusion de P30). **Refus d'interprétation dans la bêta** : aucune catégorie ou adéquation quand P60 manque ou un signal est écarté ; ne pas demander de test supplémentaire. Les P30 et P5 observées restent visibles indépendamment, sans prétendre mesurer la glycolyse.

### CAP : anomalie toujours présente dans la version du brouillon

VMA 18 km/h, allure seuil 240 s/km, pas d'autres entrées, sprint 15 s : 85 m → 0,47 ; 115 m → 0,55 ; 130 m → 0,58 ; 139,99 m → 0,58 ; 140 m → 0,51 ; 145 m → 0,51. Le saut descend de 0,07 lorsque le sprint augmente de 0,01 m. La valeur est impropre au classement glycolytique dans cette version. Maintenir le sprint et la fraction d'utilisation comme observations distinctes ; ne pas modifier la formule au hasard.

### Conséquence pour le développement

Un nouveau Compass peut exposer ces différences, la provenance, la couverture partielle, les contraintes et les données écartées sans rendre le diagnostic prescriptif. Le G-Index doit rester une piste autonome et potentiellement prioritaire après admission ; aucun résultat arithmétique ne justifie à lui seul une hiérarchie. Les mêmes contrôles doivent être partagés par Compass, limiteurs, rapports et Brief. Aucun test supplémentaire, aucune écriture de dossier, aucune fusion/publication.


## Contre-audit du brouillon bêta 86a4b654 — correctif à intégrer (30/12/2026)

Le dernier code Lovable est `86a4b6548c386cffbb79a2ea3a896a8aed22fe68`, mais l'aperçu reste au commit `fcb1c260679504254c9159cf88954e30f84e29c2` et le message `umsg_01mb3027kff24artfxby58asxy` est en attente d'une intervention dans l'éditeur (sans carte d'approbation exposée). Aucun accès aux dossiers réels, aucune fusion ou publication.

J'ai extrait les fichiers nécessaires de ce commit et exécuté les quatre suites de la bêta avec un adaptateur local Node 24/Assert des matchers Vitest (résolution des alias/extensions et importations type-only adaptés à Node). Ce n'est **pas** une exécution Vitest ni une compilation de l'app. Le code original a réussi 39 cas et échoué 2 : dossier sans P30 classé "technique" au lieu d'indéterminé, et test d'isolation textuel confondant des commentaires mentionnant Nolio avec un appel réseau. Les scénarios fictifs à FTP 270 W/P5 310 W montrent 0,34 [0,27;0,41] vs 0,56 [0,49;0,63] sur l'échelle héritée, pas de validation physiologique.

Contre-exemples reproduits :
- Provenance déclarée "unknown", records Nolio marqués non maximaux/estimés, et Pmax explicitement étiquetée sprint 10 s : tous pouvaient obtenir un rejeu strict avec comparaison au-dessus des deux repères.
- Objectif inconnu : le lecteur TTE obtenait un repère 50 min par repli legacy ; FTP 320 W et P5 310 W affichaient 103,2 % d'utilisation.
- Une valeur CP/CS/W′/D′ ajustée, même confirmée, reste une estimation ; un résultat bloqué ou périmé ne doit pas porter une étiquette de mesure confirmée.

Correctif **isolé, non appliqué à Lovable** : `research/historical-physiology/beta-provenance-guard.patch` (commit 7d70524063071e96de0c751d14a5d84ff9333fe8). Il est construit pour le SHA Lovable 86a4b654 uniquement, `git apply --check` vérifié sur les fichiers exacts extraits. Il empêche les comparaisons issues de ces entrées, conserve les observations brutes non vérifiées comme telles, n'utilise aucun nouveau seuil glycogénique ni coefficient, et ajoute dix cas de régression. **51 tests réussis, zéro échec** avec l'adaptateur local Node (39 succès/2 échecs avant correctif). Aucun test réel de navigation, compilation TypeScript/Vite, PDF, écriture/lecture production ni validation scientifique n'en découle.

À la reprise Lovable, intégrer les modifications de ce patch proprement dans le brouillon, en contrôlant les éventuels changements depuis 86a4b654 ; vérifier les sources/metadata réellement produites par Testing Days et la pertinence des gardes-fous, lancer Vitest et la compilation complète, valider les surfaces et le processus de bascule. Ne pas importer automatiquement dans main. Ne pas utiliser les données des athlètes pour calibrer de force ou modifier les coefficients. Statut final de hiérarchie : les rangs stables restent inchangés, les pistes beta distinctes et non classées jusqu'à admission scientifique et décision de coaching.


### Contre-audit d'intégration — complément au premier patch (30/12/2026)

Le brouillon reste en attente d'une intervention dans l'éditeur et l'aperçu au SHA précédent. Aucun envoi Lovable supplémentaire, aucune validation/fusion/publication et aucune modification de données.

Deux incohérences supplémentaires identifiées par lecture du code exact du SHA 86a4b654 :
- **Bilan CAP partagé :** `dashboardAnalysis.ts` produit un `effectiveCloudSnapshot` où l'allure dérivée de VC peut avoir été mise à null si la référence n'est plus admissible ; `Index.tsx` utilisait cette copie pour la bêta, alors que `ExportTools.tsx` et `AiBriefPage.tsx` sélectionnent le bilan brut. Un même identifiant de bilan n'assure donc pas la même lecture native. Le correctif transmet le bilan brut retenu par `effectiveRefs.snapshotUsed` au Compass bêta, sans toucher à la lecture stable, et le lecteur natif rejette une allure dérivée de VC lorsque cette dernière manque, est périmée, rejetée, malformée ou que la valeur n'est plus celle du bilan. Il s'appuie sur le lecteur critique TFCL existant, sans ajouter de seuil. Il ne substitue pas silencieusement une nouvelle allure.
- **Changement de compte :** le hook de rôle conservait temporairement le booléen d'autorisation du précédent utilisateur jusqu'au prochain effet React. Le correctif lie la preuve du rôle à l'identifiant authentifié courant (échec fermé lors d'une erreur), protège l'activation du mode et efface le drapeau de session au logout ou au changement de compte observé par le provider. Aucun identifiant d'utilisateur n'est stocké. Le choix reste conservé lors d'un rafraîchissement dans une session existante. Le passage par un changement d'authentification pendant le démontage/rechargement complet du provider reste à vérifier en navigateur.

**Correctif complémentaire isolé** (à appliquer *après* `beta-provenance-guard.patch`, pas sur main) : `research/historical-physiology/beta-integration-guard.patch` (commit `c67657c41a893f7a67877631cf1a9f64048dab68`). `git apply --check` réussi sur les sept fichiers de base. Le rejeu des quatre suites avec l'adaptateur Node/Assert réussit maintenant **52 cas, 0 échec**, dont une nouvelle régression sur la VC absente/périmée/incohérente et plusieurs entrées malformées. Le rôle et le provider n'ont pas été exécutés en React : ils constituent des corrections de code préparées, non des résultats de test d'accès. Aucun Vitest officiel, build Vite/TypeScript, aperçu actualisé, PDF ou dossier réel vérifié.

**Hiérarchie encore à résoudre dans Lovable.** Les quatre surfaces utilisent déjà le lecteur beta commun, mais leur entrée de rang stable n'est pas canonique : Index et exports prennent les libellés de diagnostic aligné, le Brief lit les écarts de prescription puis applique l'ordre/exclusions du coach et peut donner d'autres libellés et davantage d'axes. Ne pas considérer le rendu commun comme une preuve d'identité du rang. À la reprise, utiliser un contexte de lecture partagé à référence stable explicite, en respectant les exclusions et priorités validées du coach et sans modifier les prescriptions stables ; ou, si certaines listes représentent intrinsèquement des objets différents, nommer clairement leur origine et afficher une hiérarchie beta canonique identique dans les quatre surfaces. Tester les cas de surcharge manuelle, exclusion, profils et objectifs différents, données absentes/conflits, sportif triathlon et changement normal de bilan. Ne pas donner un rang expérimental au G-Index par convention ; toute promotion doit être justifiée par des signaux admissibles et une règle documentée, ou rester non classée.

**Vérifications à la reprise :** contrôler que le provider est bien sous AuthProvider sur tous les chemins, test React du changement de compte coach → autre coach/non-coach sans rendu transitoire autorisé, déconnexion/reconnexion et erreur de profil, rafraîchissement, bascule stable/bêta et ouverture directe /beta ; contrôler accès via RLS et aucune écriture de données, pas de simple confiance au contrôle UI. Vérifier la concordance réelle du dossier et du bilan dans les quatre surfaces, les exportations/copies et PDF à l'identique, la navigation mobile et les actions stables. Regénérer les manifestes de release si le build final le requiert, sans toucher aux hashes de prescription IA/DET. Appliquer et adapter les deux patches de recherche uniquement via Lovable au dernier SHA après levée de la pause ; exécuter les suites officielles, compiler et vérifier le preview du même SHA. La décision et les preuves physiologiques demeurent séparées des preuves de logiciel. La demande d'acceptation du diff final par Vince reste obligatoire avant publication.


## Candidat local complet reconstruit sur GitHub — 30/12/2026, 17h

Le brouillon Lovable reste exactement `86a4b6548c386cffbb79a2ea3a896a8aed22fe68`, preview `fcb1c260...` et message en pause sans approbation disponible par API. **Aucune modification de Lovable, main, données ou production.** La base GitHub `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7` reste identique à main. Téléchargement de l'archive publique exacte par HTTPS avec validation TLS normale ; extraction locale isolée sous `/tmp/tfcl-beta-candidate-i6USog/app`, récupération des 26 fichiers du brouillon au SHA exact via Lovable. Diff reconstitué : 26 fichiers, **2 239 additions / 6 suppressions**, exactement les comptes Lovable par fichier. Les deux patches précédents ont passé `git apply --check` puis ont été appliqués dans ce candidat. Le dépôt GitHub est public : aucun transfert massif du code non publié du brouillon, aucun fichier de configuration secret ni dossier d'athlète. Seul un patch incrémental de recherche est partagé.

### Intégration de la hiérarchie et des droits
Troisième patch `research/historical-physiology/beta-canonical-context.patch` (commit `d781cb429a21a4bb0f9ef338ef5ce80c9568d0ba`), à appliquer **après** les deux patches précédents sur le SHA de brouillon exact, puis adapter au SHA Lovable lors de la reprise. `git diff --check` et vérification inverse du patch réussis. Le nouveau adaptateur `lib/diagnostic/betaDossierContext` prend le dossier brut déjà chargé, filtre bilans/tests/checkins sur l'identifiant de l'athlète, choisit le bilan actif (ou dernier) par le lecteur stable, reprend les rangs structurés du Brief IA (diagnostic, ordre et exclusions enregistrées) sans modifier le Brief stable. Index transmet le même contexte aux rapports ; Brief lit le même adaptateur, uniquement en mode bêta. Les libellés distinguent cette référence du diagnostic simplifié du Compass ; la consigne manuelle du coach reste prioritaire. G-Index non classé tant que non validé, sans nouvelle formule. Aucun autre calcul stable, zone, prescription, changement de modèle ou stockage.

Premier vrai `tsc --noEmit -p tsconfig.app.json` sur le brouillon corrigé : erreur TS2339, `catch` indisponible sur le `PromiseLike` de Supabase. Corrigée explicitement par `Promise.resolve(...)`. La porte de /beta fait désormais la même vérification de rôle serveur associée au compte courant, en lecture seule, sans passer par le hook historique `useProfile` susceptible de créer un profil manquant. Les autres routes gardent leur porte stable. Tests React sur compte coach fictif, retour stable, changement d'utilisateur sans rendu transitoire, logout et erreur de profil ; pas de fournisseur réel.

### Preuves de test
- Installation des **962 packages** avec Bun 1.5.0, lock Bun gelé ; npm ci a révélé une incompatibilité préexistante du package-lock.json avec package.json (ne pas modifier les dépendances). Vitest officiel 4.1.9 : 52/52 après les deux premiers patches, puis 56/56 (6 suites) après contexte/roles. Un septième test avec le **vrai** lecteur stable de diagnostic/ordre coach et une fixture synthétique vérifie promotion et exclusion enregistrées, sans écriture (1/1). Total ciblé 57 cas réussis ; plus de simple adaptateur Node Assert.
- Suite front réelle exécutée (commencée avant le dernier test ajouté et l'ajustement final de porte route) : 4575 tests, 4567 réussis, **1 échec**, 1 pending, 6 todo ; 1491/1492 suites. Echec `CompassPerformanceComparison.test.tsx:194`, libellé TTE CAP 30 min non trouvé. **Reproduit exactement sur la base GitHub publique non modifiée** : 15/16 tests, même assertion. Ne pas attribuer à la bêta ; signaler à l'audit A à Z. Pas de correction de stable dans ce travail.
- Vite build candidat (avant dernier retrait de la porte historique) : réussi en 50,88 s, PWA générée, environnements Supabase fictifs sur loopback sans accès aux vrais dossiers et déclaration `attested=false`. Avertissements taille bundle et Browserslist, pas d'erreur. Nouvelle déclaration calculée après dernier ajustement : releaseId `1f4a59a593080d50f8e22fe33556b7ba84aa03c8e10a576d494eb3ae15f29eb8`. Les hashes IA/DET et contrats/catalogue/lock restent inchangés. Nouveau build lancé pour ce dernier état. Le 2e tsc a été tué par manque de ressources lors d'exécution concurrente, à rejouer seul ; ne pas le compter comme réussi.
- Les PDF réels, la recette mobile sur vrai navigateur, les données/permissions RLS réelles, l'aperçu Lovable du dernier SHA et le transfert final restent non vérifiés. La validité physiologique reste séparée.

À la reprise, utiliser le candidat local si encore présent (répertoire indiqué), les logs dans le dossier parent et les trois patches de recherche. Ne pas fusionner la PR #616, qui n'est pas le candidat compilé. Pour la livraison, appliquer via Lovable sur le dernier SHA, régénérer le manifeste sur les fichiers exacts, relancer tsc/Vitest/build sur la version réellement livrée, conserver stable par défaut et vérifier les quatre surfaces + les vrais dossiers en lecture autorisée. Rollback avant mise en production : laisser le brouillon non accepté ; après éventuelle acceptation explicite, revenir au commit stable sauvegardé par le diff / remettre le sélecteur stable (sans migrations ni données doublonnées).
