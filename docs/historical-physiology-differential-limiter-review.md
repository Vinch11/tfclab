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
