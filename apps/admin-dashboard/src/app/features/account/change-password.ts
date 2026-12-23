import { Component, ElementRef, inject, signal } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { Brand } from '../../shared/ui/brand';
import { ToastService } from '../../shared/ui/toasts';
import { applyProblem } from '../../shared/util/problem';

const same = (c: AbstractControl) =>
  c.value === c.parent?.get('newPassword')?.value ? null : { message: 'Les deux mots de passe sont différents.' };

@Component({
  selector: 'app-change-password',
  imports: [ReactiveFormsModule, RouterLink, Field, FieldControl, Brand],
  template: `
    <div class="picture"><app-brand /></div>
    <main class="side">
      <div>
        <h1>Changer le mot de passe</h1>
        <p class="intro">{{ forced ? 'Votre mot de passe actuel est provisoire. Choisissez le vôtre pour continuer.' : 'Vos autres sessions seront déconnectées.' }}</p>
        <form class="form" [formGroup]="form" (ngSubmit)="send()" novalidate>
          @if (error()) {
            <p class="form-error" role="alert">{{ error() }}</p>
          }
          <app-field label="Mot de passe actuel"><input appControl type="password" formControlName="currentPassword" autocomplete="current-password" /></app-field>
          <app-field label="Nouveau mot de passe" help="12 caractères au minimum. Une phrase courte convient très bien.">
            <input appControl type="password" formControlName="newPassword" autocomplete="new-password" />
          </app-field>
          <app-field label="Nouveau mot de passe, encore une fois"><input appControl type="password" formControlName="repeat" autocomplete="new-password" /></app-field>
          <div class="actions">
            <button class="btn btn-primary" type="submit" [attr.aria-disabled]="busy()">Changer le mot de passe</button>
            @if (!forced) {
              <a class="btn btn-quiet" routerLink="/">Annuler</a>
            }
          </div>
        </form>
      </div>
    </main>
  `,
  styleUrl: './account.css',
})
export default class ChangePassword {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly forced = this.auth.user()?.mustChangePassword;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    currentPassword: new FormControl('', { nonNullable: true, validators: Validators.required }),
    newPassword: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(12)] }),
    repeat: new FormControl('', { nonNullable: true, validators: [Validators.required, same] }),
  });

  protected send() {
    this.form.controls.repeat.updateValueAndValidity();
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    const { currentPassword, newPassword } = this.form.getRawValue();
    this.auth.changePassword(currentPassword, newPassword).subscribe({
      next: () => {
        this.toasts.done('Mot de passe changé.');
        void this.router.navigateByUrl('/');
      },
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
      },
    });
  }
}
