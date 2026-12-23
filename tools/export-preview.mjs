/**
 * Copies the running website into a folder of static files, for GitHub Pages.
 *   node tools/export-preview.mjs <website address> <folder with dist/client> <output folder> <public address>
 * Start the website with STATIC_PREVIEW=true first, so that its form says that it sends nothing.
 */
import { existsSync } from 'node:fs';
import { cp, readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [origin, client, out, target] = process.argv.slice(2);
if (!target) throw new Error('Usage: export-preview.mjs <address> <client folder> <output> <public address>');
const base = new URL(target).pathname.replace(/\/$/, '');

const PAGES = ['', 'activites', 'abonnements', 'contact', 'confidentialite', 'mentions-legales'];
const fileOf = (page) => join(out, `${page || 'index'}.html`);
const names = [...(await readdir(client)), ...PAGES.filter(Boolean)].map((n) => n.replaceAll('.', '\\.')).join('|');

/** Prefixes the site's own absolute paths, in attributes, srcset, url() and script strings. */
const rebase = (text) =>
  text
    .replaceAll(origin, target)
    .replace(new RegExp(`(["'(,\\s=])/(?=(?:${names})(?:["'/?#\\s,).-]|$))`, 'g'), `$1${base}/`)
    .replace(/(href=")\/(?=["#])/g, `$1${base}/`);

await cp(client, out, { recursive: true });
for (const entry of await readdir(out, { recursive: true })) {
  if (/\.(css|js)$/.test(entry)) await writeFile(join(out, entry), rebase(await readFile(join(out, entry), 'utf8')));
}
for (const page of PAGES) {
  const response = await fetch(`${origin}/${page}`);
  if (!response.ok) throw new Error(`/${page} answered ${response.status}`);
  const html = await response.text();
  if (!html.includes('data-preview=')) throw new Error(`/${page}: STATIC_PREVIEW is not on`);
  await writeFile(fileOf(page), rebase(html));
}

const broken = new Set();
for (const page of PAGES) {
  const html = await readFile(fileOf(page), 'utf8');
  for (const [, value] of html.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
    for (const ref of value.split(',').map((u) => u.trim().split(/\s/)[0])) {
      if (!ref.startsWith('/')) continue;
      const local = ref.startsWith(`${base}/`) && ref.slice(base.length + 1).split(/[?#]/)[0];
      if (local === false || !(existsSync(join(out, local)) || existsSync(fileOf(local)))) broken.add(ref);
    }
  }
}
if (broken.size) throw new Error(`Broken links: ${[...broken].join(', ')}`);
console.log(`${PAGES.length} pages exported to ${out}`);
