import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, contentChildren, Directive, inject, input, output, TemplateRef } from '@angular/core';
import { Icon } from './icon';
import { LoadError } from './state';

export interface Column {
  key: string;
  label: string;
  /** Sortable columns send their key to the API. */
  sortable?: boolean;
  align?: 'end';
  width?: string;
  /** Hidden below this container width in pixels: the least useful columns go first on a tablet. */
  from?: 760 | 960 | 1160;
}
export interface Sort {
  key: string;
  direction: 'asc' | 'desc';
}

/** <ng-template appCell="status" let-row>…</ng-template> draws one column of a DataTable. */
@Directive({ selector: 'ng-template[appCell]' })
export class Cell {
  readonly appCell = input.required<string>();
  readonly template = inject<TemplateRef<{ $implicit: any }>>(TemplateRef); // the row type is only known to the caller
}

/**
 * Compact table shared by every list. It draws; the page owns the data: sorting and paging are sent out as events.
 * Put the empty state between its tags.
 */
@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet, Icon, LoadError],
  template: `
    @if (error()) {
      <app-load-error [error]="error()" (retry)="retry.emit()" />
    } @else if (rows()?.length === 0 && !loading()) {
      <ng-content />
    } @else {
      <div class="scroll" [class.stale]="loading() && rows()">
        <table [attr.aria-busy]="loading()">
          <caption class="sr">{{ caption() }}</caption>
          <thead>
            <tr>
              @for (c of columns(); track c.key) {
                <th scope="col" [class.end]="c.align" [class]="hide(c)" [style.width]="c.width" [attr.aria-sort]="ariaSort(c)">
                  @if (c.sortable) {
                    <button type="button" (click)="toggle(c)">
                      {{ c.label }}
                      @if (sort()?.key === c.key) {
                        <app-icon [name]="sort()!.direction === 'asc' ? 'up' : 'down'" [size]="13" />
                      }
                    </button>
                  } @else {
                    {{ c.label }}
                  }
                </th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of rows(); track row.id) {
              <tr>
                @for (c of columns(); track c.key) {
                  <td [class.end]="c.align" [class]="hide(c)">
                    @if (cells().get(c.key); as cell) {
                      <ng-container *ngTemplateOutlet="cell; context: { $implicit: row }" />
                    } @else {
                      {{ row[c.key] ?? '' }}
                    }
                  </td>
                }
              </tr>
            } @empty {
              @for (n of placeholder; track n) {
                <tr aria-hidden="true">
                  @for (c of columns(); track c.key) {
                    <td [class]="hide(c)"><span class="skeleton" [style.width.%]="45 + ((n * 17 + $index * 29) % 45)"></span></td>
                  }
                </tr>
              }
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    :host {
      display: block;
      container-type: inline-size;
    }
    .scroll {
      overflow-x: auto;
    }
    .stale {
      opacity: 0.55;
      transition: opacity 0.15s 0.15s;
    }
    table {
      width: 100%;
      border-collapse: collapse;
    }
    th,
    td {
      padding: 10px 12px;
      text-align: start;
      vertical-align: middle;
      border-block-end: 1px solid var(--line);
    }
    th:first-child,
    td:first-child {
      padding-inline-start: 20px;
    }
    th:last-child,
    td:last-child {
      padding-inline-end: 20px;
    }
    tr:last-child td {
      border-block-end: 0;
    }
    th {
      padding-block: 8px;
      background: var(--sunken);
      color: var(--text-2);
      font-size: 0.8125rem;
      font-weight: 560;
      white-space: nowrap;
    }
    th button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      margin: -6px;
      padding: 6px;
      border: 0;
      background: none;
      font-weight: 560;
    }
    th button:hover {
      color: var(--text);
    }
    [aria-sort] {
      color: var(--text);
    }
    tbody tr:hover {
      background: #fafaf9;
    }
    .end {
      text-align: end;
    }
    @container (max-width: 1159px) {
      .from-1160 {
        display: none;
      }
    }
    @container (max-width: 959px) {
      .from-960 {
        display: none;
      }
    }
    @container (max-width: 759px) {
      .from-760 {
        display: none;
      }
    }
  `,
})
export class DataTable<T extends { id: string }> {
  readonly caption = input.required<string>();
  readonly columns = input.required<Column[]>();
  readonly rows = input<T[] & Record<string, any>[]>();
  readonly loading = input(false);
  readonly error = input<unknown>();
  readonly sort = input<Sort>();
  readonly sortChange = output<Sort>();
  readonly retry = output<void>();

  private readonly templates = contentChildren(Cell);
  protected readonly cells = computed(() => new Map(this.templates().map((c) => [c.appCell(), c.template])));
  protected readonly placeholder = [1, 2, 3, 4, 5, 6];

  protected hide = (c: Column) => (c.from ? `from-${c.from}` : '');

  protected ariaSort(c: Column) {
    const s = this.sort();
    return s?.key === c.key ? (s.direction === 'asc' ? 'ascending' : 'descending') : null;
  }

  protected toggle(c: Column) {
    const s = this.sort();
    this.sortChange.emit({ key: c.key, direction: s?.key === c.key && s.direction === 'asc' ? 'desc' : 'asc' });
  }
}
