import { afterNextRender, Component, computed, contentChild, DestroyRef, Directive, effect, ElementRef, inject, input, Renderer2, signal } from '@angular/core';
import { NgControl } from '@angular/forms';

let next = 0;

/** Marks the input, select or textarea that a Field describes. */
@Directive({ selector: '[appControl]', host: { class: 'control' } })
export class FieldControl {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly control = inject(NgControl);
}

/** Label, help and error around one control, wired together for screen readers. */
@Component({
  selector: 'app-field',
  template: `
    <label [for]="id">
      {{ label() }}
      @if (optional()) {
        <span class="muted">(facultatif)</span>
      }
    </label>
    <ng-content />
    @if (error()) {
      <p class="error" [id]="id + '-e'">{{ error() }}</p>
    } @else if (help()) {
      <p class="help" [id]="id + '-h'">{{ help() }}</p>
    }
  `,
  styles: `
    :host {
      display: grid;
      gap: 6px;
      align-content: start;
      min-width: 0;
    }
    label {
      font-weight: 560;
    }
    label span {
      font-weight: 400;
    }
    .help {
      color: var(--text-2);
      font-size: 0.875rem;
    }
    .error {
      color: var(--danger);
      font-size: 0.875rem;
    }
  `,
})
export class Field {
  readonly label = input.required<string>();
  readonly help = input<string | null>();
  readonly optional = input(false);

  protected readonly id = `f${++next}`;
  private readonly target = contentChild.required(FieldControl);
  /** Moves on every value, validity or touch event of the control, which are not signals themselves. */
  private readonly events = signal(0);

  protected readonly error = computed(() => {
    this.events();
    const c = this.target().control;
    return c.touched && c.errors ? message(c.errors) : '';
  });

  constructor() {
    const renderer = inject(Renderer2);
    const destroyed = inject(DestroyRef);
    afterNextRender(() => {
      const events = this.target().control.control!.events.subscribe(() => this.events.update((n) => n + 1));
      destroyed.onDestroy(() => events.unsubscribe());
    });
    effect(() => {
      const el = this.target().element;
      const described = this.error() ? `${this.id}-e` : this.help() ? `${this.id}-h` : null;
      renderer.setAttribute(el, 'id', this.id);
      renderer.setAttribute(el, 'aria-invalid', String(!!this.error()));
      if (described) renderer.setAttribute(el, 'aria-describedby', described);
      else renderer.removeAttribute(el, 'aria-describedby');
    });
  }
}

function message(errors: Record<string, any>): string {
  if (errors['server']) return errors['server'];
  if (errors['required']) return 'Ce champ est obligatoire.';
  if (errors['email']) return 'Adresse e-mail invalide.';
  if (errors['minlength']) return `${errors['minlength'].requiredLength} caractères au minimum.`;
  if (errors['maxlength']) return `${errors['maxlength'].requiredLength} caractères au plus.`;
  if (errors['min']) return `La valeur minimale est ${errors['min'].min}.`;
  if (errors['max']) return `La valeur maximale est ${errors['max'].max}.`;
  if (errors['pattern']) return 'Minuscules, chiffres et tirets uniquement.';
  return errors['message'] ?? 'Valeur invalide.';
}
