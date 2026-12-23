import { Component, input } from '@angular/core';
import type { LeadStatus } from '../../core/models';
import { STATUS_LABELS } from '../../core/models/labels';

@Component({
  selector: 'app-status',
  template: `<span [attr.data-s]="status()">{{ labels[status()] }}</span>`,
  styles: `
    span {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      padding: 3px 9px 3px 8px;
      border-radius: 4px;
      background: #ececea;
      color: #3f4044;
      font-size: 0.8125rem;
      font-weight: 600;
      white-space: nowrap;
    }
    span::before {
      content: '';
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }
    [data-s='NEW'] {
      background: var(--ink);
      color: var(--ivory);
    }
    [data-s='NEW']::before {
      background: var(--gold);
    }
    [data-s='CONTACTED'] {
      background: #e4edf5;
      color: #1f527d;
    }
    [data-s='INTERESTED'] {
      background: var(--warning-soft);
      color: var(--warning);
    }
    [data-s='VISIT_BOOKED'] {
      background: var(--gold-soft);
      color: var(--gold-text);
    }
    [data-s='VISIT_BOOKED']::before {
      border-radius: 1px;
    }
    [data-s='CONVERTED'] {
      background: var(--success-soft);
      color: var(--success);
    }
  `,
})
export class StatusBadge {
  readonly status = input.required<LeadStatus>();
  protected readonly labels = STATUS_LABELS;
}
