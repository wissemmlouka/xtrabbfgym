import { DatePipe, PercentPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { Campaign } from '../../core/models';
import { sourceLabel } from '../../core/models/labels';
import { Dialogs } from '../../shared/ui/dialogs';
import { Cell, Column, DataTable } from '../../shared/ui/data-table';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Empty } from '../../shared/ui/state';
import { ToastService } from '../../shared/ui/toasts';
import { CampaignDialog } from './campaign-dialog';
import { CampaignsApi } from './campaigns.api';

@Component({
  selector: 'app-campaign-list',
  imports: [RouterLink, DatePipe, PercentPipe, PageHeader, DataTable, Cell, Empty, Icon],
  template: `
    <app-page-header heading="Campagnes" text="Publiez le lien de suivi dans vos annonces, vos stories ou vos QR codes : chaque demande reçue par ce lien est rattachée à la campagne.">
      <button type="button" class="btn btn-primary" (click)="edit()"><app-icon name="plus" [size]="18" />Nouvelle campagne</button>
    </app-page-header>
    <div class="panel">
      <app-data-table caption="Campagnes" [columns]="columns" [rows]="list.hasValue() ? list.value() : undefined" [loading]="list.isLoading()" [error]="list.error()" (retry)="list.reload()">
        <ng-template appCell="name" let-c>
          <button type="button" class="name" (click)="edit(c)">{{ c.name }}</button>
          <span class="second">{{ sourceLabel(c.source) }}, {{ c.medium }}</span>
        </ng-template>
        <ng-template appCell="period" let-c>
          @if (c.startDate || c.endDate) {
            <span class="nowrap">{{ c.startDate ? (c.startDate | date: 'd MMM' : 'UTC') : '…' }} au {{ c.endDate ? (c.endDate | date: 'd MMM yyyy' : 'UTC') : '…' }}</span>
          } @else {
            <span class="muted">Sans date</span>
          }
        </ng-template>
        <ng-template appCell="active" let-c><span class="tag" [class.tag-success]="c.active">{{ c.active ? 'En cours' : 'Terminée' }}</span></ng-template>
        <ng-template appCell="leads" let-c><a routerLink="/prospects" [queryParams]="{ campagne: c.id }">{{ c.leads }}</a></ng-template>
        <ng-template appCell="rate" let-c>{{ c.leads ? (c.converted / c.leads | percent) : '' }}</ng-template>
        <ng-template appCell="actions" let-c>
          <div class="row">
            <button type="button" class="btn btn-line btn-small" (click)="copy(c)"><app-icon name="copy" [size]="16" />Copier le lien</button>
            <button type="button" class="icon-btn" (click)="edit(c)" [attr.aria-label]="'Modifier : ' + c.name"><app-icon name="note" [size]="18" /></button>
            <button type="button" class="icon-btn" (click)="remove(c)" [attr.aria-label]="'Supprimer : ' + c.name"><app-icon name="trash" [size]="18" /></button>
          </div>
        </ng-template>
        <app-empty icon="megaphone" heading="Aucune campagne" text="Créez une campagne par publicité ou par publication pour savoir laquelle amène des inscrits." />
      </app-data-table>
    </div>
  `,
  styles: `
    .panel {
      overflow: clip;
    }
    .name {
      padding: 0;
      border: 0;
      background: none;
      font-weight: 600;
      text-align: start;
    }
    .name:hover {
      text-decoration: underline;
    }
    .second {
      display: block;
      color: var(--text-2);
      font-size: 0.875rem;
    }
    .row {
      display: flex;
      justify-content: flex-end;
      gap: 4px;
    }
  `,
})
export default class CampaignList {
  private readonly api = inject(CampaignsApi);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);
  protected readonly sourceLabel = sourceLabel;
  protected readonly list = httpResource<Campaign[]>(() => this.api.url);
  protected readonly columns: Column[] = [
    { key: 'name', label: 'Campagne' },
    { key: 'period', label: 'Période', from: 960 },
    { key: 'active', label: 'État', from: 760 },
    { key: 'leads', label: 'Demandes', align: 'end' },
    { key: 'qualified', label: 'Qualifiés', align: 'end', from: 760 },
    { key: 'converted', label: 'Inscrits', align: 'end' },
    { key: 'rate', label: 'Taux', align: 'end', from: 960 },
    { key: 'actions', label: 'Lien de suivi', align: 'end' },
  ];

  protected async edit(c?: Campaign) {
    if (!(await this.dialogs.open<Campaign, Campaign | undefined>(CampaignDialog, 'Campagne', c))) return;
    this.list.reload();
    this.toasts.done('Campagne enregistrée.');
  }

  protected async copy(c: Campaign) {
    try {
      await navigator.clipboard.writeText(c.trackingUrl);
      this.toasts.done('Lien copié.');
    } catch {
      // Clipboard access can be refused: show the link so it can be copied by hand.
      await this.dialogs.confirm({ title: 'Lien de suivi', text: c.trackingUrl, action: 'Fermer' });
    }
  }

  protected async remove(c: Campaign) {
    const ok = await this.dialogs.confirm({
      title: 'Supprimer cette campagne ?',
      text: `« ${c.name} » disparaîtra des rapports. Les prospects déjà reçus sont conservés.`,
      action: 'Supprimer',
      danger: true,
    });
    if (!ok) return;
    this.api.remove(c.id).subscribe({
      next: () => {
        this.list.reload();
        this.toasts.done('Campagne supprimée.');
      },
      error: (e) => this.toasts.failed(e),
    });
  }
}
