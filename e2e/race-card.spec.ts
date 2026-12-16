import { expect, test } from '@playwright/test';

/** Carte de course (Simulation) : lisible sur téléphone et ordinateur, mêmes chiffres partout, prévu / réel. */
test('Ironman : cibles par segment, curseur et règles', async ({ page }, info) => {
  await page.goto('/__e2e/race-card?race=IM');
  await expect(page.getByTestId('race-total')).toBeVisible();
  await expect(page.getByText('Natation 3,8 km')).toBeVisible();
  await expect(page.getByText('Et si… ?')).toBeVisible();
  await expect(page.getByText('Les règles du jour')).toBeVisible();
  // Récapitulatif unique : une ligne par discipline (sans transitions), quatre colonnes côte à côte.
  const recap = page.getByTestId('intensity-carbs');
  // La cible vélo apparaît aussi dans le détail vélo : on la vérifie dans le récapitulatif.
  await expect(recap.getByText('130–135 W', { exact: true })).toBeVisible();
  await expect(recap.getByRole('columnheader')).toHaveCount(4);
  await expect(recap.getByRole('row')).toHaveCount(4);
  await expect(recap.getByText('Non prévu pendant la nage')).toBeVisible();
  // Glucides individualisés : apport conseillé et raison (dépense + marge) sur le vélo et la course.
  await expect(page.getByText('Glucides à prendre')).toHaveCount(2);
  await expect(page.getByText(/dépense ≈ \d+ g\/h/).first()).toBeVisible();
  // Détail vélo : terrain, NP, plan de ravitaillement ; liste à préparer.
  await page.getByRole('button', { name: /Détail vélo/ }).click();
  await expect(page.getByText('Puissance selon le terrain')).toBeVisible();
  await expect(page.getByText('Côte longue (plus de 5 min)')).toBeVisible();
  await expect(page.getByText(/barre \(20 g\)/).first()).toBeVisible();
  await page.getByRole('button', { name: /Détail course/ }).click();
  await expect(page.getByText('Allure par portion')).toBeVisible();
  await expect(page.getByText('Ravitaillement à préparer')).toBeVisible();
  // Rien ne déborde horizontalement sur téléphone.
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  // Capture gardée dans l'artefact CI (playwright-report/) pour relecture visuelle.
  await page.screenshot({ path: `playwright-report/race-card-ironman-${info.project.name.replace(/\s+/g, '-')}.png`, fullPage: true });
});

test('Marathon : chrono de la fiche prérempli puis comparaison prévu / réel', async ({ page }, info) => {
  await page.goto('/__e2e/race-card?race=Marathon');
  await expect(page.getByText('Course 42,2 km')).toBeVisible();
  await expect(page.getByTestId('intensity-carbs').getByRole('row')).toHaveCount(2);
  await expect(page.getByPlaceholder('3:58:12')).toHaveValue('3:58:12');
  await page.getByRole('button', { name: 'Enregistrer le résultat' }).click();
  await expect(page.getByRole('cell', { name: 'Total' })).toBeVisible();
  await page.screenshot({ path: `playwright-report/race-card-marathon-${info.project.name.replace(/\s+/g, '-')}.png`, fullPage: true });
});

test('Objectif du coach : deux scénarios distincts par discipline, sans débordement', async ({ page }) => {
  await page.goto('/__e2e/race-card?race=IM&coach=1');
  const recap = page.getByTestId('intensity-carbs');
  await expect(recap.getByTestId('intensity-carbs-discipline')).toHaveCount(3);
  await expect(recap.getByTestId('scenario-forecast')).toHaveCount(3);
  await expect(recap.getByTestId('scenario-coach')).toHaveCount(3);
  // La prévision garde ses chiffres ; l'objectif a les siens et la puissance vélo n'est pas une consigne.
  await expect(recap.getByTestId('scenario-forecast').nth(1).getByText('130–135 W', { exact: true })).toBeVisible();
  const coachBike = recap.getByTestId('scenario-coach').nth(1);
  await expect(coachBike.getByText('150 W', { exact: true })).toBeVisible();
  await expect(coachBike.getByText(/Objectif vélo à valider en sortie longue/)).toBeVisible();
  await expect(recap.getByTestId('scenario-coach').nth(2).getByText('5:41 min/km', { exact: true })).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('Long Course Weekend : trois jours', async ({ page }) => {
  await page.goto('/__e2e/race-card?race=IM&lcw=1');
  await expect(page.getByText('Jour 1 · Natation 3,8 km')).toBeVisible();
  await expect(page.getByText('Jour 3 · Course 42,2 km')).toBeVisible();
});
