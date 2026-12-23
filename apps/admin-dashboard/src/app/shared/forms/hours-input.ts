import { Component, forwardRef, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Icon } from '../ui/icon';

interface Line {
  days: number[];
  opens: string;
  closes: string;
}
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const DAY_NAMES = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];

/** Opening hours as lines of days sharing the same times. The value is the JSON the API stores. */
@Component({
  selector: 'app-hours-input',
  imports: [Icon],
  template: `
    @for (line of lines(); track $index; let i = $index) {
      <div class="line" role="group" [attr.aria-label]="'Horaires, ligne ' + (i + 1)">
        <div class="days">
          @for (d of days; track d; let n = $index) {
            <button type="button" [attr.aria-pressed]="line.days.includes(n + 1)" [title]="names[n]" (click)="toggle(i, n + 1)">{{ d }}</button>
          }
        </div>
        <label><span class="sr">Ouverture</span><input class="control" type="time" [value]="line.opens" (change)="time(i, 'opens', $event)" /></label>
        <span aria-hidden="true">à</span>
        <label><span class="sr">Fermeture</span><input class="control" type="time" [value]="line.closes" (change)="time(i, 'closes', $event)" /></label>
        <button type="button" class="icon-btn" (click)="remove(i)" aria-label="Retirer cette ligne"><app-icon name="trash" [size]="18" /></button>
      </div>
    }
    <button type="button" class="btn btn-line btn-small" (click)="add()"><app-icon name="plus" [size]="16" />Ajouter une ligne</button>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: start;
      gap: 10px;
    }
    .line {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
    }
    .days {
      display: flex;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius);
      overflow: hidden;
    }
    .days button {
      min-height: 38px;
      padding: 0 9px;
      border: 0;
      background: var(--surface);
      font-size: 0.875rem;
    }
    .days button + button {
      border-inline-start: 1px solid var(--line);
    }
    .days button[aria-pressed='true'] {
      background: var(--ink);
      color: var(--ivory);
    }
    .days button:focus-visible {
      outline-offset: -3px;
    }
    .control {
      width: 124px;
    }
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => HoursInput), multi: true }],
})
export class HoursInput implements ControlValueAccessor {
  protected readonly days = DAYS;
  protected readonly names = DAY_NAMES;
  protected readonly lines = signal<Line[]>([]);
  private changed: (v: string | null) => void = () => {};

  writeValue(v: string | null) {
    try {
      this.lines.set(v ? JSON.parse(v) : []);
    } catch {
      this.lines.set([]);
    }
  }
  registerOnChange(fn: (v: string | null) => void) {
    this.changed = fn;
  }
  registerOnTouched() {}

  protected add() {
    this.save([...this.lines(), { days: [], opens: '', closes: '' }]);
  }
  protected remove(i: number) {
    this.save(this.lines().filter((_, k) => k !== i));
  }
  protected toggle(i: number, day: number) {
    this.edit(i, (l) => ({ ...l, days: l.days.includes(day) ? l.days.filter((d) => d !== day) : [...l.days, day].sort() }));
  }
  protected time(i: number, key: 'opens' | 'closes', e: Event) {
    this.edit(i, (l) => ({ ...l, [key]: (e.target as HTMLInputElement).value }));
  }
  private edit(i: number, change: (l: Line) => Line) {
    this.save(this.lines().map((l, k) => (k === i ? change(l) : l)));
  }
  private save(lines: Line[]) {
    this.lines.set(lines);
    this.changed(lines.length ? JSON.stringify(lines) : null);
  }
}
