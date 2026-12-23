import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import Login from './login';

describe('sign-in form', () => {
  let fixture: ComponentFixture<Login>;
  let http: HttpTestingController;
  const el = <T extends HTMLElement>(s: string) => fixture.nativeElement.querySelector(s) as T;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])] });
    fixture = TestBed.createComponent(Login);
    http = TestBed.inject(HttpTestingController);
    await fixture.whenStable();
  });

  const type = (selector: string, value: string) => {
    el<HTMLInputElement>(selector).value = value;
    el(selector).dispatchEvent(new Event('input'));
  };
  const submit = async () => {
    el('form').dispatchEvent(new Event('submit'));
    await fixture.whenStable();
  };

  it('explains what is missing, next to the field, without calling the API', async () => {
    await submit();
    const email = el('[type=email]');
    expect(email.getAttribute('aria-invalid')).toBe('true');
    expect(el(`#${email.getAttribute('aria-describedby')}`).textContent).toBe('Ce champ est obligatoire.');
    http.expectNone(() => true);
  });

  it('shows the refusal and clears the password', async () => {
    type('[type=email]', 'agent@club.test');
    type('[type=password]', 'mauvais');
    await submit();
    http.expectOne('/api/admin/auth/session').flush({ user: null });
    http.expectOne('/api/admin/auth/login').flush({ detail: 'E-mail ou mot de passe incorrect.' }, { status: 401, statusText: '' });
    await fixture.whenStable();
    expect(el('.form-error').textContent).toContain('E-mail ou mot de passe incorrect.');
    expect(el<HTMLInputElement>('[type=password]').value).toBe('');
  });

  it.each([
    ['/prospects?statut=NEW', '/prospects?statut=NEW'],
    ['//evil.example', '/'],
    ['https://evil.example', '/'],
  ])('after sign-in, %s leads to %s', async (retour, target) => {
    const go = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    fixture.componentRef.setInput('retour', retour);
    type('[type=email]', 'agent@club.test');
    type('[type=password]', 'une-phrase-correcte');
    await submit();
    http.expectOne('/api/admin/auth/session').flush({ user: null });
    http.expectOne('/api/admin/auth/login').flush({ user: { mustChangePassword: false, permissions: [], roles: [] } });
    expect(go).toHaveBeenCalledWith(target);
  });
});
