import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import type { SessionUser } from '../models';
import { AuthService } from './auth.service';
import { hasSession, needs, signedIn, signedOut } from './guards';
import { sessionInterceptor } from './session.interceptor';

@Component({ template: '' })
class Blank {}

const user = (over: Partial<SessionUser> = {}): SessionUser => ({
  id: 'u1',
  email: 'agent@club.test',
  fullName: 'Agent Test',
  mustChangePassword: false,
  roles: ['SALES_AGENT'],
  permissions: [],
  ...over,
});

describe('access to the dashboard', () => {
  let http: HttpTestingController;
  let router: Router;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([sessionInterceptor])),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'connexion', component: Blank, canActivate: [signedOut] },
          { path: 'mot-de-passe', component: Blank, canActivate: [hasSession] },
          { path: '', component: Blank, canActivate: [signedIn], pathMatch: 'full' },
          { path: 'prospects', component: Blank, canActivate: [signedIn] },
          { path: 'journal', component: Blank, canActivate: [signedIn, needs('AUDIT_VIEW')] },
          { path: 'acces-refuse', component: Blank },
        ]),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  const restore = (u: SessionUser | null) => {
    TestBed.inject(AuthService).restore().subscribe();
    http.expectOne('/api/admin/auth/session').flush({ user: u });
  };
  const visit = async (url: string) => {
    await RouterTestingHarness.create(url);
    return router.url;
  };

  it('sends an anonymous visitor to the sign-in page and remembers the address', async () => {
    restore(null);
    expect(await visit('/prospects?statut=NEW')).toBe('/connexion?retour=%2Fprospects%3Fstatut%3DNEW');
  });

  it('lets a signed-in person in', async () => {
    restore(user());
    expect(await visit('/prospects')).toBe('/prospects');
  });

  it('refuses a page without the matching permission', async () => {
    restore(user());
    expect(await visit('/journal')).toBe('/acces-refuse');
  });

  it('opens it with the permission', async () => {
    restore(user({ permissions: ['AUDIT_VIEW'] }));
    expect(await visit('/journal')).toBe('/journal');
  });

  it('blocks everything until a temporary password is replaced', async () => {
    restore(user({ mustChangePassword: true }));
    expect(await visit('/prospects')).toBe('/mot-de-passe');
  });

  it('returns to the sign-in page when the session expires', async () => {
    restore(user());
    await visit('/prospects');
    TestBed.inject(HttpClient).get('/api/admin/leads').subscribe({ error: () => {} });
    http.expectOne('/api/admin/leads').flush({ detail: 'Session expirée' }, { status: 401, statusText: 'Unauthorized' });
    await vi.waitFor(() => expect(router.url).toBe('/connexion?retour=%2Fprospects&expiree=1'));
    expect(TestBed.inject(AuthService).user()).toBeNull();
  });
});
