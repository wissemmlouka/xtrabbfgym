/** Consent, analytics and campaign attribution. Nothing is loaded or sent before the visitor accepts. */
export type TrackEvent =
  | 'view_memberships'
  | 'lead_form_start'
  | 'generate_lead'
  | 'whatsapp_click'
  | 'phone_click'
  | 'directions_click'
  | 'book_visit';

type Fn = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Fn;
    fbq?: Fn & { queue?: unknown[]; callMethod?: Fn; loaded?: boolean; version?: string };
    _fbq?: unknown;
  }
}

const CONSENT_KEY = 'xbbf-consent';
const ORIGIN_KEY = 'xbbf-origin';
/** Names Meta already knows; the others are sent as custom events. */
const META_STANDARD: Partial<Record<TrackEvent, string>> = { generate_lead: 'Lead', book_visit: 'Schedule', whatsapp_click: 'Contact' };

let started = false;

const store = {
  get: (area: 'localStorage' | 'sessionStorage', key: string) => {
    try {
      return window[area].getItem(key);
    } catch {
      return null; // storage can be blocked by the browser
    }
  },
  set: (area: 'localStorage' | 'sessionStorage', key: string, value: string) => {
    try {
      window[area].setItem(key, value);
    } catch {
      /* nothing to remember */
    }
  },
};

export const hasConsent = () => store.get('localStorage', CONSENT_KEY) === 'granted';

export function initTracking() {
  const { ga4, pixel } = document.body.dataset;
  const banner = document.querySelector<HTMLElement>('[data-cookies]');
  if (!banner || (!ga4 && !pixel)) return;
  if (hasConsent()) start(ga4, pixel);
  else if (!store.get('localStorage', CONSENT_KEY)) banner.hidden = false;

  banner.querySelectorAll<HTMLButtonElement>('[data-consent]').forEach((b) =>
    b.addEventListener('click', () => {
      const choice = b.dataset.consent!;
      store.set('localStorage', CONSENT_KEY, choice);
      banner.hidden = true;
      if (choice === 'granted') start(ga4, pixel);
      // Scripts already running can only be removed by loading the page again without them.
      else if (started) location.reload();
    }),
  );
  document.querySelector('[data-manage-cookies]')?.addEventListener('click', () => {
    banner.hidden = false;
    banner.querySelector('button')?.focus();
  });
}

function start(ga4?: string, pixel?: string) {
  if (started) return;
  started = true;
  if (ga4) {
    window.dataLayer = [];
    // gtag.js only understands the "arguments" object, not an array.
    window.gtag = function () {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer!.push(arguments);
    };
    window.gtag('js', new Date());
    window.gtag('config', ga4); // sends page_view
    load(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
  }
  if (pixel) {
    const fbq: NonNullable<Window['fbq']> = (...args) => (fbq.callMethod ? fbq.callMethod(...args) : fbq.queue!.push(args));
    fbq.queue = [];
    fbq.loaded = true;
    fbq.version = '2.0';
    window.fbq = window._fbq = fbq;
    fbq('init', pixel);
    fbq('track', 'PageView');
    load('https://connect.facebook.net/en_US/fbevents.js');
  }
}

function load(src: string) {
  const s = document.createElement('script');
  s.async = true;
  s.src = src;
  document.head.append(s);
}

export function track(event: TrackEvent, params: Record<string, string> = {}, eventId?: string) {
  if (!started) return;
  window.gtag?.('event', event, params);
  const standard = META_STANDARD[event];
  window.fbq?.(standard ? 'track' : 'trackCustom', standard ?? event, params, eventId ? { eventID: eventId } : undefined);
}

export interface Origin {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  landingPage: string;
  referrer?: string;
}

/** Remembers how the visit started, so a form sent three pages later still credits the right campaign. */
export function rememberOrigin(url: URL, referrer: string): Origin {
  const q = url.searchParams;
  const external = referrer && !referrer.startsWith(url.origin) ? referrer : undefined;
  const saved = store.get('sessionStorage', ORIGIN_KEY);
  if (saved && !q.has('utm_source')) return JSON.parse(saved) as Origin;
  const origin: Origin = {
    utmSource: q.get('utm_source') ?? undefined,
    utmMedium: q.get('utm_medium') ?? undefined,
    utmCampaign: q.get('utm_campaign') ?? undefined,
    landingPage: url.pathname,
    referrer: external,
  };
  store.set('sessionStorage', ORIGIN_KEY, JSON.stringify(origin));
  return origin;
}

export const cookie = (name: string) =>
  document.cookie
    .split('; ')
    .find((c) => c.startsWith(`${name}=`))
    ?.slice(name.length + 1);
