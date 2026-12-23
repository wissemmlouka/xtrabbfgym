import { DatabaseSync } from 'node:sqlite';
import { STATUSES, has } from './lead.mjs';

export * from './lead.mjs';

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
