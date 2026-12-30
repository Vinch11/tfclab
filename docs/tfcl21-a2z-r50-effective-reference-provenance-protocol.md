# R50 — Provenance et garde-fous des références effectives vers le diagnostic
Pré-enregistrement avant exécution. 30/12/2026. Branche au départ `b5e9aa47b4bb1aa2ba58e4256e239e374e278dcf`. Périmètre strict : `referenceSnapshot`, `effectiveRefs.getEffectiveRefs` et leurs sorties synthétiques; aucun historique individuel, Nolio/Garmin, IA externe, Brief ou plan réel.

## Hypothèses et critères gelés

H1. Une référence effective transmise au diagnostic doit conserver au minimum valeur, date, source/protocole et statut de qualité; les valeurs dupliquées depuis un bilan antérieur doivent conserver leur date de mesure.

H2. Les contrôles numériques appliqués au snapshot doivent aussi s'appliquer aux fallbacks du profil; une valeur hors domaine ne doit pas être acceptée silencieusement.

H3. Un snapshot futur ou une date invalide ne doit pas devenir automatiquement la référence courante sans état explicite.

H4. Le runner extrait les fonctions natives de sélection et d'effectivité, contrôle des fixtures synthétiques non mutées, répète stable/branche et n'autorise aucune écriture. Ce test n'est ni validation physiologique ni preuve d'efficacité coach.

## Cas pré-enregistrés

1. Snapshot complet avec `field_sources` (lab/protocole) : vérifier que la sortie conserve ou non ces métadonnées.
2. FTP/VMA absents du snapshot mais présents dans `athlete.refs`.
3. Poids repris d'un bilan antérieur : vérifier `carriedFrom`.
4. Snapshot FTP hors domaine + profil valide.
5. Profil FTP hors domaine : vérifier si le garde-fou est appliqué.
6. Snapshot futur sélectionnable par date.
7. Valeur snapshot « watch » avec protocole absent.

Critères de sortie : provenance/date/qualité observables, refus des valeurs hors domaine, traitement explicite du futur, 100 % non-mutation, 0 autorisation, reproductibilité stable/branche.
