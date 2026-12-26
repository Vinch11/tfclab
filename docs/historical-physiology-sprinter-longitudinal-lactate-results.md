# TFCL Signature — sprint long CAP, lactate échantillonné et chrono ultérieur (21/12/2026)

**Résultat de recherche interne, aucune admission ni recommandation.** [Gel](historical-physiology-sprinter-longitudinal-lactate-protocol.md) commit 0e4ff9e59698b4ced911fe3de81e434fcbf029de, runner `research/historical-physiology/sprinter_longitudinal_lactate.py` gel f4ff4bca7cdc47be269f430aa2f344315621ea78, reflété exactement après lecture Git. 
Source : Skalenius, Mattsson, Dahlberg, Bergfeldt, Ravn-Fischer (2019), PLOS ONE e0217856, doi:10.1371/journal.pone.0217856, [article](https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0217856), [S1 XLSX](https://doi.org/10.1371/journal.pone.0217856.s003), CC BY. SHA256 f83f5392e186de1442e6ebd2de93189bc75255c91ef3bf9442a44e61ef220849. Uniquement feuille «Sprint tests and lactate», n=23 codes, 17 paires complètes, 6 incomplètes/contexte non établi. Population hommes spécialistes 400 m niveau national suédois, âge individuel non disponible, baseline puis ~3 semaines de camp/entraînement (non randomisé). **Pas de pool** 9 indoor→indoor et 8 indoor→outdoor, groupe/piste/température/entraînement non isolés. Température incohérente entre annotations des colonnes brutes/corrigées; aucune correction empirique ni utilisation du facteur 1,020 proposé pour les chronos extérieurs.

## 1. Performance ultérieure réellement réservée par personne
Cible 300 m chrono manuel brut post entraînement; baseline observée pre, lactate capillaire échantillonné (1/8/15/22 min) max des 4 **pre** ajouté au modèle. Ni lactate post ni chiffre corrigé utilisés en prédicteurs. Affine LOAO (chaque individu exclu du fit, et jackknife+ imbriqué pour intervalle à 80 %; couverture interne non garantie). Indoor uniquement n=9, pas de fit extérieur:

| Comparateur | MAE s | RMSE s | Biais s | Max absolu s | ±1 s | Couverture / largeur moyenne s |
|---|---:|---:|---:|---:|---:|---|
| B0 report chrono pré | 0,739 | 0,865 | +0,670 | 1,330 | 5/9 | non estimée |
| M1 chrono affine | 0,614 | 0,671 | −0,014 | 1,121 | 8/9 | 8/9 / 2,262 |
| M2 chrono + pic lactate échantillonné pré | 0,484 | 0,562 | −0,026 | 0,943 | 9/9 | 8/9 / 2,281 |

Gain MAE M2 34,47 % vs B0 et 21,18 % vs M1. 8/8 critères exploratoires gelés atteints, mais effectif au minimum du gel; IC exact descriptif 9/9: 66,37–100 % ; couverture 8/9: 51,75–99,72 %. L'affine et le pic échantillonné ne constituent pas une estimation admise; une seule population, inconnue pour âge précis, comparaison LOAO interne, pas de centre réservé, pas de validation prospective indépendante, pas d'avis coach. Le signal additionnel est spécifique à ce 300 m répété, ne démontre ni gain dans une épreuve d'endurance ni utilité clinique ou coaching. Ne pas déclencher de nouveau test lactate en conséquence.

## 2. Contextes et non-équivalence
| Population | Report chrono MAE (s) / ±1 s | Report pic échantillonné MAE (mM) / ±2 mM | Change médian chrono / lactate | Direction |
|---|---|---|---|---|
| Indoor→indoor 9 | 0,739 / 5/9 | 1,733 / 5/9 | −0,55 s / +1,90 mM | 8 plus rapides/plus haut, 1 plus lent/plus bas |
| Indoor→outdoor 8 | 1,200 / 4/8 | 2,600 / 2/8 | −1,13 s / −1,80 mM | 6 plus rapides/plus bas, 2 plus rapides/plus haut |

Report pic indoor biais −1,622, RMSE 1,910, max 2,800 mM, IC 5/9 21,20–86,30 %; outdoor biais +0,975, RMSE 2,903, max 4,400, IC 2/8 3,19–65,09 %. Report chrono outdoor biais +1,200 s, RMSE 1,415, max 2,860, IC 4/8 15,70–84,30 %. Pas de relation causale, mesure de changement fiable ou comparaison de groupes; post-course et prélèvements espacés sans lactate repos: 0/23 VLamax compatible. Le test incrémental séparé est cycloergomètre (pas ancre aérobie CAP, pas gaz). Aucun G-Index/ASR, Goal Fit sur endurance, CP/CS/PMA/VMA, VO2peak, CSS, seuil, durabilité, TTE ou économie validé ici. 

## 3. Ce que le coach peut consulter maintenant
[Contrat de garde](historical-physiology-signature-track-context-guard.md) gel 3ce6f812 + complément 6b788287 (avant tests). Le prototype isolé v3 (9f4e1809 + b6dbdedd) conserve la valeur et la provenance indoor/outdoor déclarées, mais masque un repère non comparable au setting demandé; exactement le même objet dans Compass/Testing/Brief local/hiérarchie; action de revue de source, pas de test automatique, pas de conversion. ASR non sélectionnable si ancre inadmissible pour cette comparaison explicite. Le pont TTE/durabilité lié à une ancre (05b3a37e+23753118) ne récupère pas indirectement un repère de contexte différent/inconnu, CAP ou oxygène vélo; sans comparaison explicite, comportement précédent inchangé. Pas de nouveau scalaire lactate dans Signature. [Démo statique, fictive](../research/historical-physiology/signature_source_demo.html) commit 1fe959bf, non exécutée dans navigateur; CSP déjà présente, pas de requête ou bouton de production proposé. Les déclarations de contexte restent des attestations, pas des mesures vérifiées.

## 4. Reproduction et suite
```sh
python research/historical-physiology/sprinter_longitudinal_lactate.py /chemin/prive/source.xlsx
node --test research/historical-physiology/*.test.mjs
```
Python numpy 2.3.5, scipy 1.17.0, openpyxl 3.1.5. Deux exécutions identiques (SHA256 JSON d0e3e91c15a76db1666e50e126d14c217d40649e1f88eca7d40ee676c3ff1058), mauvais SHA rejeté. 266/266 tests Node ciblés après relecture de 16 modules au commit 2375311895e30849fde2186d56e81ae8cf33594a, dont 24 nouveaux contrôles (17 contexte track/ASR + 7 lien durée); ce sont des tests synthétiques de risques nouveaux, pas preuve physiologique ni d'utilité. Aucun chiffre brut individuel ni identifiant publié, aucun fichier source en Git.

Deux autres suppléments effectivement acquis : Brisola et al. 2016, doi:10.1371/journal.pone.0167968.s001 (CC BY, SHA256 5c4a36bd6b3b51e4474bc10c7dc5c683a2b78572d948e8fa035c50a3eceef9e2) : cohortes water-polo incluant mineurs, âge individuel absent, non admissible pour adultes natation; aucun score. Gui et al. 2017, doi:10.1371/journal.pone.0185982.s001 (CC BY, SHA256 45a46e2e04f2bfb173ec79b0ddfe86c1d43d8ac7521f1b62fa6142c1c5d07e26) : 11 lignes sur 3 conditions de 21 km, pas d'ancre individuelle VO2 ou vitesse préliminaire, ordre individuel non documenté; 0 comparaison temporelle admissible, aucun score. Pas de demande externe.

Prochaine action distincte : rechercher paire adulte **même sport** sprint bref avec lactate pré/post dense et historique strictement antérieur, et une vraie performance ultérieure avec ancre aérobie indépendante, puis validation sur centre/temps réservé; pour le signal 300m, réplication par centre indépendant avec contexte et âge documentés, pas de réentraînement du test. Préserver le dossier coach aveugle indépendant; aucune validation de décisions, aucune activation, fusion, modification du stable, plans, IA/DET, Brief externe ou Nolio.
