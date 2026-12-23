import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, effect, ElementRef, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Title } from '@angular/platform-browser';
import { Observable } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import type { ActivityType, FollowUp, Lead, LeadActivity, LeadStatus, Page, UserOption } from '../../core/models';
import { ACTIVITY_LABELS, DURATION_LABELS, formatPhone, OBJECTIVE_LABELS, REQUEST_LABELS, sourceLabel, STATUS_LABELS } from '../../core/models/labels';
import { Dialogs } from '../../shared/ui/dialogs';
import { Icon, IconName } from '../../shared/ui/icon';
import { LoadError } from '../../shared/ui/state';
import { StatusBadge } from '../../shared/ui/status-badge';
import { ToastService } from '../../shared/ui/toasts';
import { FollowUpsApi } from '../follow-ups/follow-ups.api';
import { ScheduleData, ScheduleDialog } from '../follow-ups/schedule-dialog';
import { LeadsApi } from './leads.api';
import { StatusData, StatusDialog } from './status-dialog';

type Entry = 'NOTE' | 'CALL' | 'WHATSAPP';
const ENTRIES: { type: Entry; label: string; icon: IconName; placeholder: string }[] = [
  { type: 'NOTE', label: 'Note', icon: 'note', placeholder: 'Ce que l’équipe doit savoir sur ce prospect' },
  { type: 'CALL', label: 'Appel', icon: 'phone', placeholder: 'Résultat de l’appel : a répondu, à rappeler, message laissé…' },
  { type: 'WHATSAPP', label: 'WhatsApp', icon: 'chat', placeholder: 'Ce qui s’est dit sur WhatsApp' },
];
const ICONS: Record<ActivityType, IconName> = {
  CREATED: 'page',
  RESUBMITTED: 'page',
  STATUS_CHANGED: 'right',
  ASSIGNED: 'user',
  NOTE: 'note',
  CALL: 'phone',
  WHATSAPP: 'chat',
  FOLLOW_UP_SCHEDULED: 'calendar',
  FOLLOW_UP_UPDATED: 'calendar',
  FOLLOW_UP_DONE: 'check',
  FOLLOW_UP_CANCELLED: 'close',
  ANONYMIZED: 'trash',
};

@Component({
  selector: 'app-lead-detail',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, Icon, StatusBadge, LoadError],
  templateUrl: './lead-detail.html',
  styleUrl: './lead-detail.css',
})
export default class LeadDetail {
  readonly id = input.required<string>();

  private readonly api = inject(LeadsApi);
  private readonly followUpsApi = inject(FollowUpsApi);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly path: LeadStatus[] = ['NEW', 'CONTACTED', 'INTERESTED', 'VISIT_BOOKED', 'CONVERTED'];
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly activityLabels = ACTIVITY_LABELS;
  protected readonly objectives = OBJECTIVE_LABELS;
  protected readonly durations = DURATION_LABELS;
  protected readonly requests = REQUEST_LABELS;
  protected readonly sourceLabel = sourceLabel;
  protected readonly icons = ICONS;
  protected readonly entries = ENTRIES;
  protected readonly now = Date.now();

  protected readonly lead = httpResource<Lead>(() => `${LeadsApi.URL}/${this.id()}`);
  protected readonly timelineSize = signal(50);
  protected readonly timeline = httpResource<Page<LeadActivity>>(() => ({
    url: `${LeadsApi.URL}/${this.id()}/activities`,
    params: { size: this.timelineSize() },
  }));
  protected readonly followUps = httpResource<FollowUp[]>(() => `/api/admin/follow-ups/by-lead/${this.id()}`, { defaultValue: [] });
  protected readonly team = httpResource<UserOption[]>(() => (this.auth.can('LEADS_ASSIGN') ? '/api/admin/users/assignable' : undefined), {
    defaultValue: [],
  });

  protected readonly value = computed(() => (this.lead.hasValue() ? this.lead.value() : undefined));
  protected readonly activities = linkedSignal<Page<LeadActivity> | undefined, Page<LeadActivity> | undefined>({
    source: () => (this.timeline.hasValue() ? this.timeline.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly pending = computed(() => (this.followUps.hasValue() ? this.followUps.value().filter((f) => f.status === 'PENDING') : []));
  protected readonly step = computed(() => this.path.indexOf(this.value()?.status ?? 'NEW'));
  protected readonly phone = computed(() => formatPhone(this.value()?.phoneNumber ?? null));
  protected readonly whatsapp = computed(() => {
    const l = this.value();
    if (!l?.phoneNumber) return '';
    const text = `Bonjour ${l.fullName.split(' ')[0]}, ici l’équipe XTRA BBF Premium. Vous nous avez laissé une demande sur notre site.`;
    return `https://wa.me/${l.phoneNumber.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
  });

  protected readonly entry = signal<Entry>('NOTE');
  protected readonly placeholder = computed(() => ENTRIES.find((e) => e.type === this.entry())!.placeholder);
  protected readonly text = new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(2000)] });
  protected readonly saving = signal(false);
  private readonly composer = viewChild<ElementRef<HTMLTextAreaElement>>('composer');

  constructor() {
    const title = inject(Title);
    effect(() => {
      const name = this.value()?.fullName;
      if (name) title.setTitle(`${name} | XTRA BBF Premium`);
    });
  }

  /** After a call or a WhatsApp message, the composer is ready to record how it went. */
  protected prepare(type: Entry) {
    this.entry.set(type);
    this.composer()?.nativeElement.focus({ preventScroll: true });
  }

  protected async move(status: LeadStatus) {
    const lead = this.value();
    if (!lead || lead.status === status || lead.anonymized) return;
    const updated = await this.dialogs.open<Lead, StatusData>(StatusDialog, 'Changer le statut', { lead, status });
    if (!updated) return;
    this.lead.set(updated);
    this.refresh();
    this.toasts.done(`Statut enregistré : ${STATUS_LABELS[status].toLowerCase()}.`);
  }

  protected assign(event: Event) {
    const select = event.target as HTMLSelectElement;
    this.api.assign(this.id(), select.value || null).subscribe({
      next: (lead) => {
        this.lead.set(lead);
        this.timeline.reload();
        this.toasts.done(lead.assignedUserName ? `Prospect confié à ${lead.assignedUserName}.` : 'Prospect sans responsable.');
      },
      error: (e) => {
        select.value = this.value()?.assignedUserId ?? '';
        this.toasts.failed(e);
      },
    });
  }

  protected log() {
    if (this.saving() || !this.text.value.trim()) return;
    this.saving.set(true);
    this.api.log(this.id(), this.entry(), this.text.value.trim()).subscribe({
      next: () => {
        this.saving.set(false);
        this.text.reset();
        this.entry.set('NOTE');
        this.timeline.reload();
        this.lead.reload();
      },
      error: (e) => {
        this.saving.set(false);
        this.toasts.failed(e);
      },
    });
  }

  protected async schedule(followUp?: FollowUp) {
    const lead = this.value()!;
    const data: ScheduleData = { leadId: lead.id, leadName: lead.fullName, assignedUserId: lead.assignedUserId, followUp };
    const saved = await this.dialogs.open<FollowUp, ScheduleData>(ScheduleDialog, 'Relance', data);
    if (!saved) return;
    this.refresh();
    this.toasts.done(followUp ? 'Relance déplacée.' : 'Relance programmée.');
  }

  protected close(f: FollowUp, status: 'DONE' | 'CANCELLED') {
    this.run(this.followUpsApi.update(f.id, { status }), status === 'DONE' ? 'Relance effectuée.' : 'Relance annulée.');
  }

  protected async anonymize() {
    const ok = await this.dialogs.confirm({
      title: 'Anonymiser cette fiche ?',
      text: 'Le nom, le téléphone, le message et les notes seront effacés définitivement. Les statistiques restent justes.',
      action: 'Anonymiser',
      danger: true,
    });
    if (!ok) return;
    this.api.anonymize(this.id()).subscribe({
      next: (lead) => {
        this.lead.set(lead);
        this.refresh();
        this.toasts.done('Fiche anonymisée.');
      },
      error: (e) => this.toasts.failed(e),
    });
  }

  protected async remove() {
    const ok = await this.dialogs.confirm({
      title: 'Supprimer ce prospect ?',
      text: 'La fiche et tout son historique disparaîtront, y compris des statistiques. Cette action est définitive.',
      action: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.api.remove(this.id()).subscribe({
      next: () => {
        this.toasts.done('Prospect supprimé.');
        void this.router.navigate(['/prospects']);
      },
      error: (e) => this.toasts.failed(e),
    });
  }

  protected late = (f: FollowUp) => Date.parse(f.scheduledAt) < this.now;

  private run(request: Observable<unknown>, done: string) {
    request.subscribe({
      next: () => {
        this.refresh();
        this.toasts.done(done);
      },
      error: (e) => this.toasts.failed(e),
    });
  }

  private refresh() {
    this.timeline.reload();
    this.followUps.reload();
    this.followUpsApi.counts.reload();
  }
}
