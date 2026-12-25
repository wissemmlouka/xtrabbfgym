import { expect, test } from '@playwright/test';
import { ADMIN_URL, PUBLIC_URL, SESSION } from '../playwright.config';

const id = Date.now().toString().slice(-7);
const visitor = { name: `Essai Bout-en-bout ${id}`, phone: `2${id}`, shown: `+216 2${id.slice(0, 1)} ${id.slice(1, 4)} ${id.slice(4)}` };

test.describe.configure({ mode: 'serial' });

test('a visitor becomes a lead that the team works on', async ({ page, browser }) => {
  const team = await (await browser.newContext({ storageState: SESSION, viewport: { width: 1440, height: 900 }, locale: 'fr-FR' })).newPage();
  const figure = async () => {
    await team.goto(ADMIN_URL);
    const strong = team.getByLabel('Chiffres de la période').locator('strong');
    await expect(strong).toHaveCount(5);
    return (await strong.allTextContents()).map((t) => Number.parseFloat(t.replace(',', '.')));
  };
  const [totalBefore, contactedBefore] = await figure();

  await test.step('1. the visitor opens a campaign link', async () => {
    await page.goto(`${PUBLIC_URL}/?utm_source=instagram&utm_medium=story&utm_campaign=essai-e2e`);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La performance a une nouvelle adresse.');
  });

  const dialog = page.getByRole('dialog');
  await test.step('2. an incomplete form is explained and not sent', async () => {
    await page.locator('.hero').getByRole('link', { name: 'Recevoir les informations d’ouverture' }).click();
    await dialog.getByRole('button', { name: 'Recevoir les informations d’ouverture' }).click();
    await expect(dialog.getByLabel('Nom complet')).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByLabel('Nom complet')).toBeFocused();
  });

  await test.step('3. the request is saved, then confirmed', async () => {
    await dialog.getByLabel('Nom complet').fill(visitor.name);
    await dialog.getByLabel('Téléphone').fill(visitor.phone);
    await dialog.getByLabel(/Objectif sportif/).selectOption('MUSCLE_GAIN');
    await dialog.getByLabel(/Durée souhaitée/).selectOption('SIX_MONTHS');
    await dialog.getByRole('checkbox').check();
    const saved = page.waitForResponse((r) => r.url().endsWith('/api/public/leads'));
    await dialog.getByRole('button', { name: 'Recevoir les informations d’ouverture' }).click();
    expect((await saved).status()).toBe(201);
    await expect(dialog.getByText(/Essai/)).toBeVisible();
  });

  await test.step('4. the team finds it, with its origin', async () => {
    await team.goto(`${ADMIN_URL}/prospects`);
    await team.getByRole('searchbox').fill(visitor.name);
    await expect(team.getByRole('row')).toHaveCount(2);
    await team.getByRole('link', { name: visitor.name }).click();
    await expect(team.getByRole('heading', { level: 1 })).toHaveText(visitor.name);
    await expect(team.getByRole('link', { name: `Appeler ${visitor.shown}` })).toBeVisible();
    await expect(team.getByText('Prise de muscle')).toBeVisible();
    await expect(team.getByText('Instagram (story)')).toBeVisible();
    await expect(team.getByText('essai-e2e')).toBeVisible();
  });

  await test.step('5. a call is noted and the status moves on', async () => {
    await team.getByRole('button', { name: 'Appel', exact: true }).click();
    await team.getByLabel('Texte à ajouter au suivi').fill('A répondu, passe samedi.');
    await team.getByRole('button', { name: 'Ajouter au suivi' }).click();
    await expect(team.getByText('A répondu, passe samedi.')).toBeVisible();
    await team.getByRole('button', { name: 'Contacté' }).click();
    await team.getByRole('dialog').getByRole('button', { name: 'Marquer comme contacté' }).click();
    await expect(team.getByRole('button', { name: 'Contacté' })).toHaveAttribute('aria-current', 'step');
  });

  await test.step('6. a follow-up is planned and closed', async () => {
    await team.getByRole('button', { name: 'Programmer une relance' }).click();
    await team.getByRole('button', { name: 'Demain, 10 h' }).click();
    await team.getByRole('button', { name: 'Programmer', exact: true }).click();
    await team.goto(`${ADMIN_URL}/relances?vue=UPCOMING`);
    const row = team.getByRole('row').filter({ hasText: visitor.name });
    await row.getByRole('button', { name: 'Effectuée' }).click();
    await expect(row).toHaveCount(0);
  });

  await test.step('7. the dashboard counts it', async () => {
    const [total, contacted] = await figure();
    expect(total).toBe(totalBefore + 1);
    expect(contacted).toBe(contactedBefore + 1);
  });

  await test.step('8. the status change is in the journal', async () => {
    await team.goto(`${ADMIN_URL}/journal?action=LEAD_STATUS_CHANGED`);
    await expect(team.getByRole('row').nth(1)).toContainText('Nouveau, puis Contacté');
  });

  await test.step('9. the lead can be erased', async () => {
    await team.goto(`${ADMIN_URL}/prospects?q=${encodeURIComponent(visitor.name)}`);
    await team.getByRole('link', { name: visitor.name }).click();
    await team.getByRole('button', { name: 'Supprimer' }).click();
    await team.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click();
    await expect(team).toHaveURL(`${ADMIN_URL}/prospects`);
  });
  await team.context().close();
});

test('lead data is out of reach without signing in', async ({ request }) => {
  expect((await request.get(`${ADMIN_URL}/api/admin/leads`)).status()).toBe(401);
  expect((await request.get(`${ADMIN_URL}/api/admin/leads/export`)).status()).toBe(401);
  expect((await request.get(`${PUBLIC_URL}/api/admin/leads`)).status()).toBe(404);
  expect((await request.get(`${PUBLIC_URL}/api/public/leads`)).status()).toBe(405);
  // A valid session is not enough to write: the CSRF token is required as well.
  expect((await request.post(`${ADMIN_URL}/api/admin/auth/login`, { data: { email: 'a@b.tn', password: 'x' } })).status()).toBe(403);
});

test('content appears on the site only while it is published', async ({ browser, page }) => {
  const team = await (await browser.newContext({ storageState: SESSION, viewport: { width: 1440, height: 900 } })).newPage();
  const question = `Question d’essai ${id} ?`;
  const onSite = async () => (await (await page.request.get(PUBLIC_URL)).text()).replaceAll('\u00a0', ' ').includes(question);

  await team.goto(`${ADMIN_URL}/contenu/abonnements`);
  const plan = team.getByRole('switch', { name: 'En ligne : Formule 1 mois' });
  await plan.click();
  await expect(team.getByRole('dialog', { name: 'Modifier' })).toBeVisible();
  await team.getByRole('dialog').getByRole('button', { name: 'Annuler', exact: true }).click();
  await expect(plan, 'a plan without a price stays a draft').toHaveAttribute('aria-checked', 'false');

  await team.goto(`${ADMIN_URL}/contenu/faq`);
  await team.getByRole('button', { name: 'Ajouter une question' }).click();
  await team.getByLabel('Question', { exact: true }).fill(question);
  await team.getByLabel(/Réponse/).fill('Réponse d’essai.');
  await team.getByRole('button', { name: 'Enregistrer' }).click();
  await expect(team.getByRole('dialog')).toHaveCount(0);
  expect(await onSite()).toBe(false);

  await team.getByRole('switch', { name: `En ligne : ${question}` }).click();
  await expect.poll(onSite, { timeout: 45_000, intervals: [3000] }).toBe(true);

  await team.getByRole('button', { name: `Supprimer : ${question}` }).click();
  await team.getByRole('alertdialog').getByRole('button', { name: 'Supprimer' }).click();
  await expect(team.getByText(question)).toHaveCount(0);
  await team.context().close();
});
