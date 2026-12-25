import { getSettings } from './api';
import type { OpeningHours, Phase, PublicSettings } from './types';

const PHASES: Phase[] = ['PRE_LAUNCH', 'OPENING', 'OPERATIONAL'];

export interface Site {
  demo: boolean;
  phase: Phase;
  /** Main call to action for the current business phase. */
  cta: string;
  closingCta: string;
  get(key: string): string | undefined;
  /** False for a value shown in demo mode only, that management has not confirmed. */
  isVerified(key: string): boolean;
  hours: OpeningHours[];
  whatsappUrl?: string;
  phone?: string;
  directionsUrl: string;
  mapUrl: string;
  address: string;
}

export function buildSite(s: PublicSettings): Site {
  const v = s.values;
  const phase = PHASES.includes(v.business_phase as Phase) ? (v.business_phase as Phase) : 'PRE_LAUNCH';
  const cta =
    { PRE_LAUNCH: v.cta_pre_launch, OPENING: v.cta_opening, OPERATIONAL: v.cta_operational }[phase] ||
    'Recevoir les informations d’ouverture';
  const address = [v.address_street || 'Espace Perle Bleue, Route de Gammarth', v.address_city || 'La Marsa'].join(', ');
  const place = encodeURIComponent(`${v.club_name || 'XTRA BBF GYM PREMIUM'}, ${address}, Tunisie`);
  return {
    demo: s.demo,
    phase,
    cta,
    closingCta: (phase === 'PRE_LAUNCH' && v.closing_cta) || cta,
    get: (key) => v[key] || undefined,
    isVerified: (key) => key in v && !s.unverified.includes(key),
    hours: parseHours(v.opening_hours),
    whatsappUrl: v.whatsapp_number && whatsappUrl(v.whatsapp_number, v.whatsapp_message),
    phone: v.phone,
    directionsUrl: `https://www.google.com/maps/dir/?api=1&destination=${place}`,
    mapUrl: `https://www.google.com/maps?q=${place}&output=embed`,
    address,
  };
}

export const loadSite = async (): Promise<Site> => buildSite(await getSettings());

export function whatsappUrl(number: string, message?: string): string {
  return `https://wa.me/${number.replace(/\D/g, '')}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

function parseHours(json?: string): OpeningHours[] {
  try {
    return json ? (JSON.parse(json) as OpeningHours[]) : [];
  } catch {
    return [];
  }
}

/** "+21655755093" → "+216 55 755 093"; other countries are left as they are. */
export const formatPhone = (p: string) => p.replace(/^(\+216)(\d{2})(\d{3})(\d{3})$/, '$1 $2 $3 $4');

/** TND amounts have three decimals, shown only when they are not zero. */
export const formatPrice = (n: number) =>
  new Intl.NumberFormat('fr-FR', { minimumFractionDigits: n % 1 ? 3 : 0, maximumFractionDigits: 3 }).format(n);

export const paragraphs = (text?: string) => (text ?? '').split(/\n{2,}/).filter(Boolean);
