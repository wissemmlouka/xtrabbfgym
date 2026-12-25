// @vitest-environment node
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import photos from '../scripts/photos.json';
import { imageKind, imageSources } from '../src/lib/images';
import { businessJsonLd } from '../src/lib/jsonld';
import { buildSite, formatPhone, formatPrice } from '../src/lib/site';

const settings = (values: Record<string, string> = {}, unverified: string[] = []) => ({ demo: false, values, unverified });

describe('site settings', () => {
  it('shows nothing about contact details that management has not provided', () => {
    const site = buildSite(settings());
    expect(site.phone).toBeUndefined();
    expect(site.whatsappUrl).toBeUndefined();
    expect(site.hours).toEqual([]);
    expect(site.phase).toBe('PRE_LAUNCH');
  });

  it('changes the main call to action with the business phase', () => {
    const cta = { cta_pre_launch: 'Avant', cta_opening: 'Ouverture', cta_operational: 'Essai', closing_cta: 'Liste' };
    expect(buildSite(settings({ ...cta, business_phase: 'PRE_LAUNCH' }))).toMatchObject({ cta: 'Avant', closingCta: 'Liste' });
    expect(buildSite(settings({ ...cta, business_phase: 'OPERATIONAL' }))).toMatchObject({ cta: 'Essai', closingCta: 'Essai' });
  });

  it('builds a WhatsApp link with the encoded message', () => {
    const site = buildSite(settings({ whatsapp_number: '+21620000000', whatsapp_message: 'Bonjour, une question ?' }));
    expect(site.whatsappUrl).toBe('https://wa.me/21620000000?text=Bonjour%2C%20une%20question%20%3F');
  });

  it('survives malformed opening hours', () => {
    expect(buildSite(settings({ opening_hours: '{oops' })).hours).toEqual([]);
  });

  it('formats phone numbers and dinars', () => {
    expect(formatPhone('+21620123456')).toBe('+216 20 123 456');
    expect(formatPhone('+33612345678')).toBe('+33612345678');
    expect(formatPrice(120)).toBe('120');
    expect(formatPrice(99.5)).toBe('99,500');
  });
});

describe('structured data', () => {
  const hours = JSON.stringify([{ days: [1, 2], opens: '06:00', closes: '23:00' }]);

  it('leaves out every unverified fact', () => {
    const json = JSON.parse(businessJsonLd(buildSite(settings({ phone: '+21620000000', opening_hours: hours }, ['phone', 'opening_hours']))));
    expect(json).not.toHaveProperty('telephone');
    expect(json).not.toHaveProperty('openingHoursSpecification');
  });

  it('includes verified facts and cannot be closed by a value', () => {
    const raw = businessJsonLd(buildSite(settings({ phone: '+21620000000', opening_hours: hours, club_name: '</script><b>' })));
    expect(raw).not.toContain('</script>');
    expect(JSON.parse(raw)).toMatchObject({ telephone: '+21620000000', openingHoursSpecification: [{ dayOfWeek: ['Monday', 'Tuesday'], opens: '06:00' }] });
  });
});

describe('images', () => {
  it('resolves bundled and uploaded pictures', () => {
    expect(imageSources('/images/hero')?.avif).toContain('/images/hero-2000.avif 2000w');
    expect(imageSources('/media/0b8f8a1e-1111-4222-8333-444455556666')?.webp).toContain('-480.webp 480w');
  });

  it('offers only files that exist', () => {
    for (const name of Object.keys(photos)) {
      const s = imageSources(`/images/${name}`)!;
      for (const file of [s.fallback, ...[s.avif!, s.webp].flatMap((set) => set.split(', ').map((x) => x.split(' ')[0]!))]) {
        expect(existsSync(`public${file}`), file).toBe(true);
      }
    }
  });

  it('knows which kind of picture it shows, and takes an upload for the club unless it is marked', () => {
    expect(imageKind('/images/hero')).toBe('illustration');
    expect(imageKind('/images/projet-plateau')).toBe('project');
    expect(imageKind('/images/club-origine')).toBe('origin');
    expect(imageKind('/media/0b8f8a1e-1111-4222-8333-444455556666')).toBe('club');
    expect(imageKind('/media/0b8f8a1e-1111-4222-8333-444455556666', true)).toBe('illustration');
  });

  it('refuses anything else', () => {
    for (const ref of ['https://evil.example/x.jpg', '/images/../secret', '/images/unknown', '/media/x', 'javascript:alert(1)']) {
      expect(imageSources(ref)).toBeNull();
    }
  });
});
