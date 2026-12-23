/** Files bundled with the site: name → [width, height] of the largest version. */
const BUNDLED: Record<string, [number, number]> = {
  hero: [2000, 1125],
  'hero-portrait': [1080, 1620],
  halteres: [1200, 1500],
  barre: [1800, 1125],
  racks: [1800, 1125],
  kettlebells: [1400, 1400],
  studio: [1200, 1500],
  final: [2000, 1000],
};
const WIDTHS = [480, 800, 1200, 1600, 2000];

export interface ImageSources {
  avif?: string;
  webp: string;
  fallback: string;
  width?: number;
  height?: number;
}

/**
 * Accepts what the dashboard stores: "/images/name" for a bundled picture, "/media/uuid" for an upload.
 * Anything else is refused, so a wrong value can never point the site at a foreign file.
 */
export function imageSources(ref: string): ImageSources | null {
  const bundled = /^\/images\/([a-z0-9-]+)$/.exec(ref);
  if (bundled) {
    const size = BUNDLED[bundled[1]!];
    if (!size) return null;
    const widths = WIDTHS.filter((w) => w <= size[0]);
    const set = (ext: string) => widths.map((w) => `${ref}-${w}.${ext} ${w}w`).join(', ');
    return { avif: set('avif'), webp: set('webp'), fallback: `${ref}-${widths.at(-1)}.webp`, width: size[0], height: size[1] };
  }
  if (/^\/media\/[0-9a-f-]{36}$/.test(ref)) {
    return { webp: WIDTHS.map((w) => `${ref}-${w}.webp ${w}w`).join(', '), fallback: `${ref}-1200.webp` };
  }
  return null;
}

export const MEDIA_WIDTHS = WIDTHS;
