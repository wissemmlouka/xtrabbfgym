import { HttpErrorResponse } from '@angular/common/http';
import { FormGroup } from '@angular/forms';

/** The API answers every failure with an RFC 9457 problem document. */
export interface Problem {
  message: string;
  code?: string;
  errors: Record<string, string>;
}

export function toProblem(error: unknown): Problem {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return { message: 'Le serveur ne répond pas. Vérifiez votre connexion, puis réessayez.', errors: {} };
    const body = (typeof error.error === 'object' && error.error) || {};
    return {
      message: body.detail ?? 'L’opération a échoué. Réessayez dans un instant.',
      code: body.code,
      errors: body.errors ?? {},
    };
  }
  return { message: 'L’opération a échoué. Réessayez dans un instant.', errors: {} };
}

/** Puts the API's field messages next to the matching inputs. Returns the message to show above the form, if any. */
export function applyProblem(form: FormGroup, error: unknown): string {
  const problem = toProblem(error);
  let placed = false;
  for (const [name, message] of Object.entries(problem.errors)) {
    const control = form.get(name.split(/[.[]/)[0]);
    if (!control) continue;
    control.setErrors({ server: message });
    control.markAsTouched();
    placed = true;
  }
  return placed ? '' : problem.message;
}
