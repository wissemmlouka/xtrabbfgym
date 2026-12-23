// Turns the masters in ../../tools/renders/masters into the AVIF and WebP files served by the site.
// Usage: npm run images
import { mkdir, readdir } from 'node:fs/promises';
import sharp from 'sharp';

const SRC = new URL('../../../tools/renders/masters/', import.meta.url).pathname;
const OUT = new URL('../public/images/', import.meta.url).pathname;
const ADMIN = new URL('../../admin-dashboard/public/images/', import.meta.url).pathname;
const WIDTHS = [480, 800, 1200, 1600, 2000];

await mkdir(OUT, { recursive: true });
await mkdir(ADMIN, { recursive: true });
for (const file of (await readdir(SRC)).filter((f) => f.endsWith('.jpg'))) {
  const name = file.replace('.jpg', '');
  const { width } = await sharp(SRC + file).metadata();
  // Always include the master's own width, so the largest screens get everything there is.
  for (const w of WIDTHS.filter((x) => x <= width)) {
    const img = sharp(SRC + file).resize(w);
    await img.clone().avif({ quality: 62, effort: 4 }).toFile(`${OUT}${name}-${w}.avif`);
    await img.clone().webp({ quality: 74 }).toFile(`${OUT}${name}-${w}.webp`);
  }
  // The dashboard shows thumbnails, and the portrait full height on its sign-in page.
  await sharp(SRC + file).resize(name === 'hero-portrait' ? 1080 : 480).webp({ quality: 74 }).toFile(`${ADMIN}${name}.webp`);
}
