import type { APIRoute } from 'astro';
import sharp from 'sharp';
import { fetchMedia } from '../../lib/api';
import { MEDIA_WIDTHS } from '../../lib/images';

const MAX_ENTRIES = 120;
const cache = new Map<string, Uint8Array<ArrayBuffer>>();

/** Serves an uploaded photo at one of the fixed widths, as WebP. Uploads never change, so browsers keep them. */
export const GET: APIRoute = async ({ params }) => {
  const m = /^([0-9a-f-]{36})-(\d{3,4})\.webp$/.exec(params.file ?? '');
  const width = Number(m?.[2]);
  if (!m || !MEDIA_WIDTHS.includes(width)) return new Response('Not found', { status: 404 });
  const key = m[0];
  let body = cache.get(key);
  if (!body) {
    let source: Response;
    try {
      source = await fetchMedia(m[1]!);
    } catch {
      return new Response('Image temporarily unavailable', { status: 503, headers: { 'Retry-After': '30' } });
    }
    if (!source.ok) return new Response('Not found', { status: 404 });
    const out = await sharp(await source.arrayBuffer()).resize({ width, withoutEnlargement: true }).webp({ quality: 76 }).toBuffer();
    body = new Uint8Array(out);
    if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value!);
    cache.set(key, body);
  }
  return new Response(body, { headers: { 'Content-Type': 'image/webp', 'Cache-Control': 'public, max-age=31536000, immutable' } });
};
