import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { toProblem } from '../../shared/util/problem';
import { AuthService } from './auth.service';

/** An expired session sends people back to sign in, then returns them to the page they were on. */
export const sessionInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !req.url.endsWith('/auth/login')) {
        if (error.status === 401 && auth.user()) {
          auth.clear();
          void router.navigate(['/connexion'], { queryParams: { retour: router.url, expiree: 1 } });
        } else if (error.status === 403 && toProblem(error).code === 'PASSWORD_CHANGE_REQUIRED') {
          void router.navigate(['/mot-de-passe']);
        }
      }
      return throwError(() => error);
    }),
  );
};
