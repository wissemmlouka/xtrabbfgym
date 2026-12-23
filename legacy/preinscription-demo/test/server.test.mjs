import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const base = 'http://localhost:4199';
const auth = { Authorization: 'Basic ' + Buffer.from('club:secret-test').toString('base64') };
const lead = { name: 'Sarra <b>', phone: '22 333 444', goal: 'forme', plan: '3', consent: 'on' };
const post = (body) => fetch(base + '/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
let dir, child;

before(async () => {
  dir = await mkdtemp(join(tmpdir(), 'xtra-'));
  child = spawn(process.execPath, ['server.mjs'], { stdio: 'ignore', env: { ...process.env, PORT: '4199', DB_FILE: join(dir, 'leads.db'), ADMIN_PASSWORD: 'secret-test', FOUNDER_SPOTS: '100', SITE_MODE: 'live', SITE_URL: 'https://example.test' } });
  for (let i = 0; i < 50; i++) {
    try { if ((await fetch(base + '/healthz')).ok) return; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  throw new Error('server did not start');
});
after(async () => { const gone = new Promise((r) => child.once('exit', r)); child.kill(); await gone; await rm(dir, { recursive: true, force: true }); });

test('live mode is indexable and uses the public address everywhere', async () => {
  const html = await (await fetch(base + '/')).text();
  assert.match(html, /content="index, follow/);
  assert.match(html, /og:image" content="https:\/\/example\.test\/img\/partage\.jpg/);
  assert.doesNotMatch(html, /localhost|\{\{/);
  assert.match(await (await fetch(base + '/robots.txt')).text(), /Allow: \//);
  assert.equal((await fetch(base + '/img/partage.jpg')).status, 200);
});

test('a preregistration is stored and the same person takes one place only', async () => {
  assert.equal((await (await post(lead)).json()).spots, 99);
  assert.equal((await (await post(lead)).json()).spots, 99);
});

test('invalid leads and bots are not stored', async () => {
  assert.equal((await post({ ...lead, phone: '12' })).status, 422);
  assert.equal((await post({ ...lead, phone: '55 111 222', website: 'spam' })).status, 200);
  assert.equal((await (await post(lead)).json()).spots, 99);
});

test('the form works without JavaScript', async () => {
  const res = await fetch(base + '/api/leads', { method: 'POST', body: new URLSearchParams(lead) });
  assert.match(await res.text(), /préinscription est enregistrée/);
});

test('the dashboard needs the password, escapes names and refuses cross-site posts', async () => {
  assert.equal((await fetch(base + '/admin')).status, 401);
  assert.equal((await fetch(base + '/admin', { headers: { Authorization: 'Basic ' + btoa('x:wrong') } })).status, 401);
  const html = await (await fetch(base + '/admin', { headers: auth })).text();
  assert.match(html, /Sarra &#60;b&#62;/);
  const change = async (headers) => (await fetch(base + '/admin/lead', { method: 'POST', redirect: 'manual', headers: { ...auth, ...headers }, body: new URLSearchParams({ id: '1', status: 'contacte' }) })).status;
  assert.equal(await change({ Origin: 'http://evil.test' }), 403);
  assert.equal(await change({}), 403);
  assert.equal(await change({ Origin: base }), 303);
});

test('files outside dist are not served', async () => {
  for (const p of ['/%2e%2e/server.mjs', '/..%5cserver.mjs', '/data/leads.db']) assert.equal((await fetch(base + p)).status, 404, p);
});
