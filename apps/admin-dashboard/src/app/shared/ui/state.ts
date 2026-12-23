import { Component, computed, input, output } from '@angular/core';
import { toProblem } from '../util/problem';
import { Icon, IconName } from './icon';

/** Nothing to show, and what to do about it. */
@Component({
  selector: 'app-empty',
  imports: [Icon],
  template: `
    <app-icon [name]="icon()" [size]="28" />
    <p class="title">{{ heading() }}</p>
    @if (text()) {
      <p class="muted">{{ text() }}</p>
    }
    <ng-content />
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 6px;
      padding: 48px 24px;
      text-align: center;
    }
    app-icon {
      color: var(--gold);
      margin-block-end: 6px;
    }
    .title {
      font-weight: 600;
      font-size: 1rem;
    }
    p {
      max-width: 52ch;
    }
    :host ::ng-deep .btn {
      margin-block-start: 12px;
    }
  `,
})
export class Empty {
  readonly heading = input.required<string>();
  readonly text = input<string>();
  readonly icon = input<IconName>('search');
}

@Component({
  selector: 'app-load-error',
  imports: [Icon],
  template: `
    <app-icon name="alert" [size]="28" />
    <p>{{ message() }}</p>
    <button type="button" class="btn btn-line" (click)="retry.emit()">Réessayer</button>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: center;
      gap: 12px;
      padding: 48px 24px;
      text-align: center;
    }
    app-icon {
      color: var(--danger);
    }
  `,
  host: { role: 'alert' },
})
export class LoadError {
  readonly error = input<unknown>();
  readonly retry = output<void>();
  protected readonly message = computed(() => toProblem(this.error()).message);
}
