import { createServer } from 'node:http';
import { readFile, readdir, mkdir } from 'node:fs/promises';
import { brotliCompressSync, constants } from 'node:zlib';
import { createHash, timingSafeEqual } from 'node:crypto';
import { dirname, extname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openStore, parseLead, toCsv } from './lib/leads.mjs';
import { adminPage } from './lib/admin.mjs';

const env = process.env;
const ROOT = join(dirname(fileURLToPath(import.meta.url)), 'dist');
const LIVE = env.SITE_MODE === 'live';
const PORT = Number(env.PORT) || 4173;
const SITE_URL = (env.SITE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
const FOUNDER_SPOTS = Number(env.FOUNDER_SPOTS) || 100;
const DB_FILE = env.DB_FILE || 'data/leads.db';

if (LIVE && !/^https:\/\//.test(SITE_URL)) {
  console.error('SITE_MODE=live needs SITE_URL set to the public https address: canonical, sitemap and share previews use it.');
  process.exit(1);
}

await mkdir(dirname(DB_FILE), { recursive: true });
const store = openStore(DB_FILE);

const page = (await readFile(join(ROOT, 'index.html'), 'utf8'))
  .replaceAll('{{SITE_URL}}', SITE_URL)
  .replaceAll('{{ROBOTS}}', LIVE ? 'index, follow, max-image-preview:large' : 'noindex, nofollow')
  .replaceAll('{{MODE}}', LIVE ? 'live' : 'demo');
const spotsLeft = () => Math.max(0, FOUNDER_SPOTS - store.count());
const renderHome = () => page.replaceAll('{{SPOTS}}', String(spotsLeft()));

const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.png': 'image/png', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; frame-src https://www.openstreetmap.org; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
  ...(LIVE && { 'Strict-Transport-Security': 'max-age=31536000' }),
};

const send = (res, code, body, type = 'text/html; charset=utf-8', extra = {}) => {
  res.writeHead(code, { ...SECURITY, 'Content-Type': type, 'Cache-Control': 'no-cache', ...extra });
  res.end(body);
};
const sendPage = (req, res, html) => /\bbr\b/.test(req.headers['accept-encoding'] || '')
  ? send(res, 200, brotliCompressSync(html, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }), undefined, { 'Content-Encoding': 'br', Vary: 'Accept-Encoding' })
  : send(res, 200, html);
const json = (res, code, data) => send(res, code, JSON.stringify(data), 'application/json');

async function readBody(req, limit = 8192) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    if ((size += c.length) > limit) throw Object.assign(new Error('Body too large'), { status: 413 });
    chunks.push(c);
  }
  const text = Buffer.concat(chunks).toString('utf8');
  if (!(req.headers['content-type'] || '').includes('application/json')) return Object.fromEntries(new URLSearchParams(text));
  try { return Object(JSON.parse(text)); } catch { throw Object.assign(new Error('Invalid JSON'), { status: 400 }); }
}

// Fixed window per address and per purpose. In memory: enough for one instance of a club website.
const hits = new Map();
setInterval(() => hits.clear(), 10 * 60_000).unref();
const clientIp = (req) => (env.TRUST_PROXY === '1' && req.headers['x-forwarded-for']?.split(',').at(-1).trim()) || req.socket.remoteAddress;
const overLimit = (key, max) => { const n = (hits.get(key) || 0) + 1; hits.set(key, n); return n > max; };

const digest = (s) => createHash('sha256').update(String(s)).digest();
function isAdmin(req) {
  const [, b64] = (req.headers.authorization || '').match(/^Basic (.+)$/) || [];
  if (!b64) return false;
  const decoded = Buffer.from(b64, 'base64').toString('utf8');
  return timingSafeEqual(digest(decoded.slice(decoded.indexOf(':') + 1)), digest(env.ADMIN_PASSWORD));
}

async function handleAdmin(req, res, path) {
  if (!env.ADMIN_PASSWORD) return send(res, 503, 'Définissez ADMIN_PASSWORD pour activer le tableau de bord.', 'text/plain; charset=utf-8');
  const key = 'admin:' + clientIp(req);
  if ((hits.get(key) || 0) >= 20) return send(res, 429, 'Trop de tentatives. Réessayez dans 10 minutes.', 'text/plain; charset=utf-8');
  if (!isAdmin(req)) {
    if (req.headers.authorization) overLimit(key, 20);
    return send(res, 401, 'Mot de passe requis.', 'text/plain; charset=utf-8', { 'WWW-Authenticate': 'Basic realm="XTRA BBF", charset="UTF-8"' });
  }
  const priv = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' };
  if (req.method === 'GET' && path === '/admin') return send(res, 200, adminPage(store.all(), FOUNDER_SPOTS), undefined, priv);
  if (req.method === 'GET' && path === '/admin/export.csv') return send(res, 200, toCsv(store.all()), 'text/csv; charset=utf-8', { ...priv, 'Content-Disposition': 'attachment; filename="preinscriptions.csv"' });
  if (req.method === 'POST' && path === '/admin/lead') {
    // Browsers attach Basic credentials to cross-site posts too, so the origin has to be ours.
    // Sec-Fetch-Site is only sent over https and on localhost; plain http falls back to comparing Origin with Host.
    const site = req.headers['sec-fetch-site'];
    const sameOrigin = site ? site === 'same-origin' : req.headers.origin === `http://${req.headers.host}`;
    if (!sameOrigin) return send(res, 403, 'Origine refusée.', 'text/plain; charset=utf-8');
    const body = await readBody(req);
    if (body.action === 'supprimer') store.remove(Number(body.id));
    else store.setStatus(Number(body.id), body.status);
    return send(res, 303, '', undefined, { ...priv, Location: '/admin' });
  }
  return send(res, 404, 'Introuvable', 'text/plain');
}

async function handleLead(req, res) {
  const wantsJson = (req.headers['content-type'] || '').includes('application/json');
  const reply = (code, data) => wantsJson ? json(res, code, data) : send(res, code, `<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Préinscription</title><link rel="stylesheet" href="/styles.css"><main class="plain"><h1>${data.ok ? 'Votre préinscription est enregistrée.' : 'Il manque une information.'}</h1><p>${data.ok ? 'Le club vous écrira dès que la date et les tarifs sont fixés.' : Object.values(data.errors || { e: data.error }).join(' ')}</p><p><a href="/">Retour au site</a></p></main></html>`);
  if (overLimit('lead:' + clientIp(req), 10)) return reply(429, { error: 'Trop d’envois depuis cette connexion. Réessayez dans quelques minutes.' });
  const body = await readBody(req);
  if (body.website) return reply(200, { ok: true }); // honeypot: bots fill it, people never see it
  const { lead, errors } = parseLead(body);
  if (errors) return reply(422, { errors });
  store.save(lead);
  return reply(200, { ok: true, phone: lead.phone, spots: spotsLeft() });
}

// Every public file is read, hashed and compressed once at startup. Only paths in this map can be served.
const files = new Map();
for (const entry of await readdir(ROOT, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || entry.name === 'index.html') continue;
  const full = join(entry.parentPath, entry.name);
  const data = await readFile(full);
  const type = TYPES[extname(entry.name)] || 'application/octet-stream';
  files.set('/' + relative(ROOT, full).split(sep).join('/'), {
    data, type,
    br: /^(text|image\/svg)/.test(type) ? brotliCompressSync(data) : null,
    etag: `"${createHash('sha256').update(data).digest('base64url').slice(0, 20)}"`,
  });
}

function handleStatic(req, res, path) {
  const file = files.get(path);
  if (!file) return send(res, 404, '<!doctype html><html lang="fr"><meta charset="utf-8"><title>Page introuvable</title><link rel="stylesheet" href="/styles.css"><main class="plain"><h1>Cette page n’existe pas.</h1><p><a href="/">Aller à l’accueil</a></p></main></html>');
  const headers = { ETag: file.etag, Vary: 'Accept-Encoding', 'Cache-Control': /^\/(fonts|img)\//.test(path) ? 'public, max-age=2592000' : 'no-cache' };
  if (req.headers['if-none-match'] === file.etag) return send(res, 304, undefined, file.type, headers);
  const br = file.br && /\bbr\b/.test(req.headers['accept-encoding'] || '');
  return send(res, 200, req.method === 'HEAD' ? undefined : br ? file.br : file.data, file.type, br ? { ...headers, 'Content-Encoding': 'br' } : headers);
}

export const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path === '/admin' || path.startsWith('/admin/')) return await handleAdmin(req, res, path);
    if (path === '/api/leads' && req.method === 'POST') return await handleLead(req, res);
    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, '', 'text/plain');
    if (path === '/' || path === '/index.html') return sendPage(req, res, renderHome());
    if (path === '/healthz') return send(res, 200, 'ok', 'text/plain');
    if (path === '/robots.txt') return send(res, 200, LIVE ? `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${SITE_URL}/sitemap.xml\n` : 'User-agent: *\nDisallow: /\n', 'text/plain');
    if (path === '/sitemap.xml') return send(res, 200, `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${SITE_URL}/</loc></url><url><loc>${SITE_URL}/confidentialite.html</loc></url></urlset>`, 'application/xml');
    return await handleStatic(req, res, path);
  } catch (err) {
    if (err instanceof URIError) err.status = 400;
    if (!err.status) console.error(err);
    if (!res.headersSent) json(res, err.status || 500, { error: err.status ? err.message : 'Erreur du serveur.' });
  }
});

server.listen(PORT, () => console.log(`XTRA BBF Premium (${LIVE ? 'live' : 'demo'}) on http://localhost:${PORT}`));
