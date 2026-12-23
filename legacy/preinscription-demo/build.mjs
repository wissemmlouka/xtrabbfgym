import { build, context } from 'esbuild';
import { cp, rm, mkdir, readFile, writeFile } from 'node:fs/promises';

// `npm run build` prepares the real site, served by server.mjs.
// `npm run build:pages` prepares a static demo for GitHub Pages: no server, nothing is collected.
const PAGES_URL = process.argv.includes('--pages') && (process.env.PAGES_URL || 'https://wissemmlouka.github.io/xtrabbfgym').replace(/\/$/, '');
const watch = process.argv.includes('--watch');
const out = PAGES_URL ? 'dist-pages' : 'dist';

await rm(out, { recursive: true, force: true });
await mkdir(out);
await cp('public', out, { recursive: true });

// French punctuation takes a non-breaking space, so a "?" never starts a line.
let html = (await readFile('src/index.html', 'utf8')).replace(/ ([?!:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');
if (PAGES_URL) {
  // Pages serves the site from a subfolder, so every local address becomes relative.
  const local = (s) => s.replace(/(href|src|action)="\/(?!\/)/g, '$1="./');
  html = local(html).replaceAll('{{SITE_URL}}', PAGES_URL).replaceAll('{{ROBOTS}}', 'noindex, nofollow').replaceAll('{{MODE}}', 'demo').replaceAll('{{SPOTS}}', '100');
  const privacy = local(await readFile('public/confidentialite.html', 'utf8'))
    .replace('<title>', '<meta name="robots" content="noindex"><title>')
    .replace('<h1>Confidentialité</h1>', '<h1>Confidentialité</h1>\n<p><strong>Cette page est une maquette. Ce que vous saisissez reste sur votre appareil et n’est envoyé à personne. Le texte ci-dessous est celui prévu pour le site officiel.</strong></p>');
  await writeFile(`${out}/confidentialite.html`, privacy);
  await writeFile(`${out}/admin.html`, '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Préinscriptions (démonstration)</title><link rel="stylesheet" href="./admin.css"><script type="module" src="./demo-admin.js"></script></head><body></body></html>');
  await writeFile(`${out}/.nojekyll`, '');
  await rm(`${out}/admin.js`);
}
await writeFile(`${out}/index.html`, html);

const options = {
  entryPoints: ['src/main.js', 'src/scene.js', 'src/styles.css', 'src/admin.css', ...(PAGES_URL ? ['src/demo-admin.js'] : [])],
  outdir: out, bundle: true, format: 'esm', target: 'es2022', minify: !watch, treeShaking: true,
  define: { STATIC_DEMO: String(Boolean(PAGES_URL)) },
  external: ['/fonts/*', '/img/*', './scene.js'], logLevel: 'info',
};
if (watch) await (await context(options)).watch();
else await build(options);

if (PAGES_URL) for (const f of ['styles.css', 'admin.css']) {
  await writeFile(`${out}/${f}`, (await readFile(`${out}/${f}`, 'utf8')).replace(/url\((["']?)\/fonts/g, 'url($1./fonts'));
}
