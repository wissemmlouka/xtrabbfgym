import { DecimalPipe } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { Icon } from './icon';

@Component({
  selector: 'app-paginator',
  imports: [DecimalPipe, Icon],
  template: `
    <p class="muted num" aria-live="polite">{{ first() | number }} à {{ last() | number }} sur {{ total() | number }}</p>
    <div>
      <button type="button" class="icon-btn" [disabled]="page() === 0" (click)="pageChange.emit(page() - 1)" aria-label="Page précédente">
        <app-icon name="left" [size]="18" />
      </button>
      <button type="button" class="icon-btn" [disabled]="last() >= total()" (click)="pageChange.emit(page() + 1)" aria-label="Page suivante">
        <app-icon name="right" [size]="18" />
      </button>
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 8px 14px 8px 20px;
      border-block-start: 1px solid var(--line);
    }
  `,
})
export class Paginator {
  readonly page = input.required<number>();
  readonly size = input.required<number>();
  readonly total = input.required<number>();
  readonly pageChange = output<number>();
  protected readonly first = computed(() => (this.total() ? this.page() * this.size() + 1 : 0));
  protected readonly last = computed(() => Math.min(this.total(), (this.page() + 1) * this.size()));
}
