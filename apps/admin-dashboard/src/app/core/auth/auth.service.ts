import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, map, Observable, of, switchMap, tap } from 'rxjs';
import type { Permission, SessionUser } from '../models';

const URL = '/api/admin/auth';

/** The session itself lives in an HttpOnly cookie; the app only knows who is signed in. */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly current = signal<SessionUser | null>(null);

  readonly user = this.current.asReadonly();
  readonly permissions = computed(() => new Set(this.current()?.permissions));

  /** Runs once before the first route. Also makes the API hand out the CSRF cookie. */
  restore(): Observable<void> {
    return this.http.get<{ user: SessionUser | null }>(`${URL}/session`).pipe(
      map(({ user }) => this.current.set(user)),
      catchError(() => of(undefined)), // the sign-in page then reports that the server is down
    );
  }

  login(email: string, password: string): Observable<SessionUser> {
    return this.http.get(`${URL}/session`).pipe(
      switchMap(() => this.http.post<{ user: SessionUser }>(`${URL}/login`, { email, password })),
      map(({ user }) => user),
      tap((user) => this.current.set(user)),
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${URL}/logout`, null).pipe(tap(() => this.clear()));
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http
      .post<{ user: SessionUser }>(`${URL}/password`, { currentPassword, newPassword })
      .pipe(map(({ user }) => this.current.set(user)));
  }

  clear() {
    this.current.set(null);
  }

  can(permission: Permission): boolean {
    return this.permissions().has(permission);
  }
}
