import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, Injector, input, linkedSignal, runInInjectionContext, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import type { ContentItem } from '../../core/models';
import { Dialogs } from '../../shared/ui/dialogs';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Empty, LoadError } from '../../shared/ui/state';
import { ToastService } from '../../shared/ui/toasts';
import { previewUrl } from '../../shared/util/image-url';
import { ContentApi } from './content.api';
import { ContentEditor, EditorData } from './content-editor';
import { MODULES } from './modules';

@Component({
  selector: 'app-content-page',
  imports: [RouterLink, RouterLinkActive, CdkDropList, CdkDrag, CdkDragHandle, PageHeader, Icon, Empty, LoadError],
  templateUrl: './content-page.html',
  styleUrl: './content-page.css',
})
export default class ContentPage {
  /** From the address: /contenu/:module */
  readonly module = input.required<string>();

  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);
  private readonly injector = inject(Injector);

  protected readonly modules = MODULES;
  protected readonly preview = previewUrl;
  protected readonly config = computed(() => MODULES.find((m) => m.slug === this.module()) ?? MODULES[0]);
  private readonly api = computed(() => runInInjectionContext(this.injector, () => new ContentApi(this.config().api)));
  protected readonly list = httpResource<ContentItem[]>(() => `/api/admin/content/${this.config().api}`);
  /** Local copy, so that a move shows at once and is undone if the API refuses it. */
  protected readonly items = linkedSignal(() => (this.list.hasValue() ? this.list.value() : undefined));
  protected readonly busy = signal<string | null>(null);

  protected async edit(item?: ContentItem) {
    const config = this.config();
    const saved = await this.dialogs.sheet<ContentItem, EditorData>(ContentEditor, item ? 'Modifier' : config.add, { module: config, api: this.api(), item });
    if (!saved) return;
    this.list.reload();
    this.toasts.done(saved.published ? 'Enregistré et en ligne.' : 'Enregistré comme brouillon.');
  }

  protected publish(item: ContentItem) {
    const missing = this.config().missing(item);
    if (!item.published && missing) {
      this.toasts.done(missing);
      void this.edit(item);
      return;
    }
    this.busy.set(item.id);
    this.api()
      .publish(item.id, !item.published)
      .subscribe({
        next: (saved) => {
          this.busy.set(null);
          this.replace(saved);
          this.toasts.done(saved.published ? 'Publié. Visible sur le site en une minute environ.' : 'Retiré du site.');
        },
        error: (e) => {
          this.busy.set(null);
          this.toasts.failed(e);
        },
      });
  }

  protected drop(event: CdkDragDrop<unknown>) {
    this.moveTo(event.previousIndex, event.currentIndex);
  }

  protected moveTo(from: number, to: number) {
    const before = this.items()!;
    if (from === to || to < 0 || to >= before.length) return;
    const after = [...before];
    moveItemInArray(after, from, to);
    this.items.set(after);
    this.api()
      .reorder(after.map((i) => i.id))
      .subscribe({
        error: (e) => {
          this.items.set(before);
          this.toasts.failed(e);
        },
      });
  }

  protected async remove(item: ContentItem) {
    const config = this.config();
    const ok = await this.dialogs.confirm({
      title: `Supprimer ${config.singular} ?`,
      text: `« ${config.title(item)} » sera supprimé définitivement${item.published ? ' et disparaîtra du site' : ''}.`,
      action: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.api()
      .remove(item.id)
      .subscribe({
        next: () => {
          this.items.update((all) => all?.filter((i) => i.id !== item.id));
          this.toasts.done('Supprimé.');
        },
        error: (e) => this.toasts.failed(e),
      });
  }

  private replace(saved: ContentItem) {
    this.items.update((all) => all?.map((i) => (i.id === saved.id ? saved : i)));
  }
}
