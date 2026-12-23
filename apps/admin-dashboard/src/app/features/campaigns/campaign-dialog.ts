import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Campaign } from '../../core/models';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { applyProblem } from '../../shared/util/problem';
import { CampaignsApi } from './campaigns.api';

/** "Ouverture La Marsa" → "ouverture-la-marsa" */
export const slug = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const SLUG = Validators.pattern(/^[a-z0-9][a-z0-9_.-]*$/);
const required = (value: string, ...more: any[]) => new FormControl(value, { nonNullable: true, validators: [Validators.required, ...more] });

@Component({
  selector: 'app-campaign-dialog',
  imports: [ReactiveFormsModule, Field, FieldControl],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2>{{ data ? 'Modifier la campagne' : 'Nouvelle campagne' }}</h2>
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
      <app-field label="Nom"><input appControl formControlName="name" (input)="suggest()" /></app-field>
      <div class="pair">
        <app-field label="Source" help="Où le lien est publié.">
          <input appControl formControlName="source" list="sources" autocapitalize="off" />
        </app-field>
        <app-field label="Support" help="Le type de publication.">
          <input appControl formControlName="medium" list="mediums" autocapitalize="off" />
        </app-field>
      </div>
      <datalist id="sources"><option value="instagram"></option><option value="facebook"></option><option value="google"></option><option value="tiktok"></option><option value="whatsapp"></option></datalist>
      <datalist id="mediums"><option value="paid_social"></option><option value="social"></option><option value="cpc"></option><option value="story"></option><option value="qr"></option><option value="email"></option></datalist>
      <app-field label="Identifiant" [help]="data ? 'Attention : les liens déjà publiés avec l’ancien identifiant ne seront plus reconnus.' : 'Repris dans le lien de suivi.'">
        <input appControl formControlName="identifier" (input)="edited = true" autocapitalize="off" />
      </app-field>
      <div class="pair">
        <app-field label="Début" [optional]="true"><input appControl type="date" formControlName="startDate" /></app-field>
        <app-field label="Fin" [optional]="true"><input appControl type="date" formControlName="endDate" /></app-field>
      </div>
      <label class="check"><input type="checkbox" formControlName="active" />Campagne en cours</label>
      <div class="actions">
        <button type="button" class="btn btn-line" (click)="ref.close()">Annuler</button>
        <button type="submit" class="btn btn-primary" [attr.aria-disabled]="busy()">Enregistrer</button>
      </div>
    </form>
  `,
  styles: `
    .form {
      padding: 24px;
    }
    .pair {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 16px;
    }
    .actions {
      justify-content: flex-end;
    }
  `,
})
export class CampaignDialog {
  protected readonly data = inject<Campaign | undefined>(DIALOG_DATA, { optional: true });
  protected readonly ref = inject<DialogRef<Campaign>>(DialogRef);
  private readonly api = inject(CampaignsApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected edited = !!this.data;
  protected readonly form = new FormGroup({
    name: required(this.data?.name ?? '', Validators.maxLength(120)),
    source: required(this.data?.source ?? '', SLUG),
    medium: required(this.data?.medium ?? '', SLUG),
    identifier: required(this.data?.identifier ?? '', SLUG),
    startDate: new FormControl(this.data?.startDate ?? null),
    endDate: new FormControl(this.data?.endDate ?? null),
    active: new FormControl(this.data?.active ?? true, { nonNullable: true }),
  });

  protected suggest() {
    if (!this.edited) this.form.controls.identifier.setValue(slug(this.form.controls.name.value));
  }

  protected save() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    const input = { ...v, startDate: v.startDate || null, endDate: v.endDate || null };
    (this.data ? this.api.update(this.data.id, input) : this.api.create(input)).subscribe({
      next: (c) => this.ref.close(c),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }
}
