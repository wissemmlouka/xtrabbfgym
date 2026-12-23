import { HttpErrorResponse } from '@angular/common/http';
import { FormControl, FormGroup } from '@angular/forms';
import { slug } from '../features/campaigns/campaign-dialog';
import { axis } from './charts/trend-chart';
import { clubDay, fromLocalInput, toLocalInput } from './util/dates';
import { applyProblem } from './util/problem';
import { query } from './util/query';

describe('club time', () => {
  it('reads and writes date inputs in Tunis time wherever the browser is', () => {
    expect(fromLocalInput('2026-07-01T10:00')).toBe('2026-07-01T09:00:00.000Z');
    expect(toLocalInput('2026-07-01T09:00:00Z')).toBe('2026-07-01T10:00');
  });

  it('changes day at midnight in Tunis', () => {
    expect(clubDay(0, Date.parse('2026-12-23T23:30:00Z'))).toBe('2026-12-24');
    expect(clubDay(-1, Date.parse('2026-12-23T12:00:00Z'))).toBe('2026-12-22');
  });
});

describe('chart axis', () => {
  it.each([
    [0, 1, 2],
    [2, 2, 3],
    [7, 8, 5],
    [37, 40, 5],
    [900, 1000, 5],
  ])('for a maximum of %i goes up to %i in %i lines', (max, top, lines) => {
    expect(axis(max).top).toBe(top);
    expect(axis(max).ticks).toHaveLength(lines);
  });
});

describe('API problems', () => {
  const error = (body: object) => new HttpErrorResponse({ status: 400, error: body });

  it('go next to their field, or above the form when no field matches', () => {
    const form = new FormGroup({ email: new FormControl('x') });
    expect(applyProblem(form, error({ detail: 'Invalide', errors: { email: 'Déjà utilisée.' } }))).toBe('');
    expect(form.controls.email.getError('server')).toBe('Déjà utilisée.');
    expect(applyProblem(form, error({ detail: 'Refusé.' }))).toBe('Refusé.');
  });
});

it('leaves empty filters out of the query', () => {
  expect(query({ q: '', status: undefined, page: 0, unassigned: false, tags: ['a', 'b'] }).toString()).toBe('page=0&tags=a&tags=b');
});

it('derives a campaign identifier from its name', () => {
  expect(slug('  Été à La Marsa : n°1 ')).toBe('ete-a-la-marsa-n-1');
});
