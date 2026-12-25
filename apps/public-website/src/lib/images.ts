import pictures from './pictures.json';

/** Files bundled with the site, written by scripts/optimize-images.mjs. */
const BUNDLED: Record<string, { v: string; kind?: string; widths: number[]; width: number; height: number; preview: string }> = pictures as never;
/** What a picture shows. Each kind has its own label, and a photograph of the finished club ("club") has none. */
export type ImageKind = 'illustration' | 'project' | 'origin' | 'club';

/** A bundled picture is a stock photograph unless photos.json says otherwise. An upload shows the club, unless marked. */
export function imageKind(ref: string, illustrative = false): ImageKind {
  const bundled = /^\/images\/([a-z0-9-]+)$/.exec(ref);
  if (bundled) return (BUNDLED[bundled[1]!]?.kind as ImageKind | undefined) ?? 'illustration';
  return illustrative ? 'illustration' : 'club';
}
/** Sizes the backend makes of a photo uploaded from the dashboard. */
export const MEDIA_WIDTHS = [480, 800, 1200, 1600, 2000];

export interface ImageSources {
  avif?: string;
  webp: string;
  fallback: string;
  width?: number;
  height?: number;
  /** Blurred preview shown until the file arrives. */
  preview?: string;
}

/**
 * Accepts what the dashboard stores: "/images/name" for a bundled picture, "/media/uuid" for an upload.
 * Anything else is refused, so a wrong value can never point the site at a foreign file.
 */
export function imageSources(ref: string): ImageSources | null {
  const bundled = /^\/images\/([a-z0-9-]+)$/.exec(ref);
  if (bundled) {
    const picture = BUNDLED[bundled[1]!];
    if (!picture) return null;
    const { v, widths, width, height, preview } = picture;
    const set = (ext: string) => widths.map((w) => `${ref}-${w}.${ext}?v=${v} ${w}w`).join(', ');
    return { avif: set('avif'), webp: set('webp'), fallback: `${ref}-${widths.at(-1)}.webp?v=${v}`, width, height, preview: `data:image/webp;base64,${preview}` };
  }
  if (/^\/media\/[0-9a-f-]{36}$/.test(ref)) {
    return { webp: MEDIA_WIDTHS.map((w) => `${ref}-${w}.webp ${w}w`).join(', '), fallback: `${ref}-1200.webp` };
  }
  return null;
}
