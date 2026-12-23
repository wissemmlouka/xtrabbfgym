import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { RoleCode, TeamMember } from '../../core/models';
import { ROLE_LABELS, toOptions } from '../../core/models/labels';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { applyProblem } from '../../shared/util/problem';
import { UsersApi } from './users.api';

const ROLE_HELP: Record<RoleCode, string> = {
  ADMIN: 'Accès complet, y compris l’équipe et le journal.',
  MANAGER: 'Prospects, contenu, réglages et campagnes, selon les droits choisis dans la page Équipe.',
  SALES_AGENT: 'Uniquement les prospects qui lui sont attribués.',
};

@Component({
  selector: 'app-user-dialog',
  imports: [ReactiveFormsModule, Field, FieldControl],
  template: `
    <form class="form" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <h2>{{ data ? data.fullName : 'Ajouter une personne' }}</h2>
      @if (error()) {
        <p class="form-error" role="alert">{{ error() }}</p>
      }
      <app-field label="Nom complet"><input appControl formControlName="fullName" autocomplete="off" /></app-field>
      @if (!data) {
        <app-field label="E-mail"><input appControl type="email" formControlName="email" autocomplete="off" /></app-field>
        <app-field label="Mot de passe provisoire" help="12 caractères au minimum. La personne le remplacera à sa première connexion.">
          <input appControl type="text" formControlName="temporaryPassword" autocomplete="off" spellcheck="false" />
        </app-field>
      }
      <app-field label="Rôle" [help]="help()">
        <select appControl formControlName="role" (change)="help.set(helpFor())">
          @for (r of roles; track r.value) {
            <option [value]="r.value">{{ r.label }}</option>
          }
        </select>
      </app-field>
      @if (data) {
        <label class="check"><input type="checkbox" formControlName="enabled" />Peut se connecter</label>
      }
      <div class="actions">
        <button type="button" class="btn btn-line" (click)="ref.close()">Annuler</button>
        <button type="submit" class="btn btn-primary" [attr.aria-disabled]="busy()">{{ data ? 'Enregistrer' : 'Créer le compte' }}</button>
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
export class UserDialog {
  protected readonly data = inject<TeamMember | undefined>(DIALOG_DATA, { optional: true });
  protected readonly ref = inject<DialogRef<TeamMember>>(DialogRef);
  private readonly api = inject(UsersApi);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly roles = toOptions(ROLE_LABELS);
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    fullName: new FormControl(this.data?.fullName ?? '', { nonNullable: true, validators: [Validators.required, Validators.maxLength(120)] }),
    email: new FormControl('', { nonNullable: true, validators: this.data ? [] : [Validators.required, Validators.email] }),
    temporaryPassword: new FormControl('', { nonNullable: true, validators: this.data ? [] : [Validators.required, Validators.minLength(12)] }),
    role: new FormControl<RoleCode>(this.data?.roles[0] ?? 'SALES_AGENT', { nonNullable: true }),
    enabled: new FormControl(this.data?.enabled ?? true, { nonNullable: true }),
  });
  protected readonly helpFor = () => ROLE_HELP[this.form.controls.role.value];
  protected readonly help = signal(this.helpFor());

  protected save() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    const { fullName, email, temporaryPassword, role, enabled } = this.form.getRawValue();
    const request = this.data
      ? this.api.update(this.data.id, { fullName, enabled, roles: [role] })
      : this.api.create({ fullName, email, temporaryPassword, roles: [role] });
    request.subscribe({
      next: (u) => this.ref.close(u),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }
}
