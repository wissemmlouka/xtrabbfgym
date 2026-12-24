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

test('the club’s films are fetched near the screen, and stay stopped once stopped', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => r.url().endsWith('.mp4') && requested.push(r.url()));
  await page.waitForLoadState('networkidle');
  expect(requested).toEqual([]);

  const films = page.locator('#communaute ul');
  await films.scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Mettre la vidéo en pause : L’ambiance' }).click();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : L’ambiance' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : Le cardio' })).toBeVisible();

  await page.locator('#accueil').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : Le cardio' })).toHaveCount(1);
  await films.scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : Le cardio' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : L’ambiance' })).toBeVisible();
});

test('with reduced motion, the club’s films wait for a press', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.locator('#communaute ul').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(page.locator('#communaute video')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lire la vidéo : L’ambiance' }).click();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : L’ambiance' })).toBeVisible();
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
