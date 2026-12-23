import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import type { Permission } from '../models';
import { AuthService } from './auth.service';

/** Guards only spare people useless screens. The API checks every request again. */
export const signedIn: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const user = auth.user();
  if (!user) return router.createUrlTree(['/connexion'], { queryParams: state.url === '/' ? {} : { retour: state.url } });
  return user.mustChangePassword ? router.createUrlTree(['/mot-de-passe']) : true;
};

export const signedOut: CanActivateFn = () => !inject(AuthService).user() || inject(Router).createUrlTree(['/']);

export const hasSession: CanActivateFn = () => !!inject(AuthService).user() || inject(Router).createUrlTree(['/connexion']);

export const needs =
  (permission: Permission): CanActivateFn =>
  () =>
    inject(AuthService).can(permission) || inject(Router).createUrlTree(['/acces-refuse']);
