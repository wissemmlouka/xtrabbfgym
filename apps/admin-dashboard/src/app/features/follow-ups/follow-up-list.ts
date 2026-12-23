import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import type { FollowUp, FollowUpBucket, Page, UserOption } from '../../core/models';
import { formatPhone } from '../../core/models/labels';
import { Dialogs } from '../../shared/ui/dialogs';
import { Cell, Column, DataTable } from '../../shared/ui/data-table';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Empty } from '../../shared/ui/state';
import { StatusBadge } from '../../shared/ui/status-badge';
import { ToastService } from '../../shared/ui/toasts';
import { query } from '../../shared/util/query';
import { FollowUpsApi } from './follow-ups.api';
import { ScheduleData, ScheduleDialog } from './schedule-dialog';

const VIEWS: { value: FollowUpBucket; label: string; count?: 'overdue' | 'today' | 'upcoming'; empty: string }[] = [
  { value: 'OVERDUE', label: 'En retard', count: 'overdue', empty: 'Aucune relance en retard' },
  { value: 'TODAY', label: 'Aujourd’hui', count: 'today', empty: 'Plus rien de prévu aujourd’hui' },
  { value: 'UPCOMING', label: 'À venir', count: 'upcoming', empty: 'Aucune relance à venir' },
  { value: 'HISTORY', label: 'Terminées', empty: 'Aucune relance terminée' },
];

@Component({
  selector: 'app-follow-up-list',
  imports: [RouterLink, DatePipe, PageHeader, DataTable, Cell, Paginator, Empty, StatusBadge, Icon],
  template: `
    <app-page-header heading="Relances">
      @if (auth.can('LEADS_ASSIGN')) {
        <select class="control" aria-label="Confiées à" (change)="go({ responsable: value($event), page: null })">
          <option value="">Toute l’équipe</option>
          @for (u of team.value(); track u.id) {
            <option [value]="u.id" [selected]="u.id === responsable()">{{ u.fullName }}</option>
          }
        </select>
      }
    </app-page-header>
    <div class="panel">
      <div class="tabs" role="group" aria-label="Relances à afficher">
        @for (v of views; track v.value) {
          <button type="button" [attr.aria-pressed]="view().value === v.value" (click)="go({ vue: v.value, page: null })">
            {{ v.label }}
            @if (v.count && api.counts.hasValue()) {
              <span class="num count">{{ api.counts.value()[v.count] }}</span>
            }
          </button>
        }
      </div>
      <app-data-table caption="Relances" [columns]="columns()" [rows]="shown()?.items" [loading]="list.isLoading()" [error]="list.error()" (retry)="list.reload()">
        <ng-template appCell="scheduledAt" let-f>
          <span class="num nowrap" [class.late]="view().value === 'OVERDUE'">{{ f.scheduledAt | date: "EEE d MMM, HH:mm" }}</span>
        </ng-template>
        <ng-template appCell="leadName" let-f>
          <a class="name" [routerLink]="['/prospects', f.leadId]">{{ f.leadName }}</a>
          @if (f.leadPhone) {
            <a class="phone num" [href]="'tel:' + f.leadPhone">{{ phone(f.leadPhone) }}</a>
          }
        </ng-template>
        <ng-template appCell="leadStatus" let-f><app-status [status]="f.leadStatus" /></ng-template>
        <ng-template appCell="note" let-f><span class="note">{{ f.note }}</span></ng-template>
        <ng-template appCell="status" let-f>
          <span class="tag" [class.tag-success]="f.status === 'DONE'">{{ f.status === 'DONE' ? 'Effectuée' : 'Annulée' }}</span>
        </ng-template>
        <ng-template appCell="actions" let-f>
          <div class="row">
            <button type="button" class="btn btn-line btn-small" (click)="close(f, 'DONE')"><app-icon name="check" [size]="16" />Effectuée</button>
            <button type="button" class="icon-btn" (click)="move(f)" [attr.aria-label]="'Déplacer la relance de ' + f.leadName" title="Déplacer"><app-icon name="calendar" [size]="18" /></button>
            <button type="button" class="icon-btn" (click)="close(f, 'CANCELLED')" [attr.aria-label]="'Annuler la relance de ' + f.leadName" title="Annuler"><app-icon name="close" [size]="18" /></button>
          </div>
        </ng-template>
        <app-empty icon="calendar" [heading]="view().empty" text="Programmez une relance depuis la fiche d’un prospect pour la retrouver ici le jour venu." />
      </app-data-table>
      @if (shown(); as p) {
        @if (p.total > p.size) {
          <app-paginator [page]="p.page" [size]="p.size" [total]="p.total" (pageChange)="go({ page: $event || null })" />
        }
      }
    </div>
  `,
  styles: `
    .panel {
      overflow: clip;
    }
    .tabs {
      padding-inline: 10px;
    }
    .count {
      margin-inline-start: 6px;
      color: var(--text-2);
      font-weight: 400;
    }
    .name {
      padding-block: 3px;
      display: block;
      font-weight: 600;
      text-decoration: none;
      white-space: nowrap;
    }
    .name:hover {
      text-decoration: underline;
    }
    .phone {
      display: inline-block;
      padding-block: 3px;
      color: var(--text-2);
      font-size: 0.875rem;
      text-decoration: none;
      white-space: nowrap;
    }
    .note {
      display: -webkit-box;
      max-width: 42ch;
      overflow: hidden;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
    }
    .late {
      color: var(--danger);
      font-weight: 600;
    }
    .row {
      display: flex;
      justify-content: flex-end;
      gap: 4px;
    }
    select {
      min-width: 190px;
    }
    @media (max-width: 560px) {
      .row {
        flex-direction: column;
        align-items: flex-end;
      }
    }
  `,
})
export default class FollowUpList {
  readonly vue = input<string>();
  readonly responsable = input<string>();
  readonly page = input<string>();

  private readonly router = inject(Router);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);
  protected readonly api = inject(FollowUpsApi);
  protected readonly auth = inject(AuthService);

  protected readonly views = VIEWS;
  protected readonly phone = formatPhone;
  /** Without a choice, opens on what is late if there is any, otherwise on today. */
  protected readonly view = computed(() => {
    const late = this.api.counts.hasValue() && this.api.counts.value().overdue > 0;
    return VIEWS.find((v) => v.value === this.vue()) ?? (late ? VIEWS[0] : VIEWS[1]);
  });
  protected readonly columns = computed<Column[]>(() => [
    { key: 'scheduledAt', label: 'Prévue le' },
    { key: 'leadName', label: 'Prospect' },
    { key: 'leadStatus', label: 'Statut', from: 760 },
    { key: 'note', label: 'À se rappeler', from: 960 },
    { key: 'assignedUserName', label: 'Confiée à', from: 960 },
    this.view().value === 'HISTORY' ? { key: 'status', label: 'Résultat' } : { key: 'actions', label: 'Action', align: 'end' },
  ]);
  protected readonly list = httpResource<Page<FollowUp>>(() => ({
    url: '/api/admin/follow-ups',
    params: query({ bucket: this.view().value, assignedUserId: this.responsable(), page: this.page(), size: 25 }),
  }));
  protected readonly shown = linkedSignal<Page<FollowUp> | undefined, Page<FollowUp> | undefined>({
    source: () => (this.list.hasValue() ? this.list.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly team = httpResource<UserOption[]>(() => (this.auth.can('LEADS_ASSIGN') ? '/api/admin/users/assignable' : undefined), {
    defaultValue: [],
  });

  protected value = (e: Event) => (e.target as HTMLSelectElement).value || null;

  protected go(queryParams: Record<string, unknown>) {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }

  protected close(f: FollowUp, status: 'DONE' | 'CANCELLED') {
    this.api.update(f.id, { status }).subscribe({
      next: () => this.refresh(status === 'DONE' ? `Relance de ${f.leadName} effectuée.` : `Relance de ${f.leadName} annulée.`),
      error: (e) => this.toasts.failed(e),
    });
  }

  protected async move(f: FollowUp) {
    const data: ScheduleData = { leadId: f.leadId, leadName: f.leadName, assignedUserId: f.assignedUserId, followUp: f };
    if (await this.dialogs.open<FollowUp, ScheduleData>(ScheduleDialog, 'Déplacer la relance', data)) this.refresh('Relance déplacée.');
  }

  private refresh(message: string) {
    this.toasts.done(message);
    this.list.reload();
    this.api.counts.reload();
  }
}
