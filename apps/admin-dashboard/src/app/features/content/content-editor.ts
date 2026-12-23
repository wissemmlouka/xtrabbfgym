import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { HttpClient } from '@angular/common/http';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import type { ContentItem } from '../../core/models';
import { Field, FieldControl } from '../../shared/forms/field';
import { ImageInput } from '../../shared/forms/image-input';
import { readyToSend } from '../../shared/forms/submit';
import { Dialogs } from '../../shared/ui/dialogs';
import { Icon } from '../../shared/ui/icon';
import { applyProblem } from '../../shared/util/problem';
import { ContentApi } from './content.api';
import type { ContentModule, FieldConfig, Option } from './modules';

export interface EditorData {
  module: ContentModule;
  api: ContentApi;
  item?: ContentItem;
}

/** One reactive form for the seven content modules, built from their field descriptions. */
@Component({
  selector: 'app-content-editor',
  imports: [ReactiveFormsModule, Field, FieldControl, ImageInput, Icon],
  template: `
    <form [formGroup]="form" (ngSubmit)="save()" novalidate>
      <header>
        <h2>{{ data.item ? data.module.title(data.item) : data.module.add }}</h2>
        <button type="button" class="icon-btn" (click)="cancel()" aria-label="Fermer"><app-icon name="close" /></button>
      </header>
      <div class="form body">
        @if (error()) {
          <p class="form-error" role="alert">{{ error() }}</p>
        }
        @if (data.item?.published) {
          <p class="live">Cet élément est en ligne : vos changements seront visibles sur le site en une minute environ.</p>
        }
        @for (f of data.module.fields; track f.key) {
          @switch (f.type) {
            @case ('check') {
              <div>
                <label class="check"><input type="checkbox" [formControlName]="f.key" />{{ f.label }}</label>
                @if (f.help) {
                  <p class="hint">{{ f.help }}</p>
                }
              </div>
            }
            @case ('choices') {
              <fieldset>
                <legend>{{ f.label }}</legend>
                @for (o of f.options; track o.value) {
                  <label class="check"><input type="checkbox" [checked]="has(f.key, o.value)" (change)="toggle(f.key, o.value)" />{{ o.label }}</label>
                }
              </fieldset>
            }
            @case ('image') {
              <div class="group">
                <p class="label">{{ f.label }}</p>
                <app-image-input [formControlName]="f.key" [label]="f.label" />
                @if (form.controls[f.key].getError('server'); as message) {
                  <p class="wrong">{{ message }}</p>
                }
              </div>
            }
            @default {
              <app-field [label]="f.label" [help]="f.help" [optional]="!f.required">
                @switch (f.type) {
                  @case ('select') {
                    <select appControl [formControlName]="f.key">
                      @if (!f.required || f.from) {
                        <option [ngValue]="null">{{ f.required ? 'Choisir' : 'Aucun' }}</option>
                      }
                      @for (o of f.options ?? remote()[f.key]; track o.value) {
                        <option [ngValue]="o.value">{{ o.label }}</option>
                      }
                    </select>
                  }
                  @case ('textarea') {
                    <textarea appControl rows="5" [formControlName]="f.key"></textarea>
                  }
                  @case ('lines') {
                    <textarea appControl rows="4" [formControlName]="f.key"></textarea>
                  }
                  @case ('number') {
                    <input appControl type="number" class="short" [formControlName]="f.key" [step]="f.step ?? 1" />
                  }
                  @case ('time') {
                    <input appControl type="time" class="short" [formControlName]="f.key" />
                  }
                  @default {
                    <input appControl type="text" [formControlName]="f.key" />
                  }
                }
              </app-field>
            }
          }
        }
      </div>
      <footer>
        <button type="button" class="btn btn-line" (click)="cancel()">Annuler</button>
        <button type="submit" class="btn btn-primary" [attr.aria-disabled]="busy()">{{ busy() ? 'Enregistrement…' : 'Enregistrer' }}</button>
      </footer>
    </form>
  `,
  styles: `
    form {
      display: grid;
      grid-template-rows: auto 1fr auto;
      min-height: 100dvh;
    }
    header,
    footer {
      position: sticky;
      z-index: 1;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 16px 24px;
      background: var(--surface);
    }
    header {
      inset-block-start: 0;
      justify-content: space-between;
      border-block-end: 1px solid var(--line);
    }
    footer {
      inset-block-end: 0;
      justify-content: flex-end;
      border-block-start: 1px solid var(--line);
    }
    .body {
      align-content: start;
      gap: 22px;
      padding: 24px;
    }
    .short {
      max-width: 160px;
    }
    .label,
    legend,
    .check {
      font-weight: 560;
    }
    fieldset {
      display: grid;
      gap: 8px;
      margin: 0;
      padding: 0;
      border: 0;
    }
    legend {
      padding: 0;
      margin-block-end: 8px;
    }
    fieldset .check {
      font-weight: 400;
    }
    .group {
      display: grid;
      gap: 8px;
    }
    .hint {
      margin: 4px 0 0 28px;
      color: var(--text-2);
      font-size: 0.875rem;
    }
    .live {
      padding: 10px 14px;
      border-radius: var(--radius);
      background: var(--gold-soft);
      color: #5d4620;
    }
    .wrong {
      color: var(--danger);
      font-size: 0.875rem;
    }
  `,
})
export class ContentEditor {
  protected readonly data = inject<EditorData>(DIALOG_DATA);
  private readonly ref = inject<DialogRef<ContentItem>>(DialogRef);
  private readonly dialogs = inject(Dialogs);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly remote = signal<Record<string, Option[]>>({});
  protected readonly form: FormGroup<Record<string, FormControl>> = new FormGroup(
    Object.fromEntries(this.data.module.fields.map((f) => [f.key, new FormControl(this.initial(f), validators(f))])),
  );

  constructor() {
    const http = inject(HttpClient);
    for (const f of this.data.module.fields) {
      const from = f.from;
      if (!from) continue;
      http.get<ContentItem[]>(`/api/admin/content/${from.module}`).subscribe({
        next: (items) => this.remote.update((r) => ({ ...r, [f.key]: items.map((i) => ({ value: i.id, label: String(i[from.label]) })) })),
        error: (e) => this.error.set(applyProblem(this.form, e)),
      });
    }
  }

  protected has = (key: string, value: Option['value']) => (this.form.controls[key].value as unknown[]).includes(value);

  protected toggle(key: string, value: Option['value']) {
    const now = this.form.controls[key].value as unknown[];
    this.form.controls[key].setValue(now.includes(value) ? now.filter((v) => v !== value) : [...now, value]);
    this.form.markAsDirty();
  }

  protected async cancel() {
    const ok =
      !this.form.dirty ||
      (await this.dialogs.confirm({ title: 'Abandonner les modifications ?', text: 'Ce que vous venez de saisir sera perdu.', action: 'Abandonner', danger: true }));
    if (ok) this.ref.close();
  }

  protected save() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    const input = Object.fromEntries(this.data.module.fields.map((f) => [f.key, output(f, this.form.controls[f.key].value)]));
    const { api, item } = this.data;
    (item ? api.update(item.id, input) : api.create(input)).subscribe({
      next: (saved) => this.ref.close(saved),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }

  private initial(f: FieldConfig): unknown {
    const v = this.data.item ? this.data.item[f.key] : f.initial;
    if (f.type === 'lines') return ((v as string[]) ?? []).join('\n');
    if (f.type === 'choices') return v ?? [];
    if (f.type === 'check') return v ?? false;
    if (f.type === 'time') return v ? String(v).slice(0, 5) : '';
    return v ?? (f.type === 'text' || f.type === 'textarea' ? '' : null);
  }
}

function validators(f: FieldConfig): ValidatorFn[] {
  const all: ValidatorFn[] = [];
  if (f.required) all.push(Validators.required);
  if (f.max) all.push(Validators.maxLength(f.max));
  if (f.min !== undefined) all.push(Validators.min(f.min));
  return all;
}

function output(f: FieldConfig, value: unknown): unknown {
  if (f.type === 'lines') return String(value).split('\n').map((l) => l.trim()).filter(Boolean);
  if (typeof value === 'string') return value.trim() || null;
  return value;
}
