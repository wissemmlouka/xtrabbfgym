/** Files bundled with the site (scripts/photos.json): name → [width, height]. */
const BUNDLED: Record<string, [number, number]> = {
  athlete: [2102, 1711],
  final: [2800, 1867],
  'espace-force': [2800, 1680],
  'espace-halteres': [2800, 1867],
  'espace-cardio': [2800, 1869],
  'espace-libre': [2800, 1867],
  'espace-cours': [2800, 1867],
  musculation: [1200, 1602],
  cardio: [1200, 1600],
  circuit: [1200, 1600],
  trx: [1200, 1581],
  'cardio-mix': [1200, 1600],
  caf: [1200, 1600],
  abdos: [1200, 1600],
  stretching: [1200, 1600],
  'objectif-muscle': [1200, 1440],
  'objectif-poids': [1200, 1440],
  'objectif-endurance': [1200, 1440],
  'objectif-forme': [1200, 1484],
  'objectif-mobilite': [1200, 1334],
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
