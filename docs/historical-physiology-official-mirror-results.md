# GoldenCheetah — acquisition vérifiée et test temporel sur les dix archives gelées
18 décembre 2026. **Acquisition 10/10. Faisabilité temporelle 1/10 pour un minimum fixé à 5. Zéro séance admise pour le découplage strict.** Le blocage d'accès documenté à l'étape 6 est levé. Le blocage scientifique persiste.

## Provenance et reproduction
Source : GoldenCheetah OpenData (CC0), [OSF](https://doi.org/10.17605/OSF.IO/6HFPZ) et [miroir officiel](https://huggingface.co/datasets/GoldenCheetah/opendata-test/tree/351f8bcbc501db27c3b9b81a91752d6da4d4a3fc). Protocole scientifique gelé à 8be3432e15c1bf9c0c87169c3ab4b8792afd816f ; contrôle de provenance gelé à 1870524fbf56f31e7181da7b4e065ccc144a8025. Chargeur et analyse de la révision 0bbc2788ad4c29a695653e53f5360b620ba613bd exécutés sans modification des critères.

1. Lire la première page de `https://api.osf.io/v2/nodes/6hfpz/files/osfstorage/?sort=name&page%5Bsize%5D=10` ; conserver son JSON localement. Les dix noms ZIP sont uniques et ordonnés. Télécharger les dix liens officiels `links.download` dans cet ordre sous `archive0.zip` à `archive9.zip`.
2. Charger `data/athletes/athletes.parquet` du miroir à la révision ci-dessus (SHA256 du Parquet 18a420675a3f692068d41d6ed25ce5334f9742758f2be6f8a14da61d0b6cd53f). Correspondances uniques 10/10 parmi 6613 lignes. Pour 10/10, nom, identifiant de fichier OSF, taille et empreinte source concordent. Les dix empreintes SHA256 recalculées sur les ZIP correspondent. Le miroir sert à contrôler la provenance ; les séries analysées proviennent des originaux OSF. Aucune partition de signal convertie nécessaire.
3. Depuis `research/historical-physiology`, Python 3.11+ avec NumPy et PyArrow : `python goldencheetah_mirror_audit.py osf.json athletes.parquet /chemin/archives`, puis `python goldencheetah_zip_loader.py /chemin/archives/archive{0..9}.zip` (Bash). Aucun fichier individuel dans Git.

## Résultats agrégés
3 222 CSV, 1 980 appariés par décalage temporel constant dans huit archives. Une archive présente une ambiguïté et une autre un support insuffisant. Sur les appariements, 1 894 séances portent une étiquette cyclisme admise ; 977 sans canal puissance déclaré. Restent 917 séances pour le pilote.

| Issue du test des deux périodes de 90 jours | Archives |
|---|---:|
| Trois meilleurs efforts du passé insuffisamment distincts | 3 |
| Moins de cinq séances futures | 2 |
| Aucune fenêtre valide de 180 s | 2 |
| Moins de cinq séances passées | 2 |
| Paire exploitable pour la MMP future | 1 |

La seule paire ne permet pas de publier des erreurs individuelles, de départager le modèle de puissance et la persistance ou de calibrer un intervalle. Son bloc futur échoue au critère de séances distinctes pour le second ajustement. Les maxima observés sont sensibles aux occasions de produire un effort. Aucune comparaison à une CP de référence indépendante.

Découplage : sur 917 séances, 114 ont deux fenêtres exploitables dans la version relâchée ; **0/114** restent admissibles avec les deux contrôles de comparabilité (113 puissance variable, 1 moyennes de puissance inégales). Autres motifs de rejet : durée 294, temps ambigu 234, FC manquante 160, discontinuité de fenêtre 81, FC/puissance invalide 33, puissance basse 1. Les séances sont groupées par archive ; aucune distribution individuelle ni inférence de population rapportée. Une absence de séances strictes ne renseigne pas sur la durabilité des athlètes. Pas de valeur LT1/VT1 avant et après effort ni de prélèvement sprint/lactate comparable.

Les 15 tests du chargeur et du calcul, plus 3 tests du contrôle de provenance, ont réussi. Les données réelles établissent la faisabilité d'acquisition et les pertes d'admission. Ni la représentativité de ces dix archives ni la validité physiologique ou l'utilité d'un plan ne sont établies. Ne pas assouplir les critères après examen pour requalifier le test primaire. Prochaine priorité : paire sprint/lactate indépendante avec données antérieures datées ; rechercher disponibilité et licence d'une cohorte non réutilisée avant de fixer modèle, comparateur et tolérances justifiées.