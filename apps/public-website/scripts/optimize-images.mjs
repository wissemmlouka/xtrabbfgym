// Downloads the licensed photographs listed in photos.json, crops them, and writes the AVIF and WebP files served by
// the site. Nothing is retouched: no colour grading, no cut-out. Sources and licence: documentation/photos.md
// Usage: npm run images [name…]
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const at = (path) => new URL(path, import.meta.url).pathname;
const OUT = at('../public/images/');
const ADMIN = at('../../admin-dashboard/public/images/');
// Upright pictures take part of a screen, or the whole of a phone. Beyond these widths the eye sees no difference.
const UPRIGHT = [320, 480, 720, 960];
const WIDE = [480, 800, 1200, 1600];

await mkdir(OUT, { recursive: true });
await mkdir(ADMIN, { recursive: true });
const only = process.argv.slice(2);
const photos = JSON.parse(await readFile(at('photos.json'), 'utf8'));

for (const [name, photo] of Object.entries(photos)) {
  if (only.length && !only.includes(name)) continue;
  const response = await fetch(`https://images.pexels.com/photos/${photo.pexels}/pexels-photo-${photo.pexels}.jpeg?auto=compress&w=2400`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const source = sharp(Buffer.from(await response.arrayBuffer()));
  const { width: W, height: H } = await source.metadata();
  const [x, y, w, h] = photo.crop;
  const crop = { left: Math.round(x * W), top: Math.round(y * H), width: Math.floor(w * W), height: Math.floor(h * H) };
  const image = sharp(await source.extract(crop).png({ compressionLevel: 1 }).toBuffer());

  for (const width of [...(crop.height > crop.width ? UPRIGHT : WIDE), ...(photo.extra ?? [])]) {
    // The largest files are meant for dense screens, where compression shows least.
    const quality = width > 900 ? 44 : 50;
    await image.clone().resize(width).avif({ quality, effort: 4 }).toFile(`${OUT}${name}-${width}.avif`);
    await image.clone().resize(width).webp({ quality: quality + 22, effort: 5 }).toFile(`${OUT}${name}-${width}.webp`);
  }
  await image.clone().resize(name === 'objectif-muscle' ? 1080 : 480).webp({ quality: 74 }).toFile(`${ADMIN}${name}.webp`);
  console.log(name, crop.width, crop.height);
}

// What the pages need to know: the sizes available, and a blurred preview of about a hundred bytes, inlined so that a
// picture still on its way is never an empty box.
const files = await readdir(OUT);
const pictures = {};
for (const name of Object.keys(photos)) {
  const widths = files
    .map((file) => new RegExp(`^${name}-(\\d+)\\.avif$`).exec(file)?.[1])
    .filter(Boolean)
    .map(Number)
    .sort((a, b) => a - b);
  if (!widths.length) continue;
  const largest = `${OUT}${name}-${widths.at(-1)}.webp`;
  const { width, height } = await sharp(largest).metadata();
  const preview = await sharp(largest).resize(20).webp({ quality: 30 }).toBuffer();
  pictures[name] = { widths, width, height, preview: preview.toString('base64') };
}
await writeFile(at('../src/lib/pictures.json'), `${JSON.stringify(pictures, null, 2)}\n`);
