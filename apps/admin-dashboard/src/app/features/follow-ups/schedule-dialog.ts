import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { httpResource } from '@angular/common/http';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import type { FollowUp, UserOption } from '../../core/models';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { clubDay, fromLocalInput, toLocalInput } from '../../shared/util/dates';
import { applyProblem } from '../../shared/util/problem';
import { FollowUpsApi } from './follow-ups.api';

export interface ScheduleData {
  leadId: string;
  leadName: string;
  assignedUserId: string | null;
  /** Present when an existing follow-up is moved. */
  followUp?: FollowUp;
}

@Component({
  selector: 'app-schedule-dialog',
  imports: [ReactiveFormsModule, Field, FieldControl],
  template: `
    <form class="form pad" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2>{{ data.followUp ? 'Déplacer la relance' : 'Programmer une relance' }}</h2>
      <p class="muted">{{ data.leadName }}</p>
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
      <div class="actions" role="group" aria-label="Raccourcis de date">
        @for (s of shortcuts; track s.label) {
          <button type="button" class="btn btn-line btn-small" (click)="form.controls.scheduledAt.setValue(s.value)">{{ s.label }}</button>
        }
      </div>
      <app-field label="Date et heure"><input appControl type="datetime-local" formControlName="scheduledAt" step="900" /></app-field>
      @if (auth.can('LEADS_ASSIGN')) {
        <app-field label="Confiée à">
          <select appControl formControlName="assignedUserId">
            <option value="">{{ data.followUp ? 'Ne pas changer' : data.assignedUserId ? 'Responsable du prospect' : 'Moi' }}</option>
            @for (u of team.value(); track u.id) {
              <option [value]="u.id">{{ u.fullName }}</option>
            }
          </select>
        </app-field>
      }
      <app-field label="À se rappeler" [optional]="true"><textarea appControl formControlName="note" rows="3"></textarea></app-field>
      <div class="actions end">
        <button type="button" class="btn btn-line" (click)="ref.close()">Annuler</button>
        <button type="submit" class="btn btn-primary" [attr.aria-disabled]="busy()">{{ data.followUp ? 'Déplacer' : 'Programmer' }}</button>
      </div>
    </form>
  `,
  styles: `
    .form {
      padding: 24px;
    }
    .form > .muted {
      margin-block-start: -12px;
    }
    .end {
      justify-content: flex-end;
    }
  `,
})
export class ScheduleDialog {
  protected readonly data = inject<ScheduleData>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<FollowUp>>(DialogRef);
  protected readonly auth = inject(AuthService);
  private readonly api = inject(FollowUpsApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly shortcuts = [
    { label: 'Demain, 10 h', value: `${clubDay(1)}T10:00` },
    { label: 'Dans 3 jours', value: `${clubDay(3)}T10:00` },
    { label: 'Dans une semaine', value: `${clubDay(7)}T10:00` },
  ];
  protected readonly team = httpResource<UserOption[]>(() => (this.auth.can('LEADS_ASSIGN') ? '/api/admin/users/assignable' : undefined), {
    defaultValue: [],
  });
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    scheduledAt: new FormControl(this.data.followUp ? toLocalInput(this.data.followUp.scheduledAt) : '', { nonNullable: true, validators: Validators.required }),
    assignedUserId: new FormControl('', { nonNullable: true }),
    note: new FormControl(this.data.followUp?.note ?? '', { nonNullable: true, validators: Validators.maxLength(1000) }),
  });

  protected save() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    const v = this.form.getRawValue();
    const input = { scheduledAt: fromLocalInput(v.scheduledAt), note: v.note, ...(v.assignedUserId && { assignedUserId: v.assignedUserId }) };
    const request: Observable<FollowUp> = this.data.followUp
      ? this.api.update(this.data.followUp.id, input)
      : this.api.schedule({ leadId: this.data.leadId, ...input });
    request.subscribe({
      next: (f) => this.ref.close(f),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }
}
