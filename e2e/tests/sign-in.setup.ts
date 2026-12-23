import { expect, test } from '@playwright/test';
import { ADMIN_URL, SESSION } from '../playwright.config';

/** Signs in as the first administrator, replacing the temporary password the first time. */
test('sign in', async ({ page }) => {
  const email = process.env.ADMIN_EMAIL!;
  const first = process.env.ADMIN_PASSWORD!;
  expect(email && first, 'Set ADMIN_EMAIL and ADMIN_PASSWORD').toBeTruthy();
  const own = `${first}-e2e`;

  await page.goto(`${ADMIN_URL}/prospects`);
  await expect(page).toHaveURL(/\/connexion\?retour=/);
  for (const password of [own, first]) {
    await page.getByLabel('E-mail').fill(email);
    await page.getByLabel('Mot de passe').fill(password);
    const answer = page.waitForResponse((r) => r.url().endsWith('/auth/login'));
    await page.getByRole('button', { name: 'Se connecter' }).click();
    if ((await answer).ok()) break;
  }
  await expect(page.getByRole('heading', { name: /Prospects|Changer le mot de passe/ })).toBeVisible();
  if (page.url().endsWith('/mot-de-passe')) {
    await page.getByLabel('Mot de passe actuel').fill(first);
    await page.getByLabel('Nouveau mot de passe', { exact: true }).fill(own);
    await page.getByLabel('Nouveau mot de passe, encore une fois').fill(own);
    await page.getByRole('button', { name: 'Changer le mot de passe' }).click();
    await expect(page.getByRole('heading', { name: 'Vue d’ensemble' })).toBeVisible();
  }
  await page.context().storageState({ path: SESSION });
});
