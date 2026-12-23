import { ar } from './ar';
import { fr, type Dictionary } from './fr';

export type Locale = 'fr' | 'ar';

/** To launch Arabic: complete ar.ts, set enabled to true and add src/pages/ar/ (see documentation/architecture.md). */
export const LOCALES: Record<Locale, { dir: 'ltr' | 'rtl'; og: string; enabled: boolean }> = {
  fr: { dir: 'ltr', og: 'fr_TN', enabled: true },
  ar: { dir: 'rtl', og: 'ar_TN', enabled: false },
};

export function dictionary(locale: Locale): Dictionary {
  if (locale === 'fr') return fr;
  const merged = Object.entries(fr).map(([k, v]) => [k, { ...v, ...(ar[k as keyof Dictionary] ?? {}) }]);
  return Object.fromEntries(merged) as Dictionary;
}
export type { Dictionary } from './fr';
