import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizePhone, parseLead, openStore, toCsv } from '../lib/leads.mjs';

const valid = { name: 'Amine B.', phone: '20 123 456', goal: 'masse', plan: '12', consent: 'on' };

test('normalizes Tunisian numbers and keeps foreign ones', () => {
  assert.equal(normalizePhone('20 123 456'), '+21620123456');
  assert.equal(normalizePhone('+216 20-123-456'), '+21620123456');
  assert.equal(normalizePhone('0021620123456'), '+21620123456');
  assert.equal(normalizePhone('+33 6 12 34 56 78'), '+33612345678');
});

test('rejects numbers that cannot be reached', () => {
  for (const p of ['', '123', '10 123 456', 'abcdefgh', '+216 123', '+1234567890123456']) assert.equal(normalizePhone(p), null, p);
});

test('accepts a complete lead and drops unknown choices', () => {
  assert.deepEqual(parseLead(valid).lead, { name: 'Amine B.', phone: '+21620123456', goal: 'masse', plan: '12' });
  const { lead } = parseLead({ ...valid, goal: '<script>', plan: '99' });
  assert.equal(lead.goal, ''); assert.equal(lead.plan, '');
});

test('reports each missing field', () => {
  assert.deepEqual(Object.keys(parseLead({}).errors).sort(), ['consent', 'name', 'phone']);
});

test('the same phone number updates one lead instead of duplicating it', () => {
  const s = openStore(':memory:');
  s.save(parseLead(valid).lead);
  s.save(parseLead({ ...valid, plan: '6' }).lead);
  assert.equal(s.count(), 1);
  assert.equal(s.all()[0].plan, '6');
});

test('a second submission with an empty choice keeps the earlier answer', () => {
  const s = openStore(':memory:');
  s.save(parseLead(valid).lead);
  s.save(parseLead({ ...valid, plan: '' }).lead);
  assert.equal(s.all()[0].plan, '12');
});

test('status changes and deletion', () => {
  const s = openStore(':memory:');
  s.save(parseLead(valid).lead);
  const { id } = s.all()[0];
  assert.equal(s.setStatus(id, 'contacte'), true);
  assert.equal(s.setStatus(id, 'nope'), false);
  assert.equal(s.all()[0].status, 'contacte');
  s.remove(id);
  assert.equal(s.count(), 0);
});

test('CSV neutralizes spreadsheet formulas and escapes quotes', () => {
  const csv = toCsv([{ created_at: '2026-12-22', name: '=HYPERLINK("x")', phone: '+21620123456', goal: 'masse', plan: '12', status: 'nouveau' }]);
  assert.match(csv, /"'=HYPERLINK\(""x""\)"/);
});
