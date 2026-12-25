import { expect, test } from '@playwright/test';
import { PUBLIC_URL } from '../playwright.config';

test.use({ viewport: { width: 1440, height: 900 } });
test.beforeEach(({ page }) => page.goto(PUBLIC_URL).then(() => undefined));

test('a goal and a duration are carried into the form', async ({ page }) => {
  const dialog = page.getByRole('dialog');
  await page.getByRole('button', { name: 'Gagner en endurance' }).click();
  await expect(page.locator('#objectifs [aria-expanded=true]')).toHaveText('Gagner en endurance');
  await page.getByRole('link', { name: 'C’est mon objectif : Gagner en endurance' }).click();
  await expect(dialog.getByLabel(/Objectif sportif/)).toHaveValue('ENDURANCE');
  await page.keyboard.press('Escape');
  await page.locator('#abonnements').getByRole('radio', { name: /6\s*mois/ }).check();
  await page.getByRole('link', { name: 'Être informé des tarifs' }).click();
  await expect(dialog.getByLabel(/Durée souhaitée/)).toHaveValue('SIX_MONTHS');
});

test('activities can be filtered by family, and by goal', async ({ page }) => {
  const filters = page.getByRole('group', { name: 'Filtrer les activités' });
  const shown = page.locator('[data-activity]:visible');
  for (const [name, count] of [['Force', 2], ['Cardio', 1], ['Cours collectifs', 2], ['Ciblé', 2], ['Mobilité', 1], ['Toutes', 8]] as const) {
    await filters.getByRole('button', { name }).click();
    await expect(shown, name).toHaveCount(count);
    await expect(page.locator('[data-filter-status]')).toHaveText(count > 1 ? `${count} activités affichées` : '1 activité affichée');
  }
  await page.getByRole('button', { name: 'Bouger mieux' }).click();
  await page.locator('#objectifs .open [data-show-goal]').click();
  await expect(shown).toHaveCount(1);
  await page.getByRole('button', { name: 'Tout afficher' }).click();
  await expect(shown).toHaveCount(8);
});

test('the club’s films are fetched near the screen, and stay stopped once stopped', async ({ page }) => {
  const requested: string[] = [];
  page.on('request', (r) => r.url().endsWith('.mp4') && requested.push(r.url()));
  await page.waitForLoadState('networkidle');
  expect(requested).toEqual([]);

  const films = page.locator('#communaute ul');
  await films.scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: 'Mettre la vidéo en pause : La force' }).click();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : La force' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : Le cardio' })).toBeVisible();

  await page.locator('#accueil').scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : Le cardio' })).toHaveCount(1);
  await films.scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : Le cardio' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Lire la vidéo : La force' })).toBeVisible();
});

test('the opening film moves from one photograph to the next, and stops on request', async ({ page }) => {
  const shown = () => page.locator('[data-reel] .shot').evaluateAll((shots) => shots.findIndex((s) => s.classList.contains('on')));
  const control = page.locator('[data-reel-control]');
  await expect(control).toHaveAccessibleName('Mettre le film d’ouverture en pause');
  await expect(page.locator('[data-reel] .shot')).toHaveCount(5);
  await expect.poll(shown, { timeout: 12_000 }).toBe(1);

  await control.click();
  await expect(control).toHaveAccessibleName('Lire le film d’ouverture');
  await page.waitForTimeout(6000);
  expect(await shown()).toBe(1);
});

test('with reduced motion, the opening film waits for a press', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await expect(page.getByRole('button', { name: 'Lire le film d’ouverture' })).toBeVisible();
  await expect(page.locator('[data-reel] .shot')).toHaveCount(1);
});

test('with reduced motion, the club’s films wait for a press', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  await page.locator('#communaute ul').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await expect(page.locator('#communaute video')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lire la vidéo : La force' }).click();
  await expect(page.getByRole('button', { name: 'Mettre la vidéo en pause : La force' })).toBeVisible();
});

test('the gallery opens, moves with the arrow keys and closes', async ({ page }) => {
  await page.getByRole('button', { name: /Agrandir : Le plateau/ }).click();
  const viewer = page.getByRole('dialog', { name: 'Galerie des espaces' });
  await expect(viewer.getByText('Le plateau', { exact: true })).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await expect(viewer.getByText('Les vestiaires', { exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(viewer).toBeHidden();
});
