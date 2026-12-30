# Étape 55 — Véritable Brief IA : frontière de transport vérifiée
19/12/2026. **NO-GO scientifique et aucune intégration.** [Protocole](historical-physiology-brief-real-contract-protocol.md) gelé avant exécution `b5daf7241932760a8cb52c9f97f10f57369716e4` ; complément non-vide après constat du classement vide, avant second essai `65c04e6007b23fc2865b5b2f6014416296b7c162`, restitution avant modification de vue `5e79eb9803e263dd072d2fa5b52736c8bf6311d1`.

## Le point de consommation est identifié

Lecture du clone Git local `7db4b744894e496478b6775f63d0f2e33fc69c9f`, comparaison GitHub : six commits devant la base du brouillon `6921987fd14c43aa63943d45745623b30e43af8e`, changements fonctionnels FMS principalement. Les **7 blobs ci-dessous sont identiques** entre ce clone, la base main de #595 et sa branche de recherche au départ. L'environnement n'est pas une reproduction de l'intégralité de main ; l'audit n'exécute pas la UI et n'affirme pas que la version est celle effectivement déployée. Une extraction des fichiers Git suivis (src, supabase/functions/_shared, package.json) dans /tmp, sans reprendre les modifications locales ni .env, a servi à la simulation.

| Chemin | Blob Git commun |
|---|---|
| src/lib/aiBrief/aiBrief.ts | a44f9fc00819df368aad59a651d47c2daf033f95 |
| src/lib/aiBrief/briefLimiters.ts | a4e150d7290a82ef61e12917bec98a58561c6ec2 |
| src/lib/aiBrief/planBrief.ts | 8f1a0a9e01fb9aa0ebfce8aa41ea4b3863f85b1a |
| src/pages/AiBriefPage.tsx | 1ddfe9ab9b2fde501817e535e102376015958784 |
| src/pages/AITrainingPlanPage.tsx | c00bc5da6d99aaec2aa47bccf885a36d739e3290 |
| src/pages/NolioPlanPage.tsx | 33fadbf25f59898b14f5acaec75aa989c0840054 |
| src/lib/plan/prepareGenerationContracts.ts | 8fb5a60c93fa2e04902948548d1cd0937cde4cb4 |

- `briefLimiters` appelle le diagnostic partagé, filtre les gaps prescriptifs et applique l'ordre/exclusions du coach. Il est lu par AiBriefPage et NolioPlanPage. La recherche ne doit pas écrire dans cet ordre.
- AiBriefPage assemble `buildAiBrief` depuis refs, bilan, grille, classement, carte course et overrides, puis `renderAiBriefMarkdown`. Copier/télécharger utilise directement ce Markdown. La sauvegarde des champs libres est `withAiBriefOverrides` puis updateAthlete (non appelée ici).
- AITrainingPlanPage lit `readPlanBrief` seulement en mode IA, hors multi, et exige un opt-in pour le **même athlète, objectif et aperçu exact**. `withPlanBrief` reçoit le choix ; `planBriefPrompt` sérialise les entrées, notamment dans prepareGenerationContracts. Ce garde existant est important, mais ne transforme pas un texte expérimental en preuve. Le canal externe et le canal interne IA sont distincts. Aucune conclusion sur DET en exécution (non lancé).

## Résultat négatif utile : un texte de recherche ne doit entrer dans aucun override stable

Marqueur artificiel court, accompagné d'une mention explicite « hypothèse expérimentale non validée ; ne pas utiliser ». Aucune donnée d'athlète. Test via véritables sérialiseurs sur objets en mémoire.

| Entrée de texte | Marqueur dans Markdown | Marqueur dans sélection plan | Marqueur dans prompt si sélection appliquée |
|---|---|---|---|
| texts.limiters | oui | oui | oui |
| texts.situation | oui | oui | oui |
| texts.rules | oui | oui | oui |
| notes | oui | oui | oui |
| fields.constraints | oui | oui | oui |
| Total | **5/5** | **5/5** | **5/5** |

Le maintien littéral est normal pour les textes saisis par le coach : ce n'est pas une faille d'autorisation démontrée ni une attaque effectuée. Mais le résultat invalide le design consistant à ajouter les hypothèses du moteur de recherche, même libellées « non validées », dans ces champs. Aucun texte n'est envoyé à une IA ; aucun test de comportement d'IA ni prescription générée. Le prompt interne est construit comme si la sélection était passée à withPlanBrief ; l'opt-in UI n'est pas testé par ces fonctions.

## Séparation vérifiée hors production

| Vérification | Résultat et limite |
|---|---|
| 50 cas projetés × 2 revues ; appel isolé recherche puis vrais sérialiseurs | 100/100, mêmes Markdown, sélection, prompt, état des refs et ordre, export recherche null ; **ordre automatique vide** sur les deux inputs |
| Diagnostic pur sur les deux fixtures | 7 gaps par discipline, 0 prescriptif par fixture ; pas d'exception pour le diagnostic direct |
| Complément : mêmes 100 cas, ordre explicitement fourni de 2 axes fictifs | 100/100, ordre préservé dans Markdown et prompt, mêmes inputs et sortie ; pas une preuve d'ordre réel non-vide |
| Propriétés inconnues researchBrief racine / dans aiBrief | 2/2 exclues des deux sorties sur fixtures |
| Service Supabase (double interdit) et fetch (double interdit) | 0 accès tenté selon compteurs des doubles |
| Suites Vitest | 5/5 tests, dont boucles ci-dessus |

Premier essai : échec à l'import car le client Supabase exige son URL. Ne pas fournir une URL réelle. Le correctif du banc uniquement neutralise le module service avec un proxy qui échoue si accédé, et remplace fetch par un compteur/échec. Les fonctions physiologiques, classement, stockage en mémoire et sérialisation ne sont pas mockées. Pas de service initialisé. Les tests ne couvrent pas les autres services en conditions réelles.

## Démo coach, reproduction

[Brief interactif hors ligne](../research/historical-physiology/brief_review_demo.html) : carte de preuve ajoutée, sans modifier la projection ni le texte de quarantaine. Audit Chromium rejoué **200/200** états, 390/1280 px, 0 erreur JS, 0 HTTP(S), 0 débordement ; critères de texte, provenance, ordre et invariant des verrous conservés. SHA256 du HTML testé `1c9a4484843d872c1625b6ce347545a634665b2588bf5528d1b4e732852339a3`. La démo n'appelle pas le vrai Brief.

Dans une copie locale du dépôt avec dépendances Node/Vitest 4.1.9, sans .env/identifiants, depuis la racine :
```sh
npx --no-install vitest run --config research/historical-physiology/brief_real_contract.config.mts
cd research/historical-physiology
node build_brief_review_demo.mjs
CHROMIUM_PATH=/chemin/chromium node brief_review_demo.browser.mjs
```
Tests ajoutés uniquement sous research/historical-physiology. Comparer les hashes avant de transférer l’interprétation à une autre version.

## Décision de recherche et blocages

Séparer le canal **revue locale non exportable** du canal actuel de prescription. Ne jamais injecter de texte ou mesures expérimentales dans les cinq champs connus (ni dans des champs stables indirects). Ni simple mention « non validé », ni coach opt-in ne remplacent une validation scientifique ; ne pas modifier la UI de production. Il reste à démontrer parité en environnement isolé sur une révision complète, revue indépendante du diagnostic (dont rang non-vide réel), pertinence des décisions et droits serveur. L'appariement individuel historique sprint/lactate et la validation TTE/durabilité restent ouverts ; ce travail transport ne les résout pas. Aucune fusion, modification de plan/séance, contact, transfert, déploiement, publication Nolio ou intégration IA/DET.
