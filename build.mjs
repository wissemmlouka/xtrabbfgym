import { build, context } from 'esbuild';
import { cp, rm, mkdir, readFile, writeFile } from 'node:fs/promises';

const watch = process.argv.includes('--watch');
await rm('dist', { recursive: true, force: true });
await mkdir('dist');
await cp('public', 'dist', { recursive: true });
// French punctuation takes a non-breaking space, so a "?" never starts a line.
const html = await readFile('src/index.html', 'utf8');
await writeFile('dist/index.html', html.replace(/ ([?!:»])/g, '\u00a0$1').replace(/« /g, '«\u00a0'));

const options = {
  entryPoints: ['src/main.js', 'src/scene.js', 'src/styles.css', 'src/admin.css'],
  outdir: 'dist', bundle: true, format: 'esm', target: 'es2022', minify: !watch,
  external: ['/fonts/*', '/img/*', './scene.js'], logLevel: 'info',
};
if (watch) await (await context(options)).watch();
else await build(options);
