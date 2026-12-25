// Reads the pictures listed in photos.json (a Pexels number, or a file in scripts/sources), crops them, and writes the
// AVIF and WebP files served by the site. Nothing is retouched: no colour grading, no cut-out.
// "kind" says what a picture shows, and so which label the site puts on it: "project" for a rendering of La Marsa,
// "origin" for a photograph of Cité El Khadhra, nothing for a stock photograph.
// Sources and licences: documentation/assets-sources.md
// Usage: npm run images [name…]
import { createHash } from 'node:crypto';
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
  let input;
  if (photo.file) input = await readFile(at(`sources/${photo.file}`));
  else {
    const response = await fetch(`https://images.pexels.com/photos/${photo.pexels}/pexels-photo-${photo.pexels}.jpeg?auto=compress&w=2400`);
    if (!response.ok) throw new Error(`${name}: ${response.status}`);
    input = Buffer.from(await response.arrayBuffer());
  }
  const source = sharp(input);
  const { width: W, height: H } = await source.metadata();
  const [x, y, w, h] = photo.crop;
  const crop = { left: Math.round(x * W), top: Math.round(y * H), width: Math.floor(w * W), height: Math.floor(h * H) };
  const image = sharp(await source.extract(crop).png({ compressionLevel: 1 }).toBuffer());

  // Never enlarged: a small original is served at its own size.
  const wanted = [...(crop.height > crop.width ? UPRIGHT : WIDE), ...(photo.extra ?? [])];
  const widths = wanted.filter((width) => width <= crop.width);
  if (widths.length < wanted.length && widths.at(-1) !== crop.width) widths.push(crop.width);
  for (const width of widths) {
    // The largest files are meant for dense screens, where compression shows least.
    const quality = photo.quality ?? (photo.file ? 68 : width > 900 ? 44 : 50);
    await image.clone().resize(width).avif({ quality, effort: 4 }).toFile(`${OUT}${name}-${width}.avif`);
    await image.clone().resize(width).webp({ quality: quality + 22, effort: 5 }).toFile(`${OUT}${name}-${width}.webp`);
  }
  await image.clone().resize(name === 'objectif-muscle' ? 1080 : Math.min(480, crop.width)).webp({ quality: 74 }).toFile(`${ADMIN}${name}.webp`);
  console.log(name, crop.width, crop.height);
}

// What the pages need to know: the sizes available, and a blurred preview of about a hundred bytes, inlined so that a
// picture still on its way is never an empty box. "v" changes with the picture and ends up in its address: without it,
// a browser that has seen an older picture of the same name keeps showing it.
const files = await readdir(OUT);
const pictures = {};
for (const [name, photo] of Object.entries(photos)) {
  const widths = files
    .map((file) => new RegExp(`^${name}-(\\d+)\\.avif$`).exec(file)?.[1])
    .filter(Boolean)
    .map(Number)
    .sort((a, b) => a - b);
  if (!widths.length) continue;
  const largest = `${OUT}${name}-${widths.at(-1)}.webp`;
  const { width, height } = await sharp(largest).metadata();
  const preview = await sharp(largest).resize(20).webp({ quality: 30 }).toBuffer();
  const v = createHash('sha256').update(await readFile(largest)).digest('hex').slice(0, 8);
  pictures[name] = { v, ...(photo.kind && { kind: photo.kind }), widths, width, height, preview: preview.toString('base64') };
}
await writeFile(at('../src/lib/pictures.json'), `${JSON.stringify(pictures, null, 2)}\n`);
