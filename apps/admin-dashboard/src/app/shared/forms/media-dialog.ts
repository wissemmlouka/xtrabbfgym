import { DialogRef } from '@angular/cdk/dialog';
import { HttpClient, httpResource } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import type { Media } from '../../core/models';
import { Icon } from '../ui/icon';
import { LoadError } from '../ui/state';
import { ILLUSTRATIONS, previewUrl } from '../util/image-url';
import { toProblem } from '../util/problem';

const MAX_BYTES = 10 * 1024 * 1024;

/** Library of uploaded photographs. Closes with the chosen reference. */
@Component({
  selector: 'app-media-dialog',
  imports: [Icon, LoadError],
  template: `
    <header>
      <h2>Choisir une image</h2>
      <button type="button" class="icon-btn" (click)="ref.close()" aria-label="Fermer"><app-icon name="close" /></button>
    </header>
    <label class="drop" [class.busy]="busy()">
      <app-icon name="image" [size]="26" />
      <span><b>{{ busy() ? 'Envoi en cours…' : 'Ajouter une photo du club' }}</b><br /><span class="muted">JPEG, PNG ou WebP, 10 Mo au plus</span></span>
      <input type="file" accept="image/jpeg,image/png,image/webp" class="sr" [disabled]="busy()" (change)="upload($event)" />
    </label>
    @if (error()) {
      <p class="form-error" role="alert">{{ error() }}</p>
    }
    <h3>Photos ajoutées</h3>
    @if (media.error()) {
      <app-load-error [error]="media.error()" (retry)="media.reload()" />
    } @else {
      <ul>
        @for (m of media.value(); track m.id) {
          <li><button type="button" (click)="ref.close(m.url)"><img [src]="preview(m.url)" [alt]="m.originalName" loading="lazy" /><span>{{ m.originalName }}</span></button></li>
        } @empty {
          <li class="muted none">Aucune photo pour le moment.</li>
        }
      </ul>
    }
    <h3>Illustrations fournies</h3>
    <p class="muted">Images de synthèse. Le site les signale toujours comme « Visuel d’illustration ».</p>
    <ul>
      @for (i of illustrations; track i) {
        <li><button type="button" (click)="ref.close(i)"><img [src]="preview(i)" [alt]="'Illustration ' + i.slice(8)" loading="lazy" /></button></li>
      }
    </ul>
  `,
  styles: `
    :host {
      display: grid;
      gap: 14px;
      padding: 24px;
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    h3 {
      margin-block-start: 8px;
      font-size: 0.9375rem;
    }
    h3 + .muted {
      margin-block-start: -10px;
    }
    .drop {
      display: flex;
      align-items: center;
      gap: 16px;
      padding: 18px 20px;
      border: 1.5px dashed #a6a7a9;
      border-radius: var(--radius);
      cursor: pointer;
    }
    .drop:hover {
      border-color: var(--text);
      background: var(--sunken);
    }
    .drop:focus-within {
      outline: 2px solid var(--gold-text);
      outline-offset: 2px;
    }
    .drop.busy {
      opacity: 0.6;
    }
    ul {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
      gap: 10px;
    }
    .none {
      grid-column: 1 / -1;
    }
    li button {
      display: block;
      width: 100%;
      padding: 0;
      border: 0;
      background: none;
      text-align: start;
    }
    img {
      display: block;
      width: 100%;
      aspect-ratio: 4 / 3;
      object-fit: cover;
      border-radius: var(--radius);
      background: #e9e9e7;
    }
    li button:hover img {
      outline: 2px solid var(--gold);
      outline-offset: 2px;
    }
    li span {
      display: block;
      margin-block-start: 5px;
      overflow: hidden;
      color: var(--text-2);
      font-size: 0.8125rem;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `,
})
export class MediaDialog {
  private readonly http = inject(HttpClient);
  protected readonly ref = inject<DialogRef<string>>(DialogRef);
  protected readonly media = httpResource<Media[]>(() => '/api/admin/media', { defaultValue: [] });
  protected readonly illustrations = ILLUSTRATIONS;
  protected readonly preview = previewUrl;
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  protected upload(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > MAX_BYTES) {
      this.error.set('Cette photo dépasse 10 Mo. Réduisez-la avant de l’ajouter.');
      return;
    }
    this.error.set('');
    this.busy.set(true);
    const body = new FormData();
    body.append('file', file);
    this.http.post<Media>('/api/admin/media', body).subscribe({
      next: (m) => this.ref.close(m.url),
      error: (e) => {
        this.busy.set(false);
        this.error.set(toProblem(e).message);
      },
    });
  }
}
