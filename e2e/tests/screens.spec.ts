import { AxeBuilder } from '@axe-core/playwright';
import { expect, Page, test } from '@playwright/test';
import { ADMIN_URL, PUBLIC_URL, SESSION } from '../playwright.config';

const SIZES = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'tablet', width: 820, height: 1180 },
  { name: 'desktop', width: 1440, height: 900 },
];
const WCAG = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

async function check(page: Page, label: string) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect.soft(overflow, `${label}: horizontal overflow`).toBeLessThanOrEqual(0);
  const { violations } = await new AxeBuilder({ page }).withTags(WCAG).analyze();
  expect.soft(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`), `${label}: accessibility`).toEqual([]);
}

for (const size of SIZES) {
  test.describe(size.name, () => {
    test.use({ viewport: { width: size.width, height: size.height }, reducedMotion: 'reduce' } as object);

    test('public site', async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
      page.on('pageerror', (e) => errors.push(e.message));
      for (const path of ['/', '/activites', '/abonnements', '/contact', '/confidentialite', '/mentions-legales']) {
        await page.goto(PUBLIC_URL + path);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        // The WhatsApp shortcut must not sit on the hero's own buttons.
        if (path === '/') await expect(page.locator('[data-quick]')).toBeHidden();
        await check(page, path);
      }
      await page.goto(PUBLIC_URL);
      if (size.width < 1000) {
        await page.getByRole('button', { name: /menu/i }).click();
        await expect(page.getByRole('dialog').getByRole('link', { name: 'Abonnements' })).toBeVisible();
        await check(page, 'menu');
        await page.keyboard.press('Escape');
      }
      await page.locator('.hero [data-open-lead]').click();
      await expect(page.getByRole('dialog').getByLabel('Nom complet')).toBeVisible();
      await check(page, 'form');
      expect(errors).toEqual([]);
    });

    test.describe('dashboard', () => {
      test.use({ storageState: SESSION });
      test('screens', async ({ page }) => {
        const errors: string[] = [];
        page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
        page.on('pageerror', (e) => errors.push(e.message));
        for (const path of ['/', '/prospects', '/relances', '/campagnes', '/contenu/activites', '/contenu/abonnements', '/reglages', '/equipe', '/journal']) {
          await page.goto(ADMIN_URL + path);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expect(page.locator('.skeleton')).toHaveCount(0);
          expect(new URL(page.url()).pathname, 'signed in').toBe(path);
          await check(page, path);
        }
        await page.goto(`${ADMIN_URL}/prospects`);
        await page.locator('tbody a.name').first().click();
        await expect(page.getByRole('heading', { name: 'Suivi' })).toBeVisible();
        await check(page, 'lead');
        await page.getByRole('button', { name: 'Programmer une relance' }).click();
        await check(page, 'follow-up dialog');
        expect(errors).toEqual([]);
      });
    });
  });
}
