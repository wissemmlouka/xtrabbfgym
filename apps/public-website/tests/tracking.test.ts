import { beforeEach, describe, expect, it, vi } from 'vitest';

const banner = `<div data-cookies hidden><button data-consent="denied"></button><button data-consent="granted"></button></div>`;
const load = async () => {
  vi.resetModules();
  return import('../src/scripts/tracking');
};

describe('analytics consent', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.head.innerHTML = '';
    document.body.innerHTML = banner;
    document.body.dataset.ga4 = 'G-TEST';
    delete document.body.dataset.pixel;
    delete window.gtag;
  });

  it('loads nothing before the visitor accepts', async () => {
    const t = await load();
    t.initTracking();
    t.track('lead_form_start');
    expect(document.querySelector('[data-cookies]')).toHaveProperty('hidden', false);
    expect(document.head.querySelector('script')).toBeNull();
    expect(window.gtag).toBeUndefined();
  });

  it('starts after consent', async () => {
    const t = await load();
    t.initTracking();
    document.querySelector<HTMLButtonElement>('[data-consent=granted]')!.click();
    expect(document.head.querySelector('script')?.src).toContain('id=G-TEST');
    t.track('whatsapp_click');
    expect(Array.from(window.dataLayer!.at(-1) as IArguments)).toEqual(['event', 'whatsapp_click', {}]);
  });

  it('never asks when no analytics identifier is configured', async () => {
    delete document.body.dataset.ga4;
    (await load()).initTracking();
    expect(document.querySelector('[data-cookies]')).toHaveProperty('hidden', true);
  });
});

describe('campaign attribution', () => {
  beforeEach(() => sessionStorage.clear());

  it('keeps the first campaign through the visit until a new one arrives', async () => {
    const { rememberOrigin } = await load();
    rememberOrigin(new URL('https://club.test/?utm_source=instagram&utm_campaign=ouverture'), 'https://l.instagram.com/');
    expect(rememberOrigin(new URL('https://club.test/abonnements'), 'https://club.test/')).toMatchObject({ utmSource: 'instagram', landingPage: '/' });
    expect(rememberOrigin(new URL('https://club.test/?utm_source=google'), '')).toMatchObject({ utmSource: 'google' });
  });
});
