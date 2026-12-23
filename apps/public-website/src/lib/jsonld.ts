import { SITE_URL } from './url';
import type { Site } from './site';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** Business data for search engines. Only facts management has verified are included. */
export function businessJsonLd(site: Site): string {
  const verified = (key: string) => (site.isVerified(key) ? site.get(key) : undefined);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'ExerciseGym',
    '@id': `${SITE_URL}/#club`,
    name: site.get('club_name') ?? 'XTRA BBF GYM PREMIUM',
    url: `${SITE_URL}/`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: site.get('address_street') ?? 'Espace Perle Bleue, Route de Gammarth',
      addressLocality: site.get('address_city') ?? 'La Marsa',
      addressCountry: 'TN',
    },
    telephone: verified('phone'),
    email: verified('email'),
    sameAs: [verified('instagram_url'), verified('facebook_url'), verified('google_business_url')].filter(Boolean),
    openingHoursSpecification: site.isVerified('opening_hours')
      ? site.hours.map((h) => ({
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: h.days.map((d) => DAYS[d - 1]),
          opens: h.opens,
          closes: h.closes,
        }))
      : undefined,
  };
  // "<" is escaped so that no value can close the script element.
  return JSON.stringify(data).replace(/</g, '\\u003c');
}
