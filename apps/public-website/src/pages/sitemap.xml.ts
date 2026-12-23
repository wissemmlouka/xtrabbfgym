import type { APIRoute } from 'astro';
import { absolute } from '../lib/url';
import { getActivities, getPlans } from '../lib/api';

/** Lists only pages with real content: an empty "activities" page would not help anyone. */
export const GET: APIRoute = async () => {
  const [activities, plans] = await Promise.all([getActivities(), getPlans()]);
  const paths = ['/', ...(activities.length ? ['/activites'] : []), ...(plans.length ? ['/abonnements'] : []), '/contact'];
  const urls = paths.map((p) => `  <url><loc>${absolute(p)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml; charset=utf-8' } },
  );
};
