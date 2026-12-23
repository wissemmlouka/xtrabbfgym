import { FormGroup } from '@angular/forms';

/** True when the form can be sent. Otherwise shows every message and moves to the first field to fix. */
export function readyToSend(form: FormGroup, host: HTMLElement): boolean {
  form.markAllAsTouched();
  if (form.valid) return true;
  setTimeout(() => host.querySelector<HTMLElement>('[aria-invalid=true], .ng-invalid:is(input, select, textarea)')?.focus());
  return false;
}
