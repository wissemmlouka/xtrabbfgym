import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { TeamMember } from '../../core/models';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { applyProblem } from '../../shared/util/problem';
import { UsersApi } from './users.api';

@Component({
  selector: 'app-password-dialog',
  imports: [ReactiveFormsModule, Field, FieldControl],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2>Nouveau mot de passe provisoire</h2>
      <p class="muted">{{ data.fullName }} sera déconnecté de tous ses appareils et choisira son propre mot de passe à la prochaine connexion.</p>
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
      <app-field label="Mot de passe provisoire" help="12 caractères au minimum. Transmettez-le de vive voix.">
        <input appControl type="text" formControlName="temporaryPassword" autocomplete="off" spellcheck="false" />
      </app-field>
      <div class="actions">
        <button type="button" class="btn btn-line" (click)="ref.close()">Annuler</button>
        <button type="submit" class="btn btn-primary" [attr.aria-disabled]="busy()">Remplacer</button>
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
export class PasswordDialog {
  protected readonly data = inject<TeamMember>(DIALOG_DATA);
  protected readonly ref = inject<DialogRef<boolean>>(DialogRef);
  private readonly api = inject(UsersApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    temporaryPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(12)] }),
  });

  protected save() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    this.api.resetPassword(this.data.id, this.form.getRawValue().temporaryPassword).subscribe({
      next: () => this.ref.close(true),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }
}
