# Étape 56 — Un taux sprint/lactate sur 5–30 s n'est pas une référence générique 15 s (vélo)

19 décembre 2026, branche de recherche uniquement. [Protocole](historical-physiology-lactate-duration-transport-protocol.md) gelé dans `a3e43b820c26a0651947d4dd108741e473e7324d` après repérage de l'abstract et avant lecture du tableau complet ; complément secondaire `9e856981d2c9f4f509b1c5cd21d95c50924d7155` après lecture du tableau mais avant calcul. SHA256 du protocole final : `b2a4e7819e602b329c4bc7431766015600ba0c27d93d9a0d3eb6ebd63ab4d46b`. Analyse secondaire sur données agrégées déjà publiées, pas essai prospectif en aveugle.

## Source et admissibilité

Ozkaya O, As H, Peker AT, Burnley M, Jones AM (2026), [article, DOI 10.1007/s00421-026-06290-x](https://doi.org/10.1007/s00421-026-06290-x), publication en ligne le 29 juin 2026. Méthodes et tableau 1 consultés ; 12 hommes actifs (âge moyen 26,6 ± 6,6 ans), six durées maximales sur cycloergomètre en ordre aléatoire sur visites distinctes (5, 10, 15, 20, 25, 30 s). Lactate capillaire de repos avant échauffement, prélèvements immédiatement puis à 1, 3, 5, 7 et 10 min. Taux = (pic post-effort – repos) / durée complète, **sans correction du temps alactique**. Départ de la charge à 120 rpm ; résistance adaptée à la durée (10–12,5 % de la masse). L'effet de durée n'est donc pas isolé de l'effet de résistance. Ne pas importer le résultat vers CAP, femmes, juniors, autres protocoles ni VLamax corrigée. Le texte ouvert et ses moments agrégés sont utilisés ; la disponibilité annoncée des données individuelles est sur demande. Aucun accès aux données individuelles, aucune numérisation, aucun contact, aucun transfert.

## Transport des taux, cible 15 s

Le même groupe a une moyenne ± SD de 0,48 ± 0,10 mmol/L/s au 15 s. Le calcul borne les erreurs **sur ces 12 sujets**, même si la covariance appariée n'est pas publiée ; ce ne sont ni IC populationnels ni intervalles de prédiction. Avec \(b=\bar x_d-\bar x_{15}\), MAE ≥ |b| ; RMSE² = b² + (11/12) SD(différence)². SD(différence) est comprise entre la différence absolue et la somme des deux SD (Cauchy–Schwarz). Les bornes ci-dessous propagent également ±0,005 sur chaque moyenne et SD affichée. Critère numérique préexistant : MAE minimale strictement supérieure à 0,02 réfute l'échange à cette résolution. Ce seuil est une résolution logicielle, **pas** une marge clinique ni une norme.

| Durée substituée | Taux moyen ± SD (mmol/L/s) | Biais min–max | MAE minimale | Enveloppe RMSE | Échange réfuté ? |
|---|---:|---:|---:|---:|---|
| 5 s | 0,70 ± 0,20 | +0,21 à +0,23 | 0,21 | 0,2270–0,3755 | oui |
| 10 s | 0,58 ± 0,14 | +0,09 à +0,11 | 0,09 | 0,0945–0,2634 | oui |
| 20 s | 0,47 ± 0,09 | −0,02 à 0 | 0 | 0–0,1925 | indéterminé |
| 25 s | 0,45 ± 0,06 | −0,04 à −0,02 | 0,02 | 0,0350–0,1676 | indéterminé (égalité) |
| 30 s | 0,41 ± 0,04 | −0,08 à −0,06 | 0,06 | 0,0768–0,1644 | oui |

**Primaire : 3/5 comparaisons réfutées, 2/5 indéterminées, 0 équivalence démontrée.** Vérification secondaire en divisant les moments de ΔLa par la durée nominale (même mesure, pas nouvelle cohorte) : 6/6 moyennes/SD compatibles avec les arrondis du taux. MAE minimale 0,2180 ; 0,0965 ; 0,01308 ; 0,03173 ; 0,07083 respectivement. 25 s supplémentairement réfuté, donc 4/5 ; 20 s reste indéterminé (RMSE compatible entre 0,01705 et 0,17730). Ne pas convertir ces résultats en une équation de correction personnelle.

## Contrôle externe d'une constante figée Harnish A1 V2

Cible 15 s non corrigée, mêmes 12 participants externes, aucun ajustement sur eux.

| Prédicteur constant (étape 30) | Biais nominal | RMSE nominale | Enveloppe RMSE arrondis |
|---|---:|---:|---:|
| 0,4953 (même convention) | +0,0153 | 0,09696 | 0,09154–0,10256 |
| 0,7139 (convention corrigée, volontairement incompatible) | +0,2339 | 0,25274 | 0,24631–0,25919 |

Les deux constantes ne se recouvrent pas sur l'enveloppe d'erreur ; la convention importe. Le résultat ne signifie pas que la constante harmonisée est une bonne estimation individuelle. La MAE exacte, la couverture et les erreurs par personne restent inconnues. La pente absolue préfixée à l'étape 31 n'est pas testable : le tableau exprime Pavg en W/kg et le produit des moyennes masse × W/kg ne restitue pas les watts moyens sans covariance. Aucun historique libre strictement antérieur apparié à un taux sanguin et au modèle publié TFCL : **0 paire historique admissible**. Aucun score de coaching évalué.

## Reproduction et conséquences

```sh
cd research/historical-physiology
python -B lactate_duration_transport.py
python -B -m unittest -v test_lactate_duration_transport
```

5/5 tests unitaires exécutés localement (identité de RMSE appariée et constante sur données fictives, propagation d'arrondi, seuil strict, refus d'entrées invalides, cohérence des six durées). Code standard Python, exclusivement moments agrégés publiés. Les tests ne valident pas la physiologie. Le résultat empirique empêche de substituer aveuglément une autre durée au 15 s ; une durée non réfutée ne devient pas admise. Une observation historique peut être vue séparément, sans inférence quantitative ni prescription. Aucun nouveau paramètre admissible pour la projection Compass ou Brief ; aucun changement de ces interfaces, classement, IA/DET, plans, zones, Nolio ou production.

Prochaine validation : obtenir légalement des historiques pré-sprint appariés par sujet avec protocole sanguin compatible, inclure la puissance en watts et son horodatage, cohorte indépendante et méthodes harmonisées. Évaluer le modèle figé, l'erreur individuelle et la couverture ; poursuivre en parallèle la pertinence des décisions coach contre une appréciation indépendante datée. Les critères bêta restent inchangés.
