# Aperçu coach TFCL 2.1 — vérification Chromium réelle et intégration React isolée
21/12/2026. PR brouillon #595, branche `codex/historical-physiology-shadow-v1`. Évaluation logicielle et ergonomique **sur données entièrement fictives** ; ni admission physiologique ni bêta coach authentifiée.

## Résultats
| Contrôle | Résultat |
|---|---:|
| HTML autonome existant, Chromium réel (6 scénarios × 4 vues × 2 largeurs) | 48/48 |
| React/Vite, même matrice en Chromium réel | 48/48 |
| Tests Node ciblés locaux | 496/496 |
| TypeScript de l'aperçu React/Vite isolé | Réussi |
| Compilation de l'aperçu React avec les composants réels | Réussie |
| Débordement horizontal de page / carte React | 0 détecté |
| Taille tactile onglets et sélecteur React (44 px minimum) | Réussie |
| Navigation clavier, ouverture observations, parité métrique/état/valeur/action/nombre d'observations/motifs G-Index | Réussie |
| Erreurs JavaScript, réseau imprévu | 0 détecté |
| WebKit / Safari iPhone réel | Non exécuté (binaire WebKit absent) |
| Route app authentifiée coach, RLS, isolation production | Non vérifié et non activé |

Chromium 143.0.7499.0, Playwright 1.61.1, Vite 5.4.19, React 18.3.1. Test local aux largeurs 390 et 1280 px ; ce n'est pas une simulation complète d'iPhone. Le binaire Chromium a été extrait d'un paquet Chromium déjà présent localement ; ne pas supposer que ce chemin existe en CI. Les dépendances installées provenaient d'une copie antérieure du même projet ; build isolé, pas l'intégralité du projet ni son lockfile sur ce commit. Les styles Bevel et Bevel sections, les images locales, les composants Card/Badge/Tabs et ThemeProvider sont ceux de TFCL. Deux requêtes Google Fonts ont été **bloquées** par l'audit React (polices de secours ; aucune autre requête externe). L'HTML autonome ne produit aucune requête réseau. Seules les préférences de thème existantes sont écrites dans localStorage React. Aucune donnée athlète, aucun appel Nolio/Supabase/plan/export, aucun formulaire de modification.

## Livrable technique
- [Projection partagée](../research/historical-physiology/signatureCoachPresentation.mjs) : extraite sans changement sémantique du générateur HTML existant, importable dans le navigateur, conserve tous les refus de scores/verrous et quatre vues communes. HTML **identique octet pour octet** (blob a28e809d99e055e10d3e884cf8f8bec667485d81, SHA256 863600d4ba3163679918ca1601ca885967eac7ebad8038ae1091b31920e6c837).
- [Composant React de QA](../src/pages/__e2e/SignatureCoachHarness.tsx) : vrai thème Daylight, cartes et onglets Radix/TFCL ; G-Index en premier pour les sports concernés, état et motifs visibles, sans chiffre ni classement. La barre de couverture représente exclusivement le nombre de métriques avec une observation, pas un score physiologique ou de fiabilité. Brief local montre les observations développées, autres vues utilisent le même état descriptif.
- [Entrée Vite isolée](../research/historical-physiology/react-preview/index.html) : ne passe pas par `App.tsx` ni par les fournisseurs d'athlètes ou les routes réelles. Deux captures inspectées en haut de page à 390 et 1280 px, correction du sélecteur tronqué sur ordinateur avant nouvel audit. Pas d'affirmation de contrôle visuel exhaustif des 48 états.
- [Script QA navigateur React](../research/historical-physiology/react-preview/browser.mjs) : test des 48 états, des motifs visibles, du débordement des cartes et du document, des cibles tactiles, des onglets clavier et de l'absence de réseau imprévu ; permet Chromium et WebKit lorsqu'installés.

## Reproduire depuis la racine du dépôt (dépendances installées)
```sh
node --test research/historical-physiology/*.test.mjs
CHROMIUM_PATH=/chemin/chromium node research/historical-physiology/signatureCoachPreview.browser.mjs
npx --no-install tsc -p research/historical-physiology/react-preview/tsconfig.json
npx --no-install vite build --config research/historical-physiology/react-preview/vite.config.mts
npx --no-install vite preview --config research/historical-physiology/react-preview/vite.config.mts --host 127.0.0.1 --port 4175 --strictPort
# Dans un second terminal :
CHROMIUM_PATH=/chemin/chromium node research/historical-physiology/react-preview/browser.mjs
# Lorsque le navigateur WebKit Playwright est installé :
PREVIEW_ENGINE=webkit node research/historical-physiology/react-preview/browser.mjs
```
Le build reste dans `.research-private/react-signature-dist`, à ne pas publier. Ne pas utiliser un navigateur ou une URL de production pour ce test.

## Décision de sortie
Franchissement du sous-jalon navigateur Chromium et composants React en environnement isolé. **Pas** de validation de l'application entière, de route bêta coach, de session/rôle, de séparation de données réelle, de WebKit/iPhone réel, de calibration G-Index/Goal Fit, d'utilité décisionnelle ou d'autorisation d'activer les nouveaux limiteurs. Aucun changement de `App.tsx`, de moteur, de plan, de Nolio ni de version stable. Étape suivante : vérifier la route coach réellement authentifiée et son isolation en environnement de test séparé, puis test mobile WebKit et revue humaine à l'aveugle. Le chantier scientifique G-Index continue séparément (référence indépendante et gain incrémental par rapport aux métriques standard).
