# Étapes 44–45 — Trente minutes sous la puissance critique après deux heures de vélo

**Cinq hommes sur quatorze ont terminé les 30 minutes prévues à 15 W sous leur puissance critique estimée après fatigue. Les neuf autres ont atteint leur limite avant.** Les cinq réussites répondent à la question « cette personne a-t-elle tenu 30 minutes ce jour-là ? ». Leur durée maximale reste inconnue. Ce résultat exclut une garantie de 30 minutes pour chacun dans ce protocole. Il ne prescrit pas une durée à un cycliste frais. [Clark et al., manuscrit 2019, visite 8 et résultats](https://ore.exeter.ac.uk/repository/handle/10871/38954) · [Gel secondaire tenant compte des résultats déjà connus](historical-physiology-cycling-capped-hold-protocol.md)

## 44. Deux observations liées mais distinctes

La recherche préenregistrée a retenu Clark et al. (2018), qui ont mesuré une puissance de fin d’effort de trois minutes (EP) à frais et après deux heures à intensité élevée, puis des maintiens à puissance constante. L’étude de suivi de 2019 précise les dépendances entre les mesures et la censure. Les cohortes ne sont pas additionnées ; une indépendance de centres ou de personnes entre publications n’est pas présumée. L’étude de 2018 décrit des cyclistes ; le statut compétitif exact reste non vérifié. En 2019, il s’agissait de 14 hommes, VO₂peak moyen 54,7 ± 5,4 mL/kg/min. Aucune compétition ultérieure ni décision réelle de plan indépendamment évaluée n’est documentée ici. [Protocole avant recherche](historical-physiology-cycling-fatigued-cp-protocol.md) · [Clark 2018, PMID 29521722](https://pubmed.ncbi.nlm.nih.gov/29521722/)

| Source et mesure | Frais → après charge | Écart moyen compatible avec l’arrondi | RMSE compatible du report de la valeur à frais |
|---|---:|---:|---:|
| 2018, expérience 2, EP, 9 cyclistes | 306 ± 56 → 282 ± 52 W | 23 à 25 W | 23,17 à 105,76 W |
| Même groupe, travail au-dessus d’EP | 18,3 ± 4,1 → 14,7 ± 4,9 kJ | 3,50 à 3,70 kJ | 3,56 à 9,34 kJ |
| 2019, même 3 minutes à frais et après charge, 14 hommes | 287 ± 46 → 256 ± 52 W | 30 à 32 W | 30,38 à 100,62 W |

Les bornes décrivent les corrélations pré/post possibles avec les moments publiés ; elles ne sont pas des intervalles de prévision. L’expérience 1 de 2018 étudiait six cyclistes à deux reprises **après** fatigue : EP 273 ± 52 puis 276 ± 58 W. Elle étaye l’examen de la répétabilité de l’EP fatiguée. Deux moyennes proches ne valident pas la répétabilité individuelle d’une *différence* frais–fatigué. Les détails d’alimentation et la règle instrumentale d’arrêt de 2018 ne sont pas confirmés dans la notice primaire consultée.

En 2019, la charge de deux heures était réglée au seuil des échanges gazeux plus 25 % de la différence de puissance entre ce seuil et l’EP à frais. Eau à volonté et consigne de reproduire l’alimentation avant chaque visite. L’EP était la moyenne des 30 dernières secondes du test maximal de trois minutes. Après la charge, les trois essais sévères à puissance constante utilisaient des puissances choisies à partir du test de trois minutes fatigué ; leurs durées limites moyennes étaient 199, 362 et 668 s. Le critère décrit était l’incapacité de maintenir la cadence préférée pendant plus de 5 s. Ces durées ont **servi à ajuster** la CP et W′ après charge. Les réutiliser comme confirmation indépendante de la CP créerait un double comptage. Le protocole ne fournit pas de CP conventionnelle à frais issue des mêmes trois essais ; la perte pré/post de cette CP ne peut donc pas être calculée. Après charge, l’EP et la CP ajustée avaient la même moyenne arrondie (256 W), mais les auteurs rapportent une erreur standard d’estimation de 17 W entre méthodes. [Clark 2019, méthodes, limites et résultats](https://ore.exeter.ac.uk/repository/bitstream/handle/10871/38954/Clark%20et%20al.2019_AJP_submitted.pdf?isAllowed=y&sequence=1)

## 45. Ce qu’identifie l’essai séparé à puissance constante

La visite 8 utilisait une CP calculée lors de visites antérieures, puis un maintien à **CP fatiguée −15 W** après la même charge. La puissance moyenne appliquée était 241 ± 41 W. Le plafond de 30 minutes était administratif. Le maintien renseigne la tolérance **à cette intensité après charge**. Il ne renseigne ni le TTE à la CP exacte, ni le TTE à FTP ou MLSS, ni celui d’un athlète à frais.

| Résultat vérifiable | Estimation sur les 14 participants |
|---|---:|
| Tenue de 30 minutes | 5/14, soit 35,7 % (IC binomial exact à 95 % : 12,8–64,9 %) |
| Limite atteinte avant 30 minutes | 9/14 ; moyenne de ce sous-groupe 19 min 53 s |
| Durée moyenne observée, limitée à 30 min pour tous | 23 min 30 s, arrondie à la seconde |
| Durée maximale moyenne sans plafond | au moins la moyenne plafonnée ; borne supérieure non identifiable |

La moyenne plafonnée utilise (9 × 1193 + 5 × 1800)/14 = 1409,79 s ; l’arrondi de la moyenne des neuf donne 1409,46 à 1410,11 s. Il n’y a pas d’estimation de la survie au-delà de 30 minutes. Le taux de réalisation n’est pas une probabilité validée pour le prochain athlète.

**Pour Compass.** La durabilité d’un attribut du 3 minutes et la tenue à intensité documentée ont ici des références de laboratoire. L’intensité du maintien dépend toutefois de la CP fatiguée. Les modèles ancrages seuls, +TTE, +durabilité et +les deux n’ont aucun dossier complet publiquement vérifié avec un résultat de course ultérieur et une appréciation coach indépendante. Aucun ratio CP/PMA ou CP/P5, classement ou ajustement de plan n’est autorisé par cette analyse. Prochaine recherche : cohorte longitudinale avec une performance distincte et une décision datée, où la référence de tenue et la contribution de chaque effort peuvent être retracées.

**Reproduction.** Depuis `research/historical-physiology`, lancer `python -B cycling_capped_hold.py` (SciPy). Le script réutilise le calcul publié de bornes sur moments appariés. Il vérifie quatre cas de routage, dont une panne avant plafond qui reste indéterminée pour le succès à 30 minutes, et trois entrées incohérentes refusées. Ces contrôles logiciels et les agrégats des études sont consignés séparément. [Calcul et contrôles](../research/historical-physiology/cycling_capped_hold.py)
