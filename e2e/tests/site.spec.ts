import { expect, test } from '@playwright/test';
import { PUBLIC_URL } from '../playwright.config';

test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(({ page }) => page.goto(PUBLIC_URL).then(() => undefined));

test('a goal and a duration are carried into the form', async ({ page }) => {
  const dialog = page.getByRole('dialog');
  await page.getByRole('heading', { name: 'Gagner en endurance' }).hover();
  await page.getByRole('link', { name: 'C’est mon objectif : Gagner en endurance' }).click();
  await expect(dialog.getByLabel(/objectif principal/)).toHaveValue('ENDURANCE');
  await page.keyboard.press('Escape');
  await page.locator('#abonnements a[data-duration=SIX_MONTHS]').click();
  await expect(dialog.getByLabel(/Durée souhaitée/)).toHaveValue('SIX_MONTHS');
});

test('activities can be filtered', async ({ page }) => {
  await page.getByRole('button', { name: 'Mobilité' }).click();
  await expect(page.locator('[data-activity]:visible')).toHaveCount(1);
  await expect(page.locator('[data-filter-status]')).toHaveText('1 activité affichée');
});

test('the club’s films load on request, one at a time', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => r.url().endsWith('.mp4') && requested.push(r.url()));
  await page.locator('#communaute').scrollIntoViewIfNeeded();
  expect(requested).toEqual([]);
  await page.getByRole('button', { name: 'Lire la vidéo : L’ambiance' }).click();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : L’ambiance' })).toBeVisible();
  await page.getByRole('button', { name: 'Lire la vidéo : Le cardio' }).click();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : L’ambiance' })).toBeVisible();
  await expect(page.locator('#communaute video')).toHaveCount(2);
});

test('the gallery opens, moves with the arrow keys and closes', async ({ page }) => {
  await page.getByRole('button', { name: /Agrandir : Espace poids libres/ }).click();
  const viewer = page.getByRole('dialog', { name: 'Galerie des espaces' });
  await expect(viewer.getByText('Haltères alignés')).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByText('Tapis de course')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
});
