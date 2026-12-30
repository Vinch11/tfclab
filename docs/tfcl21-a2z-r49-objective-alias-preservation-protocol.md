# R49 — Préservation des alias entre forme brute et forme canonique
Pré-enregistrement avant exécution. 30/12/2026. Branche au départ `6b4edbe07066e891e7d934a4a9631860ca398c48`. Périmètre strict : comparaison brute/canonique de Compass, sport principal, prédicteur et catalogue de séances. Aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèses et critères gelés

H1. Pour un alias objectif connu, canonicaliser ne doit pas supprimer une distance, une durée de référence, une famille catalogue ou un sport déjà disponible dans la forme brute; à défaut, la divergence doit être refusée explicitement.

H2. Les libellés composés (Ironman 70.3, Triathlon Sprint) et les alias numériques (70.3, 70,3, 703) sont comparés à leur clé canonique.

H3. Les objectifs inconnus, vides et null ne doivent pas gagner un sport ou une prescription par fallback lors de la canonicalisation.

H4. Le runner vérifie les blobs exacts, la non-mutation, la reproductibilité stable/branche et n'autorise aucune écriture. Toute perte ou divergence est un résultat d'audit, non un correctif.

## Cas pré-enregistrés

Ironman 70.3→703; Triathlon 70.3→703; 70.3→703; 70,3→70,3; 703→703; IM→IM; Ironman→IM; Triathlon Sprint→Sprint; Triathlon Olympic→Olympic; 5 km→5K; 10 km→10K; semi-marathon→Semi; Marathon→Marathon; Trail Ultra→TrailUltra; unknown/empty/null.

Critères de sortie : nombre de consommateurs perdant une information lors du passage brut→canonique, nombre de divergences sport/distance, 100 % non-mutation, 0 autorisation, sorties reproductibles. Ce test n'est ni validation physiologique ni preuve d'efficacité coach.
