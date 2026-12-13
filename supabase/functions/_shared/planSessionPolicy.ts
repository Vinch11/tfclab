/** Shared by the JSON and Markdown generators, including partial regenerations. */
const SESSION_DESIGN = `Construis chaque séance à partir du Brief TFCL. Détermine d'abord son objectif dans la semaine, le limiteur à travailler, la phase, la charge déjà tolérée et la récupération disponible. Fais progresser la dose utile d'un bloc au suivant, en respectant les décharges et l'affûtage.
Choisis ensuite librement entre fiche et séance sur mesure, sans quota d'origine. Réutilise une fiche adaptée, notamment en endurance facile, récupération ou technique. Pour une séance clé, préfère une prescription sur mesure quand elle sert mieux l'athlète, même si une fiche voisine existe (VMA, vitesse critique, seuil, sortie longue, travail spécifique ou enchaînement).
Respecte dans les deux cas les sports, jours, terrains, plafonds, prérequis, exclusions et protections de course. Aucune séance sur mesure ne peut contourner un protocole interdit. Renforcement uniquement avec les exercices validés de la bibliothèque. Pour les tests, suis le protocole TFCL validé sans l'inventer ni le modifier.
Donne une consigne exécutable avec une durée totale cohérente, chaque étape chiffrée, les intensités relatives du sport et les récupérations entre répétitions et séries. Détaille chaque discipline d'un enchaînement. Utilise uniquement les repères disponibles du profil. Ne déduis pas une vitesse critique manquante d'un pourcentage fixe de VMA.
Si tu reprends une fiche, utilise uniquement un ID autorisé pour le sport et la semaine. Conserve son intention et la zone du bloc principal. Respecte les bornes et les variantes autorisées.`;

export const JSON_SESSION_POLICY = `${SESSION_DESIGN}
Pour une fiche, custom=false et catalogId renseigné. Inclus la zone cible dans zones. Pour une séance sur mesure, custom=true, catalogId=null, sans variantKey ni ID dans le texte. Renseigne les zones de travail et isKeySession selon le contenu dans les deux cas.`;

export const MARKDOWN_SESSION_POLICY = `${SESSION_DESIGN}
Pour une fiche, indique [ID: <CATALOG_ID>] à la fin des détails. Pour une séance sur mesure, inscris [Custom] dans le titre sans ID. Une compétition déclarée reste un événement à sa date réelle, sans fiche ni simulation.`;
