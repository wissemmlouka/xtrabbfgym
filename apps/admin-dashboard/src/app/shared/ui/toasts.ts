import { Component, inject, Injectable, signal } from '@angular/core';
import { toProblem } from '../util/problem';
import { Icon } from './icon';

interface Toast {
  id: number;
  text: string;
  failed: boolean;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private next = 0;
  readonly items = signal<Toast[]>([]);

  done(text: string) {
    this.add(text, false);
  }

  failed(error: unknown) {
    this.add(toProblem(error).message, true);
  }

  dismiss(id: number) {
    this.items.update((all) => all.filter((t) => t.id !== id));
  }

  private add(text: string, failed: boolean) {
    const id = ++this.next;
    this.items.update((all) => [...all.slice(-2), { id, text, failed }]);
    setTimeout(() => this.dismiss(id), failed ? 9000 : 4500);
  }
}

@Component({
  selector: 'app-toasts',
  imports: [Icon],
  template: `
    <div class="stack" role="status" aria-live="polite">
      @for (t of toasts.items(); track t.id) {
        <div class="toast" [class.failed]="t.failed">
          <app-icon [name]="t.failed ? 'alert' : 'check'" />
          <span>{{ t.text }}</span>
          <button type="button" (click)="toasts.dismiss(t.id)" aria-label="Fermer le message"><app-icon name="close" [size]="16" /></button>
        </div>
      }
    </div>
  `,
  styles: `
    .stack {
      position: fixed;
      inset-block-end: 20px;
      inset-inline: 0;
      z-index: 1100;
      display: grid;
      justify-items: center;
      gap: 8px;
      padding-inline: 16px;
      pointer-events: none;
    }
    .toast {
      display: flex;
      align-items: center;
      gap: 12px;
      max-width: 560px;
      padding: 10px 10px 10px 16px;
      background: var(--ink);
      color: var(--ivory);
      border-radius: var(--radius);
      box-shadow: var(--shadow);
      pointer-events: auto;
    }
    .toast app-icon:first-child {
      color: var(--gold);
    }
    .failed {
      background: var(--danger);
      color: #fff;
    }
    .failed app-icon:first-child {
      color: #fff;
    }
    button {
      display: grid;
      place-items: center;
      width: 32px;
      height: 32px;
      background: none;
      border: 0;
      color: inherit;
    }
    button:focus-visible {
      outline-color: currentColor;
    }
  `,
})
export class Toasts {
  protected readonly toasts = inject(ToastService);
}
