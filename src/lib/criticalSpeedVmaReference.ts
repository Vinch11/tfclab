/**
 * TFCL CS/VMA, v1 (2026-12-18).
 * Operational adult distance-running / fresh triathlon-run comparison, NOT normative percentiles.
 * Keep the existing plan threshold: 86.1 - 0.75, rounded to 85.4. The engine's existing
 * acceptable band ends at low * 0.95 (81.13), i.e. 81.2 on the one-decimal stored ratio.
 * Upper reading bound 91 is a rounded contextual anchor from Foster 2022 (group means),
 * not a physiological maximum. The lower-quality cross-protocol studies motivate caution.
 */
export const CS_VMA_COHORT = { mean: 86.1, sd: 1.5 } as const;
export const CS_VMA_ZONE = { low: 85.4, high: 91, point: 86.1 } as const;
export const CS_VMA_PLAUSIBLE = { low: 70, high: 98 } as const;
export const CS_VMA_ATTENTION = Math.ceil(CS_VMA_ZONE.low * 0.95 * 10) / 10;
const fmt = (n: number) => n.toLocaleString('fr-BE', { maximumFractionDigits: 1 });
export const CS_VMA_REFERENCE_BANDS = [
  { id: 'check-low', range: '< 70 %', label: 'À vérifier', meaning: 'Hors garde-fou TFCL ; contrôler les deux tests avant toute interprétation.' },
  { id: 'low', range: '70 à < ' + fmt(CS_VMA_ATTENTION) + ' %', label: 'Retrait marqué', meaning: 'Faible fraction de VMA ; potentiel limiteur si confirmé par les tests et la performance.' },
  { id: 'attention', range: fmt(CS_VMA_ATTENTION) + ' à < ' + fmt(CS_VMA_ZONE.low) + ' %', label: 'À surveiller / développer', meaning: 'Marge de progression possible de la VC par rapport à la VMA ; priorité selon le profil.' },
  { id: 'reference', range: fmt(CS_VMA_ZONE.low) + '–' + fmt(CS_VMA_ZONE.high) + ' %', label: 'Dans le repère TFCL', meaning: 'Fraction cohérente avec les études ; vérifier aussi les vitesses absolues et la durabilité.' },
  { id: 'high', range: '> ' + fmt(CS_VMA_ZONE.high) + ' à 98 %', label: 'Fraction élevée', meaning: 'Pas de déficit de fraction ; vérifier la VMA et la VC si inattendu, surtout si la VMA est basse.' },
  { id: 'check-high', range: '> 98 %', label: 'À vérifier', meaning: 'Hors garde-fou TFCL ; contrôler estimation, protocole, efforts et dates.' },
] as const;
export function csVmaReferenceBand(value: number) {
  const index = value < CS_VMA_PLAUSIBLE.low ? 0 : value < CS_VMA_ATTENTION ? 1 :
    value < CS_VMA_ZONE.low ? 2 : value <= CS_VMA_ZONE.high ? 3 :
    value <= CS_VMA_PLAUSIBLE.high ? 4 : 5;
  return CS_VMA_REFERENCE_BANDS[index];
}
export const CS_VMA_REFERENCE_NOTE = 'Repères de coaching TFCL v1, adultes en course de fond (triathlon : course à frais). Billat 1998 : 86,1 ± 1,5 % (n = 14) ; Foster 2022 : ≈ 90,7 % (rapport des moyennes, n = 22). Seuils opérationnels, non percentiles ni normes validées par sexe, âge, distance ou ambition. La borne basse de classement du moteur reste inchangée.';
export const CS_VMA_REFERENCE_SOURCES = [
  { name: 'Billat et al. (1995)', url: 'https://doi.org/10.3109/13813459508996126', result: '14 hommes élites ; 86,2 ± 1,5 % VMA sur tapis.' },
  { name: 'Billat et al. (1998)', url: 'https://doi.org/10.1076/apab.106.1.38.4396', result: '14 coureurs entraînés ; 86,1 ± 1,5 % vVO₂max. Cohorte probablement chevauchante avec 1995.' },
  { name: 'Foster et al. (2022)', url: 'https://doi.org/10.1123/ijspp.2022-0018', result: '22 coureurs ; CS 4,37 / vVO₂max 4,82 m/s ≈ 90,7 % (rapport des moyennes ; deux efforts).' },
  { name: 'Follador et al. (2022)', url: 'https://doi.org/10.1139/apnm-2021-0374', result: '36 coureurs récréatifs ; 3,90 / 4,78 m/s ≈ 81,6 % (rapport des moyennes ; CS estimée par test perceptif).' },
  { name: 'Figueiredo et al. (2021)', url: 'https://doi.org/10.3389/fphys.2021.680790', result: '25 hommes récréatifs ; CS 12,1 / vitesse de pointe du test 13,7 km/h ≈ 88,3 %. Dénominateur indirect.' },
  { name: 'Nixon et al. (2021)', url: 'https://doi.org/10.1007/s00421-021-04780-8', result: '10 coureurs entraînés ; CS 16,4 / vitesse de pointe 19,6 km/h ≈ 83,7 %. Dénominateur indirect ; CS distincte du MLSS.' },
  { name: 'Anderson et al. (2026)', url: 'https://doi.org/10.1007/s40279-026-02410-x', result: 'Revue de portée : validité physiologique de la CS, hétérogénéité des protocoles et des modèles ; pas de normes universelles CS/VMA.' },
] as const;
