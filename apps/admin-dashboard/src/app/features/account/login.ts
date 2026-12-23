import { Component, ElementRef, inject, input, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Field, FieldControl } from '../../shared/forms/field';
import { readyToSend } from '../../shared/forms/submit';
import { Brand } from '../../shared/ui/brand';
import { applyProblem } from '../../shared/util/problem';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, Field, FieldControl, Brand],
  template: `
    <div class="picture"><app-brand /></div>
    <main class="side">
      <div>
        <h1>Connexion</h1>
        <p class="intro">{{ expiree() ? 'Votre session a expiré. Connectez-vous pour reprendre où vous en étiez.' : 'Espace réservé à l’équipe du club.' }}</p>
        <form class="form" [formGroup]="form" (ngSubmit)="send()" novalidate>
          @if (error()) {
            <p class="form-error" role="alert">{{ error() }}</p>
          }
          <app-field label="E-mail"><input appControl type="email" formControlName="email" autocomplete="username" /></app-field>
          <app-field label="Mot de passe"><input appControl type="password" formControlName="password" autocomplete="current-password" /></app-field>
          <button class="btn btn-primary" type="submit" [attr.aria-disabled]="busy()">{{ busy() ? 'Connexion…' : 'Se connecter' }}</button>
        </form>
        <p class="small">Mot de passe oublié ? Demandez à un administrateur de vous en créer un nouveau.</p>
      </div>
    </main>
  `,
  styleUrl: './account.css',
})
export default class Login {
  readonly retour = input<string>();
  readonly expiree = input<string>();

  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly form = new FormGroup({
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: Validators.required }),
  });

  protected send() {
    if (this.busy() || !readyToSend(this.form, this.host)) return;
    this.busy.set(true);
    this.error.set('');
    const { email, password } = this.form.getRawValue();
    this.auth.login(email, password).subscribe({
      next: (user) => void this.router.navigateByUrl(user.mustChangePassword ? '/mot-de-passe' : this.target()),
      error: (e) => {
        this.busy.set(false);
        this.error.set(applyProblem(this.form, e));
        this.form.controls.password.reset();
      },
    });
  }

  /** Only a path of this app: the address bar must not be able to send people elsewhere. */
  private target(): string {
    const r = this.retour();
    return r?.startsWith('/') && !r.startsWith('//') ? r : '/';
  }
}
