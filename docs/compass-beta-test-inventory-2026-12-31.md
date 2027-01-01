# Historique des tests : observation et provenance, pas calibration supposée

## Anomalies constatées
Les deux onglets calculaient des gains théoriques de confiance à partir du type et du nombre de fiches, affichaient des catégories de calibration et des valeurs VLamax comme progression et pouvaient prendre la date d'inscription pour date du test. Des courbes associaient des disciplines distinctes ; l'ordre de stockage ne garantit pas l'ordre des efforts.

## Correction
- Un inventaire commun filtre par athlète, identifiant unique et discipline. Une fiche inconnue reste visible sans interpréter arbitrairement son contenu. Les fiches historiques ne deviennent pas des mesures de G-Index ou une calibration certifiée.
- La date UTC d'inscription est explicitement distincte de la date d'effort déclarée. Seule une date d'effort documentée, valide et compatible avec l'inscription et la date de lecture peut être tracée. Les conflits et les valeurs non utilisables restent expliqués dans l'inventaire.
- Des barres d'observations individuelles sont séparées par sport, unité et nature ; pas d'interpolation, de pourcentage de progression, ni de tendance implicite. La couverture des dates est un décompte, pas un score de confiance.
- Une fiche manuelle TTE versionnée peut être reconnue comme liée au bilan affiché seulement par correspondance exacte des identifiants, dates, seuil, durée, source et déclarations. Le nombre de fiches liées ne certifie pas leur utilisation dans une calibration. Les fiches continues et les comparaisons de deux blocs restent des observations distinctes : aucune nouvelle formule, zone, prescription, hiérarchie, estimation ou cible.
- Dans la Bêta, l'inventaire des nouvelles fiches manuelles et de leurs liens exacts rejoint uniquement la revue coach (pas le rapport athlète). Aucune migration des données existantes.

## Vérification
Cas synthétiques : enregistrement décalé dans le temps, sport et valeur incompatibles, dates futures et contradictoires, liens exacts et seuil changé, doublons, fiches anciennes sans date réelle. Tests de composants et navigateur desktop/mobile avec identités fictives, données sans écriture distante. Le replay privé de dossiers existants compare la projection décisionnelle sans intégrer automatiquement les archives. Aucun dossier individuel, identifiant ou donnée de mesure réelle n'est inclus dans ce dépôt.
