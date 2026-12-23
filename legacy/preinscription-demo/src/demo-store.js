// Static demo (GitHub Pages has no server): preregistrations stay in this browser and are never sent anywhere.
import { parseLead } from '../lib/lead.mjs';

const KEY = 'xtra-demo-leads';
export const SPOTS = 100;
let memory = []; // used when the browser blocks storage
export const all = () => { try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch { return memory; } };
export const write = (rows) => { memory = rows; try { localStorage.setItem(KEY, JSON.stringify(rows)); } catch { /* private browsing */ } };
export const spotsLeft = () => Math.max(0, SPOTS - all().length);

/** Answers like fetch('/api/leads') does, so the form code is the same in both versions. */
export function submit(body) {
  const { lead, errors } = parseLead(body);
  if (errors) return { ok: false, status: 422, json: () => ({ errors }) };
  const rows = all();
  const known = rows.find((r) => r.phone === lead.phone);
  if (known) Object.assign(known, { name: lead.name, goal: lead.goal || known.goal, plan: lead.plan || known.plan });
  else rows.unshift({ ...lead, id: Date.now(), created_at: new Date().toISOString(), status: 'nouveau' });
  write(rows);
  return { ok: true, status: 200, json: () => ({ ok: true, phone: lead.phone, spots: spotsLeft() }) };
}
