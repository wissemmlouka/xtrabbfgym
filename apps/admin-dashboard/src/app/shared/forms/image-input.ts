import { Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Dialogs } from '../ui/dialogs';
import { previewUrl } from '../util/image-url';
import { MediaDialog } from './media-dialog';

/** Reactive form control holding an image reference, or null. */
@Component({
  selector: 'app-image-input',
  template: `
    @if (value(); as ref) {
      <img [src]="preview(ref)" alt="" />
    } @else {
      <div class="none muted">Aucune image</div>
    }
    <div class="actions">
      <button type="button" class="btn btn-line btn-small" [disabled]="disabled()" (click)="choose()" [attr.aria-label]="(value() ? 'Changer l’image : ' : 'Choisir une image : ') + label()">
        {{ value() ? 'Changer' : 'Choisir une image' }}
      </button>
      @if (value()) {
        <button type="button" class="btn btn-quiet btn-small" [disabled]="disabled()" (click)="set(null)" [attr.aria-label]="'Retirer l’image : ' + label()">Retirer</button>
      }
    </div>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 16px;
    }
    img,
    .none {
      width: 150px;
      aspect-ratio: 4 / 3;
      border-radius: var(--radius);
      object-fit: cover;
    }
    .none {
      display: grid;
      place-items: center;
      background: var(--sunken);
      border: 1px dashed #b5b5b3;
      font-size: 0.875rem;
    }
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageInput), multi: true }],
})
export class ImageInput implements ControlValueAccessor {
  readonly label = input('');
  private readonly dialogs = inject(Dialogs);
  protected readonly value = signal<string | null>(null);
  protected readonly disabled = signal(false);
  protected readonly preview = previewUrl;
  private changed: (v: string | null) => void = () => {};
  private touched = () => {};

  writeValue(v: string | null) {
    this.value.set(v || null);
  }
  registerOnChange(fn: (v: string | null) => void) {
    this.changed = fn;
  }
  registerOnTouched(fn: () => void) {
    this.touched = fn;
  }
  setDisabledState(d: boolean) {
    this.disabled.set(d);
  }

  protected async choose() {
    const ref = await this.dialogs.open<string>(MediaDialog, 'Choisir une image', undefined, '720px');
    if (ref) this.set(ref);
    this.touched();
  }

  protected set(v: string | null) {
    this.value.set(v);
    this.changed(v);
  }
}
