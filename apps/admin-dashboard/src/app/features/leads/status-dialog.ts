import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Lead, LeadStatus } from '../../core/models';
import { STATUS_LABELS } from '../../core/models/labels';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { applyProblem } from '../../shared/util/problem';
import { LeadsApi } from './leads.api';

export interface StatusData {
  lead: Lead;
  status: LeadStatus;
}

const TEXT: Record<LeadStatus, { help: string; action: string }> = {
  NEW: { help: 'Pourquoi revenir au début ?', action: 'Remettre en nouveau' },
  CONTACTED: { help: 'Ce qui s’est dit, ou le résultat de l’appel.', action: 'Marquer comme contacté' },
  INTERESTED: { help: 'Ce qui l’intéresse : objectif, durée, horaires.', action: 'Marquer comme intéressé' },
  VISIT_BOOKED: { help: 'Le jour et l’heure convenus. Pensez à programmer une relance.', action: 'Enregistrer la visite' },
  CONVERTED: { help: 'La formule choisie, par exemple.', action: 'Marquer comme inscrit' },
  LOST: { help: 'La raison aide à améliorer les prochaines offres.', action: 'Marquer comme perdu' },
};

@Component({
  selector: 'app-status-dialog',
  imports: [ReactiveFormsModule, Field, FieldControl],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2>{{ data.lead.fullName }} : {{ label }}</h2>
      @if (closing) {
        <p class="muted">Les relances encore prévues pour ce prospect seront annulées.</p>
      }
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
      <app-field label="Note" [optional]="true" [help]="text.help"><textarea appControl formControlName="note" rows="3" cdkFocusInitial></textarea></app-field>
      <div class="actions">
        <button type="button" class="btn btn-line" (click)="ref.close()">Annuler</button>
        <button type="submit" class="btn btn-primary" [attr.aria-disabled]="busy()">{{ text.action }}</button>
      </div>
    </form>
  `,
  styles: `
    .form {
      padding: 24px;
    }
    .actions {
      justify-content: flex-end;
    }
  `,
})
export class StatusDialog {
  protected readonly data = inject<StatusData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<Lead>>(DialogRef);
  private readonly api = inject(LeadsApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly label = STATUS_LABELS[this.data.status].toLowerCase();
  protected readonly text = TEXT[this.data.status];
  protected readonly closing = this.data.status === 'CONVERTED' || this.data.status === 'LOST';
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({ note: new FormControl('', { nonNullable: true, validators: Validators.maxLength(2000) }) });

  protected save() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    this.api.changeStatus(this.data.lead, this.data.status, this.form.getRawValue().note || null).subscribe({
      next: (lead) => this.ref.close(lead),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }
}
