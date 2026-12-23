import { HttpClient, httpResource } from '@angular/common/http';
import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import type { Setting } from '../../core/models';
import { formatPhone } from '../../core/models/labels';
import { Field, FieldControl } from '../../shared/forms/field';
import { HoursInput } from '../../shared/forms/hours-input';
import { ImageInput } from '../../shared/forms/image-input';
import { Dialogs } from '../../shared/ui/dialogs';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { LoadError } from '../../shared/ui/state';
import { ToastService } from '../../shared/ui/toasts';
import { applyProblem } from '../../shared/util/problem';
import { LeadsApi } from '../leads/leads.api';

const URL = '/api/admin/settings';
const GROUPS: { key: Setting['group']; label: string; text: string }[] = [
  { key: 'business', label: 'Phase commerciale', text: 'La phase change le bouton principal du site et la demande enregistrée.' },
  { key: 'contact', label: 'Contact et horaires', text: 'Une information à confirmer reste masquée sur le site tant que vous ne l’avez pas confirmée.' },
  { key: 'home', label: 'Page d’accueil', text: 'Les textes et les photos principales de la page d’accueil.' },
  { key: 'marketing', label: 'Mesure et alertes', text: 'Rien n’est chargé sur le site tant que ces identifiants sont vides, ni avant l’accord du visiteur.' },
  { key: 'privacy', label: 'Données et mentions légales', text: 'À faire valider par le club avant la mise en ligne.' },
];

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, PageHeader, Field, FieldControl, HoursInput, ImageInput, LoadError, Icon],
  templateUrl: './settings-page.html',
  styleUrl: './settings-page.css',
})
export default class SettingsPage {
  private readonly http = inject(HttpClient);
  private readonly leads = inject(LeadsApi);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly list = httpResource<Setting[]>(() => URL);
  protected readonly all = computed(() => (this.list.hasValue() ? this.list.value() : []));
  protected readonly groups = computed(() => GROUPS.map((g) => ({ ...g, items: this.all().filter((s) => s.group === g.key) })));
  protected readonly toVerify = computed(() => this.all().filter((s) => s.needsVerification && s.value && !s.verified).length);
  protected readonly retention = httpResource<{ retentionMonths: number; expiredLeads: number }>(() =>
    this.auth.can('LEADS_ERASE') ? `${LeadsApi.URL}/retention` : undefined,
  );

  protected readonly form = new FormGroup<Record<string, FormControl<string | null>>>({});
  protected readonly ready = signal(false);
  protected readonly saving = signal('');
  protected readonly error = signal<{ group: string; text: string } | null>(null);

  constructor() {
    effect(() => {
      const all = this.all();
      if (!all.length) return;
      untracked(() => {
        for (const s of all) {
          const shown = s.type === 'PHONE' ? formatPhone(s.value) || null : s.value;
          const control = this.form.controls[s.key];
          // Text being typed in another group is kept.
          if (!control) this.form.addControl(s.key, new FormControl(shown));
          else if (!control.dirty) control.reset(shown);
        }
        this.ready.set(true);
      });
    });
  }

  protected changed = (items: Setting[]) => items.filter((s) => this.form.controls[s.key]?.dirty);

  protected save(group: string, items: Setting[]) {
    const changed = this.changed(items);
    if (this.saving()) return;
    if (!changed.length) {
      this.toasts.done('Rien à enregistrer.');
      return;
    }
    this.saving.set(group);
    this.error.set(null);
    this.http.patch<Setting[]>(URL, Object.fromEntries(changed.map((s) => [s.key, this.form.controls[s.key].value || null]))).subscribe({
      next: (all) => {
        changed.forEach((s) => this.form.controls[s.key].markAsPristine());
        this.saving.set('');
        this.list.set(all);
        const hidden = changed.some((s) => s.needsVerification && this.form.controls[s.key].value);
        this.toasts.done(hidden ? 'Enregistré. Confirmez l’information pour l’afficher sur le site.' : 'Enregistré. Visible sur le site en une minute environ.');
      },
      error: (e) => {
        this.saving.set('');
        const text = applyProblem(this.form, e);
        if (text) this.error.set({ group, text });
      },
    });
  }

  protected verify(s: Setting) {
    this.http.put<unknown>(`${URL}/${s.key}/verification`, { verified: !s.verified }).subscribe({
      next: () => {
        this.list.reload();
        this.toasts.done(s.verified ? `${s.label} : masqué sur le site jusqu’à nouvelle confirmation.` : `${s.label} : confirmé et affiché sur le site.`);
      },
      error: (e) => this.toasts.failed(e),
    });
  }

  protected async applyRetention() {
    const r = this.retention.value()!;
    const ok = await this.dialogs.confirm({
      title: `Anonymiser ${r.expiredLeads} fiche${r.expiredLeads > 1 ? 's' : ''} ?`,
      text: `Les coordonnées des prospects sans échange depuis plus de ${r.retentionMonths} mois seront effacées définitivement.`,
      action: 'Anonymiser',
      danger: true,
    });
    if (!ok) return;
    this.leads.applyRetention().subscribe({
      next: ({ anonymized }) => {
        this.retention.reload();
        this.toasts.done(`${anonymized} fiche${anonymized > 1 ? 's anonymisées' : ' anonymisée'}.`);
      },
      error: (e) => this.toasts.failed(e),
    });
  }
}
