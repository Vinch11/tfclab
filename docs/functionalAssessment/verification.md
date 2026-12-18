# Bilan fonctionnel — vérification du brouillon

## Périmètre

- Navigation `/diagnostic`, `/diagnostic/tests`, fiche `/athlete/:id` et suivi du dashboard → `/diagnostic/bilan-fonctionnel?athlete=…`.
- Wizard : repos facultatif, squat, haie, fente, cheville hors total, épaules, jambe tendue, pompe, stabilité rotatoire, bilan.
- FMS Level 1 Manual V2.9, novembre 2021, téléchargé HTTP 200 et relu. Schémas originaux en SVG, aucune photo ou illustration du manuel réutilisée.
- Le manuel 2021 ne donne pas de score 2 diagonal en stabilité rotatoire : il reste homolatéral avec décalage au décollage ou sortie de l'axe. Pas de contact coude-genou de l'ancien protocole.
- Épaules : le manuel précise de coter au score inférieur à égalité avec une limite. Cheville : couleur hors total, douleur associée met la fente à 0.
- Les deux articles Cook 2014 restent cités comme contexte, jamais comme source du geste rotatoire 2021. Le lien FunctionalMovement Article 916 répond « Page Not Found » et n'est pas cité comme preuve.

## Stockage et accès

Migrations enregistrées `0004_functional_assessments`, `0005_functional_assessment_validation`, `0006_functional_assessment_coach_only`. Appliquées uniquement au backend isolé du brouillon. Le rôle STAFF_COACH protégé et la fonction `is_staff_coach` existants sont réutilisés, sans système de rôles concurrent.

Essais HTTP contre `127.0.0.1:8001`, avec comptes d'exemple uniquement :
- coach propriétaire : lecture 200, création, mise à jour, rechargement ;
- second coach : lecture vide, UPDATE/DELETE ne ciblent aucune ligne, INSERT sur l'athlète du premier coach refusé 403 ;
- accès sans session : aucune ligne exposée ;
- propriétaire avec rôle ATHLETE_LOISIR : aucune ligne lisible, création refusée 403 ;
- scores >3, structure invalide, HRV sans métrique, saturation >100 et changement d'athlète d'un bilan refusés 400.

Aucune donnée de production lue ou copiée. Des bilans d'essai ont été créés dans ce brouillon sur les athlètes d'exemple déjà présents. Aucun dossier individuel réel dans le dépôt.

## Navigateur réellement exécuté

Python Playwright, Chromium installé, `http://localhost:8080` :
- entrée depuis Diagnostic ; sélection, nouveau bilan, saisie de repos ;
- sept mouvements synthétiques 2/2/2/2/1/2/3 → 14/21 ; cheville orange/vert exclue ;
- fin, sauvegarde, rechargement et commentaire conservé ; historique et second brouillon indépendant ;
- avertissement avant fermeture et enregistrement ;
- comparaison datée : delta squat −1, global incomplet non comparé ;
- douleur squat 0 sauvegardée puis relue, remise à 2 ;
- liens fiche athlète et Tests avec présélection ;
- 1280×1800 et 375×812, pas de débordement horizontal ; actions de bilan partiel toutes dans les 375 px ;
- schémas départ/arrivée capturés et relus (huit tests) ;
- impression `/print-preview` et PDF A4 produit par Chromium : complet 2 pages, partiel 1 page, texte relu, les deux pages inspectées en image.

## Limites

- Les schémas sont simplifiés ; ils accompagnent, mais ne remplacent pas une formation FMS ni l'observation réelle.
- L'impression native interactive Safari/iOS n'a pas été exercée : l'export réutilise le parcours déjà existant, vérifié ici sous Chromium.
- Pas de validation clinique, pas de diagnostic, pas d'exercice destiné à corriger une douleur.
- Aucun déploiement des fonctions hébergées : contrôle GET des deux générateurs locaux uniquement, sans génération de plan.
- Aucune publication, fusion, modification de beta/Compass ou mutation de production.

## Résultats finaux

- Vitest : 8 fichiers, 45 tests passants (30 tests propres au module, 15 non-régressions Dashboard, CoachOnlyGate et PrintPreview).
- Dernier contrôle plateforme : `build OK` (typecheck inclus).
- Déclaration de version vérifiée : `9359b2da48d84ca45ea6244d803a9c6aeca75dbced372b5965e7e2567c4f8d7a`.
- Les deux générateurs locaux répondent GET `?release=1` HTTP 200 avec cet identifiant, sans génération. Aucun générateur hébergé déployé.
- `/plan-release.json` sur le serveur local de développement répond 404 ; la déclaration est contrôlée par le script officiel et la compilation, pas présentée comme une attestation de frontend publié.
