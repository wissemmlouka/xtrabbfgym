// Downloads the licensed photographs listed in photos.json, gives them one common look, and writes the AVIF and WebP
// files served by the site. Sources and licence: documentation/photos.md
// Usage: npm run images [name…]
import { mkdir, readdir, readFile } from 'node:fs/promises';
import sharp from 'sharp';

const at = (path) => new URL(path, import.meta.url).pathname;
const OUT = at('../public/images/');
const ADMIN = at('../../admin-dashboard/public/images/');
const WIDTHS = [480, 800, 1200, 1600, 2000];

await mkdir(OUT, { recursive: true });
await mkdir(ADMIN, { recursive: true });
const only = process.argv.slice(2);
const wanted = ([name]) => !only.length || only.includes(name);

async function write(name, image, { width, height }, quality) {
  // Upright pictures never fill the screen, so 1200 pixels is enough for them.
  const widths = WIDTHS.filter((w) => w <= (height > width ? Math.min(width, 1200) : width));
  for (const w of widths) {
    await image.clone().resize(w).avif({ quality, effort: 5 }).toFile(`${OUT}${name}-${w}.avif`);
    await image.clone().resize(w).webp({ quality: quality + 18, effort: 5 }).toFile(`${OUT}${name}-${w}.webp`);
  }
  await image.clone().resize(name === 'objectif-muscle' ? 1080 : 480).webp({ quality: 74 }).toFile(`${ADMIN}${name}.webp`);
}

for (const [name, photo] of Object.entries(JSON.parse(await readFile(at('photos.json'), 'utf8'))).filter(wanted)) {
  const response = await fetch(`https://images.unsplash.com/photo-${photo.unsplash}?w=2800&q=92&fm=jpg`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  const source = sharp(Buffer.from(await response.arrayBuffer()));
  const { width: W, height: H } = await source.metadata();
  const [x, y, w, h] = photo.crop;
  let image = source.extract({ left: Math.round(x * W), top: Math.round(y * H), width: Math.floor(w * W), height: Math.floor(h * H) });
  if (photo.grade !== false) {
    // Calmer colours, deeper blacks and a slight warmth, so that photographs by different people sit together.
    image = image.modulate({ saturation: 0.72 }).linear([1.05, 1.02, 0.95], [-12, -12, -10]);
  }
  const { data, info } = await image.toBuffer({ resolveWithObject: true });
  await write(name, sharp(data), info, 52);
  console.log(name, info.width, info.height);
}

// Pictures that are already final: the cut-out athlete, and the club's own project visual.
for (const file of await readdir(at('masters/'))) {
  const name = file.replace(/\.\w+$/, '');
  if (!wanted([name])) continue;
  const image = sharp(at(`masters/${file}`));
  const { width, height } = await image.metadata();
  await write(name, image, { width, height }, 56);
  console.log(name, width, height);
}
