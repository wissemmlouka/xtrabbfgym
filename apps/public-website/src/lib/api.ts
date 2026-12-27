import { SNAPSHOT } from './mode';
import type { Activity, ClassSession, Coach, Faq, GalleryImage, Plan, PublicSettings, Testimonial } from './types';

const BASE = process.env.API_INTERNAL_URL || 'http://localhost:8080';
const TTL_MS = Number(process.env.CONTENT_CACHE_SECONDS ?? 30) * 1000;
const TIMEOUT_MS = 2500;

const cache = new Map<string, { at: number; value: unknown }>();
const pending = new Map<string, Promise<unknown>>();

/**
 * Reads public content, with a short cache. If the API is down, the last known answer is served, and failing that
 * the given fallback: the site stays online, only without the sections it could not load.
 */
async function read<T>(path: string, fallback: T): Promise<T> {
  if (SNAPSHOT) return ((await import('../content/snapshot.json')).default as Record<string, unknown>)[path] as T;
  const hit = cache.get(path);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value as T;
  let request = pending.get(path) as Promise<T> | undefined;
  if (!request) {
    request = fetch(`${BASE}/api/public/${path}`, { signal: AbortSignal.timeout(TIMEOUT_MS) })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        const value = (await r.json()) as T;
        cache.set(path, { at: Date.now(), value });
        return value;
      })
      .finally(() => pending.delete(path));
    pending.set(path, request);
  }
  try {
    return await request;
  } catch (e) {
    console.error(`Content "${path}" unavailable:`, e instanceof Error ? e.message : e);
    return (hit?.value as T) ?? fallback;
  }
}

const OFFLINE: PublicSettings = { demo: false, values: {}, unverified: [] };

export const getSettings = () => read<PublicSettings>('site-settings', OFFLINE);
export const getActivities = () => read<Activity[]>('activities', []);
export const getPlans = () => read<Plan[]>('memberships', []);
export const getCoaches = () => read<Coach[]>('coaches', []);
export const getGallery = () => read<GalleryImage[]>('gallery', []);
export const getTestimonials = () => read<Testimonial[]>('testimonials', []);
export const getFaqs = () => read<Faq[]>('faqs', []);
export const getSchedule = () => read<ClassSession[]>('schedule', []);

export const fetchMedia = (id: string) =>
  fetch(`${BASE}/api/public/media/${id}`, { signal: AbortSignal.timeout(TIMEOUT_MS * 2) });
