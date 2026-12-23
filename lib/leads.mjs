import { DatabaseSync } from 'node:sqlite';

export const GOALS = {
  masse: 'Prendre de la masse',
  force: 'Gagner en force',
  forme: 'Retrouver la forme',
  endurance: 'Améliorer son endurance',
  collectif: 'Suivre des cours collectifs',
};
export const PLANS = { 1: '1 mois', 3: '3 mois', 6: '6 mois', 12: '12 mois', nsp: 'Pas encore décidé' };
export const STATUSES = { nouveau: 'Nouveau', contacte: 'Contacté', inscrit: 'Inscrit', perdu: 'Sans suite' };

const has = (o, k) => Object.hasOwn(o, k);

/** Returns an E.164 number, or null. Eight digits without a country code are read as Tunisian. */
export function normalizePhone(input) {
  const raw = String(input ?? '').replace(/[\s().-]/g, '').replace(/^00/, '+');
  if (/^[24579]\d{7}$/.test(raw)) return '+216' + raw;
  if (raw.startsWith('+216')) return /^\+216[24579]\d{7}$/.test(raw) ? raw : null;
  return /^\+[1-9]\d{7,14}$/.test(raw) ? raw : null;
}

export function parseLead(body) {
  const errors = {};
  const name = String(body.name ?? '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const phone = normalizePhone(body.phone);
  if (name.length < 2) errors.name = 'Indiquez votre prénom.';
  if (!phone) errors.phone = 'Vérifiez le numéro : 8 chiffres, ou +indicatif pour l’étranger.';
  if (!body.consent) errors.consent = 'Cochez la case pour que le club puisse vous écrire.';
  if (Object.keys(errors).length) return { errors };
  return { lead: { name, phone, goal: has(GOALS, body.goal) ? body.goal : '', plan: has(PLANS, body.plan) ? String(body.plan) : '' } };
}

export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`CREATE TABLE IF NOT EXISTS leads (
    id INTEGER PRIMARY KEY,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
    name TEXT NOT NULL,
    phone TEXT NOT NULL UNIQUE,
    goal TEXT NOT NULL DEFAULT '',
    plan TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'nouveau'
  ) STRICT`);
  const upsert = db.prepare(`INSERT INTO leads (name, phone, goal, plan) VALUES (?, ?, ?, ?)
    ON CONFLICT(phone) DO UPDATE SET name = excluded.name,
      goal = CASE excluded.goal WHEN '' THEN goal ELSE excluded.goal END,
      plan = CASE excluded.plan WHEN '' THEN plan ELSE excluded.plan END`);
  return {
    save: (l) => void upsert.run(l.name, l.phone, l.goal, l.plan),
    all: () => db.prepare('SELECT * FROM leads ORDER BY id DESC').all(),
    count: () => db.prepare('SELECT count(*) AS n FROM leads').get().n,
    setStatus: (id, status) => has(STATUSES, status) && db.prepare('UPDATE leads SET status = ? WHERE id = ?').run(status, id).changes === 1,
    remove: (id) => void db.prepare('DELETE FROM leads WHERE id = ?').run(id),
    close: () => db.close(),
  };
}

const cell = (v) => {
  const s = String(v ?? '');
  // A leading =, +, - or @ would run as a formula in Excel. Phone numbers are digits only after the +, so they are safe.
  const safe = /^[=+\-@\t\r]/.test(s) && !/^\+\d+$/.test(s) ? "'" + s : s;
  return `"${safe.replaceAll('"', '""')}"`;
};
export function toCsv(rows) {
  const head = ['Date', 'Nom', 'Téléphone', 'Objectif', 'Formule', 'Statut'];
  const lines = rows.map((r) => [r.created_at, r.name, r.phone, GOALS[r.goal], PLANS[r.plan], STATUSES[r.status]]);
  return '\uFEFF' + [head, ...lines].map((l) => l.map(cell).join(';')).join('\r\n');
}
