import { DatePipe } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import type { Bucket } from '../../core/models';

export interface TrendPoint {
  start: string;
  created: number;
  converted: number;
}

/** Largest axis value and step that give round, whole numbers in at most five lines. */
export function axis(max: number): { top: number; ticks: number[] } {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
  const step = steps.find((s) => max / s <= 4) ?? Math.ceil(max / 4);
  const top = Math.max(step, Math.ceil(max / step) * step);
  return { top, ticks: Array.from({ length: top / step + 1 }, (_, i) => i * step) };
}

/** Requests received and sign-ups per period: two columns on one scale, one readout per period. */
@Component({
  selector: 'app-trend-chart',
  imports: [DatePipe],
  template: `
    <div class="legend">
      <span><i class="one"></i>Demandes reçues</span>
      <span><i class="two"></i>Inscriptions</span>
      <button type="button" class="btn btn-quiet btn-small" [attr.aria-pressed]="asTable()" (click)="asTable.set(!asTable())">
        {{ asTable() ? 'Voir le graphique' : 'Voir le tableau' }}
      </button>
    </div>
    @if (asTable()) {
      <div class="table" tabindex="0" role="region" aria-label="Évolution, en tableau">
        <table>
          <thead>
            <tr><th scope="col">Période</th><th scope="col">Demandes reçues</th><th scope="col">Inscriptions</th></tr>
          </thead>
          <tbody>
            @for (p of points(); track p.start) {
              <tr><th scope="row">{{ prefix() }}{{ p.start | date: format() : 'UTC' }}</th><td>{{ p.created }}</td><td>{{ p.converted }}</td></tr>
            }
          </tbody>
        </table>
      </div>
    } @else {
      <div
        class="plot"
        tabindex="0"
        role="img"
        [attr.aria-label]="summary()"
        (pointerleave)="active.set(null)"
        (blur)="active.set(null)"
        (keydown.arrowleft)="move(-1); $event.preventDefault()"
        (keydown.arrowright)="move(1); $event.preventDefault()"
      >
        @for (t of scale().ticks; track t) {
          <div class="tick" [style.bottom.%]="(t / scale().top) * 100"><span class="num">{{ t }}</span></div>
        }
        <div class="slots">
          @for (p of points(); track p.start; let i = $index) {
            <div class="slot" [class.active]="active() === i" (pointerenter)="active.set(i)">
              <span class="one" [style.height.%]="(p.created / scale().top) * 100"></span>
              <span class="two" [style.height.%]="(p.converted / scale().top) * 100"></span>
            </div>
          }
        </div>
        @if (current(); as p) {
          <div class="tip" role="status" [style.left.%]="((active()! + 0.5) / points().length) * 100" [class.flip]="active()! > points().length / 2">
            <p>{{ prefix() }}{{ p.start | date: format() : 'UTC' }}</p>
            <p><i class="one"></i><b>{{ p.created }}</b> {{ p.created > 1 ? 'demandes' : 'demande' }}</p>
            <p><i class="two"></i><b>{{ p.converted }}</b> {{ p.converted > 1 ? 'inscriptions' : 'inscription' }}</p>
          </div>
        }
      </div>
      <div class="dates num" aria-hidden="true">
        @for (p of labels(); track p.start) {
          <span>{{ p.start | date: (bucket() === 'MONTH' ? 'MMM yyyy' : 'd MMM') : 'UTC' }}</span>
        }
      </div>
    }
  `,
  styles: `
    .legend {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px 18px;
      margin-block-end: 18px;
      font-size: 0.875rem;
      color: var(--text-2);
    }
    .legend span {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .legend i {
      width: 10px;
      height: 10px;
      border-radius: 2px;
    }
    .legend button {
      margin-inline-start: auto;
    }
    .one {
      background: var(--series-1);
    }
    .two {
      background: var(--series-2);
    }
    .plot {
      position: relative;
      height: 220px;
      margin-inline-start: 30px;
    }
    .tick {
      position: absolute;
      inset-inline: 0;
      border-block-end: 1px solid #ebebe9;
    }
    .tick span {
      position: absolute;
      inset-inline-end: calc(100% + 8px);
      translate: 0 -50%;
      color: var(--text-2);
      font-size: 0.8125rem;
    }
    .slots {
      position: absolute;
      inset: 0;
      display: flex;
    }
    .slot {
      flex: 1;
      display: flex;
      align-items: flex-end;
      justify-content: center;
      gap: 2px;
      min-width: 0;
      padding-inline: min(5px, 0.4%);
    }
    .slot.active {
      background: rgb(16 17 19 / 0.045);
    }
    .slot span {
      flex: 1;
      max-width: 22px;
      border-radius: 4px 4px 0 0;
    }
    .dates {
      display: flex;
      justify-content: space-between;
      margin: 8px 0 0 30px;
      color: var(--text-2);
      font-size: 0.8125rem;
    }
    .tip {
      position: absolute;
      inset-block-start: 0;
      z-index: 2;
      margin-inline-start: 16px;
      padding: 10px 14px;
      background: var(--ink);
      color: #c9c7c0;
      border-radius: var(--radius);
      font-size: 0.875rem;
      white-space: nowrap;
      pointer-events: none;
    }
    .tip.flip {
      translate: calc(-100% - 32px);
    }
    .tip p {
      display: flex;
      align-items: center;
      gap: 7px;
    }
    .tip b {
      color: #fff;
    }
    .tip i {
      width: 12px;
      height: 3px;
      border-radius: 2px;
    }
    .tip .two {
      background: #6aa5d8;
    }
    .tip .one {
      background: var(--gold);
    }
    .table {
      max-height: 250px;
      overflow: auto;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 7px 12px;
      text-align: end;
      border-block-end: 1px solid var(--line);
      font-weight: 400;
    }
    th:first-child {
      text-align: start;
    }
    thead th {
      position: sticky;
      inset-block-start: 0;
      background: var(--sunken);
      color: var(--text-2);
      font-size: 0.8125rem;
    }
  `,
})
export class TrendChart {
  readonly points = input.required<TrendPoint[]>();
  readonly bucket = input.required<Bucket>();

  protected readonly asTable = signal(false);
  protected readonly active = signal<number | null>(null);
  protected readonly current = computed(() => this.points()[this.active() ?? -1]);
  protected readonly scale = computed(() => axis(Math.max(0, ...this.points().map((p) => Math.max(p.created, p.converted)))));
  protected readonly format = computed(() => (this.bucket() === 'MONTH' ? 'MMMM yyyy' : 'd MMMM yyyy'));
  protected readonly prefix = computed(() => (this.bucket() === 'WEEK' ? 'Semaine du ' : ''));
  protected readonly labels = computed(() => {
    const p = this.points();
    if (p.length <= 5) return p;
    return [0, 0.25, 0.5, 0.75, 1].map((x) => p[Math.round(x * (p.length - 1))]);
  });
  protected readonly summary = computed(() => {
    const sum = (k: 'created' | 'converted') => this.points().reduce((n, p) => n + p[k], 0);
    return `Graphique : ${sum('created')} demandes et ${sum('converted')} inscriptions sur la période. Flèches gauche et droite pour lire chaque valeur.`;
  });

  protected move(step: number) {
    const last = this.points().length - 1;
    this.active.update((i) => (i === null ? (step > 0 ? 0 : last) : Math.min(last, Math.max(0, i + step))));
  }
}
