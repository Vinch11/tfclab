# R43 — fréquence cardiaque par sport : contrat DET et restitution des plans
30/12/2026. **Audit logiciel ciblé, pas validation physiologique, clinique ou efficacité coach.** Population humaine 0. Stable TFCL 2.1 `ad01e92b6ba3635c85a87af1ceb7eef97c4941e7`, départ brouillon PR #595 `5e38892efe52095b8b1642b2ab95ea11a67fcae6`. [Protocole](tfcl21-a2z-r43-hr-det-restoration-protocol.md) gelé initialement `796a6105`, addendum format `2e639c45` avant son évaluation. [Exécutable](../research/historical-physiology/tfcl21HeartRateDetRestorationAudit.mjs) `49ad1c40`. R34 (écart grilles selon discipline) et R21 (actualisation mécanique) non rejoués.

## Trajet code vérifié
- `src/pages/AITrainingPlanPage.tsx` L1229–1243 : diagnostic → PlanAthleteData, FCmax de la référence effective et FC repos du snapshot actif; une FCmax et une FC repos, pas de FC par sport dans cette projection. L4291 readInput transmet athlete/config/diagnostic au panel; `integrations/det/DetCoachPanel.tsx` appelle le worker natif. Le worker embarque une table standard cardiaque et des textes de catalogue; leur présence ne prouve pas qu'ils sont choisis. Le contrat `Zd` copie athlete/config et calcule fingerprint; seules les sorties effectivement sélectionnées sont évaluées ici.
- `src/components/AIPlanViewer.tsx` L380–385 enrichit titles/details selon sport via `enrichWithAbsoluteValues` (`src/lib/plan/renderIntensities.ts`), la table est construite L1141–1165 depuis la référence actuelle, FC incluse (une grille), le suivi de dérive L1168–1192 appelle `computePhysioDrift`, `refreshPlanAbsoluteValues` (`src/lib/plan/refreshPlanValues.ts`). L1692–1718 annonce des valeurs à jour si items vide, badge FC personnalisé/standard et annonce que watts, allures et bpm sont recalculés à l'affichage. **Le rendeur applique les intensités mécaniques, pas la conversion %FCmax→bpm**. Le refresh supprime certaines parenthèses contenant bpm, mais pas les formulations FC explicites, et enregistre la nouvelle référence; les FC repos ne figurent pas dans les refs de dérive.
- `src/lib/validationSchemas.ts` L47–48 filtre FCmax 100–250 et repos 30–90 à la saisie; D repos160 est volontairement injecté hors domaine, pas preuve d'une voie UI acceptant cette valeur. Les grilles numériques sont des sorties du modèle TFCL; ni ces filtres ni les grilles ne valident des seuils.

## H1/H3 — résultats worker DET réel (pas le LLM)
Chaque version : 12/12 plans proposés sur 3 bases × 4 états FC; 0 refus (fixtures préalablement connues générables). A180/55, B165/50, C absentes, D180/160, autres entrées fixées; tri B2 R41 conserve son montage sport_main CAP non représentatif. Gzip natif exact, action generate seule en VM hors ligne.

| Base | Créneaux par variante | Cibles structurées par variante | Paires B/C/D vs A — session/détails identiques |
|---|---:|---:|---:|
| vélo FTP | 30 vélo | 53 | 3/3 |
| CAP 10K | 22 CAP | 40 | 3/3 |
| 70.3 | 57 (11 vélo,19 CAP,24 natation,3 brick) | 61 | 3/3 |
| Total des 12 plans | 436 | 616 | 9/9 |

9/9 fingerprints distincts après changement FC, 9/9 séquences/cibles/doses/détails identiques. 0/616 cibles avec valeur textuelle FC/bpm repérée, 0 consigne absolue bpm et 0 %FCmax dans les titres/détails finaux des 436 créneaux. 4 lignes de surveillance qualitative « dérive FC/RPE » (une par variante vélo), **pas** une cible en bpm. Le worker évalué utilise des cibles mécaniques, domaines, RPE, et peut correctement ne pas exploiter la FC pour les variantes; il ne faut ni imposer une cible cardiaque ni prétendre que le worker a validé la référence FC. L'absence FC ne provoque aucune cible cardiaque inventée dans ces cas. Pas de preuve pour toutes les branches du catalogue, pour la préservation des FC spécifiques en entrée ou pour tous les plans. La comparaison R43 ne change ni ordre des limiteurs du diagnostic ni autres références.

## H2 — restitution et actualisation, hors plans réellement produits
32 cas primaires (2 sports × 4 états × 4 textes) ; mêmes ancres mécaniques R34 A1 FTP250, VMA16, seuil270 s/km, objectif IM, ambition age_group. La cible modèle Z2 présentée à titre de comparaison, pas recommandation :

| FC max/repos | Z2 modèle vélo | Z2 modèle CAP | grille FC unique de la table IM |
|---|---:|---:|---:|
| 180/55 | 117–131 bpm | 127–145 bpm | 117–131 |
| 165/50 | 107–120 | 116–133 | 107–120 |
| inconnues | absente | absente | absente |
| 180/160, hors domaine | 142–148 | 148–156 | 142–148 |

- Positif : 8/8 Z2 seules affichent le repère mécanique natif (168–194W vélo, 5:26–6:22/km CAP), indépendant des FC; 0/16 textes sans bpm initial en acquièrent, y compris état C, 8/8 textes 72% FCmax restent relatifs. Cette conservation n'est pas un calcul absolu.
- **P1 restitution** : 16/16 textes FC absolue autonome ou parenthèse "(FC 140 bpm)" inchangés même après refresh; 4/4 variantes B hors des deux Z2 modèle pour comparaison (2/2 textes explicitement mixtes); 4/4 C référence absente et 4/4 D FC repos hors domaine. A vélo Z2 et 140 hors grille; A CAP 140 dans grille; la FC explicite seule n'affirme pas Z2. Cela ne prouve pas une intensité réelle dangereuse ou une prescription incorrecte, mais réfute la garantie d'actualisation. B affiche 1 item FCmax -8,3% avant, 0 après sur 8/8 cas; C (perte de référence) et D (repos seul) 0 item avant et après sur 16/16 cas. Dans toutes les fixtures, la nouvelle référence est enregistrée même si zéro texte changé.
- Addendum 8 cas : B/C × vélo/CAP × "72% FCmax (130 bpm)" et "Z2 (130 bpm)". 8/8 parenthèses supprimées, 0/8 bpm recalculés. B (FCmax disponible) perd la valeur absolue, C (inconnue) refuse de fait l'absolu, positif. Pour les deux, l'annonce générale de recalcul des bpm ne décrit pas le comportement de la fonction.
- Conséquence coach : si une consigne FC absolue est présente dans un ancien plan (ex. parcours IA, import/édition), l'actualisation peut conserver une référence obsolète ou la faire disparaître sans remplacement, tout en réenregistrant la référence et en supprimant l'indice de dérive. Ni le libellé de grille personnalisée ni la présence de FCmax ne certifient l'usage de la bonne discipline. Ne pas extrapoler aux 12 plans DET testés (aucune cible cardiaque absolue détectée). Le Brief natif n'a pas été modifié.
- Candidate pure de revue 30/40 textes avec revue requise (FC absolue sans preuve, FC relative sans max, ou repos hors domaine de saisie natif; cas légèrement conservateurs), 0/40 permissions de prescrire, 40/40 textes conservés en entrée, 12/12 fixtures worker non mutées. Aucune nouvelle classe, score, norme ou conversion. Séparer intention relative, ancre FC par discipline et date/protocole, absolu historique/humain, avertissement si référence perdue/incompatible; corriger seulement la restitution et le statut de revue après accord.

## Reproductibilité et limites
Node 24.24.0 ; runner attend deux répertoires stable/branch avec 68 blobs (34×2) vérifiés sur les deux commits, gzip entier SHA256 `419ff8aca16368f84c1e3dd274eb20db08427faf6592a0b35e157c5e046f8025` et worker décompressé `7a8f44c16e1a70e07571aac862771be206300d9d2b3b5b559758cb8f0733fbe1` selon manifeste. 
```sh
node research/historical-physiology/tfcl21HeartRateDetRestorationAudit.mjs /chemin/aux/deux/arbres stable
node research/historical-physiology/tfcl21HeartRateDetRestorationAudit.mjs /chemin/aux/deux/arbres branch
# restitution seule :
node research/historical-physiology/tfcl21HeartRateDetRestorationAudit.mjs /chemin/aux/deux/arbres stable --render-only
```
Deux exécutions intégrales séries primaires (stable+brouillon, 24 appels worker), fichiers primaires égaux SHA256 `ce084f9075238928d435f49932a968996026b5ff3c017cb0d359ab8d2fc51226`. Après extension H2 et revue isolée, `--render-only` sorties sur deux versions et répétition stable égales SHA256 `7151fe648b357ce8af7b6cc370f810f258aeedf51dc8071e01364913f34ac173`; 40/40 non-mutation; le runner final sort les deux séries regroupées. Altération d'un blob rendu refusée exit 1 / stdout vide. Pas UI DOM, DB, prévisualisation livraison ou endpoint, aucune IA externe, aucune écriture Nolio/Garmin, ni plan réel, activation, merge ou déploiement. Critères scientifiques antérieurs maintenus; avis coach et validation physiologique/efficacité distincts.

## Suite utile
Clore le sous-crible FC ciblé R34/R37/R43, préserver le comportement mécanique positif du DET. Consolider le point de revue coach existant en matrice de qualité des références et risques prioritaires (R01–R43), distinguer les défauts de calcul, de provenance, de transmission et de restitution, les contrôles réellement acquis et les trous encore à tester; sélectionner ensuite **une** dépendance critique non couverte. Ne pas refaire les grilles FC/TTE ni déplacer l'effort vers le Brief.
