import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import type { AuditEntry, LeadStatus, Page, Permission, RoleCode } from '../../core/models';
import { AUDIT_LABELS, PERMISSION_LABELS, ROLE_LABELS, STATUS_LABELS } from '../../core/models/labels';
import { Cell, Column, DataTable } from '../../shared/ui/data-table';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Empty } from '../../shared/ui/state';
import { query } from '../../shared/util/query';

const WORDS: Record<string, string> = {
  ...STATUS_LABELS,
  ...ROLE_LABELS,
  ...PERMISSION_LABELS,
} satisfies Record<LeadStatus | RoleCode | Permission, string>;

@Component({
  selector: 'app-audit-list',
  imports: [DatePipe, RouterLink, PageHeader, DataTable, Cell, Paginator, Empty],
  template: `
    <app-page-header heading="Journal" text="Les actions importantes, avec leur auteur. Le journal ne peut être ni modifié ni effacé depuis cette application.">
      <select class="control" aria-label="Type d’action" (change)="go({ action: value($event), page: null })">
        <option value="">Toutes les actions</option>
        @for (a of actions; track a[0]) {
          <option [value]="a[0]" [selected]="a[0] === action()">{{ a[1] }}</option>
        }
      </select>
    </app-page-header>
    <div class="panel">
      <app-data-table caption="Journal" [columns]="columns" [rows]="entries()?.items" [loading]="list.isLoading()" [error]="list.error()" (retry)="list.reload()">
        <ng-template appCell="createdAt" let-e><span class="num nowrap">{{ e.createdAt | date: 'd MMM yyyy, HH:mm' }}</span></ng-template>
        <ng-template appCell="userName" let-e>{{ e.userName ?? 'Système' }}</ng-template>
        <ng-template appCell="action" let-e>
          @if (e.entityType === 'LEAD' && e.entityId && e.action !== 'LEAD_DELETED') {
            <a [routerLink]="['/prospects', e.entityId]">{{ label(e.action) }}</a>
          } @else {
            {{ label(e.action) }}
          }
        </ng-template>
        <ng-template appCell="details" let-e><span class="muted">{{ describe(e.details) }}</span></ng-template>
        <app-empty icon="journal" heading="Rien à afficher" text="Les changements de statut, de prix, de contenu et de droits apparaîtront ici." />
      </app-data-table>
      @if (entries(); as p) {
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
    .muted {
      overflow-wrap: anywhere;
    }
  `,
})
export default class AuditList {
  readonly action = input<string>();
  readonly page = input<string>();
  private readonly router = inject(Router);

  protected readonly actions = Object.entries(AUDIT_LABELS).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  protected readonly columns: Column[] = [
    { key: 'createdAt', label: 'Date', width: '170px' },
    { key: 'userName', label: 'Auteur' },
    { key: 'action', label: 'Action' },
    { key: 'details', label: 'Détail', from: 760 },
  ];
  protected readonly list = httpResource<Page<AuditEntry>>(() => ({
    url: '/api/admin/audit',
    params: query({ action: this.action(), page: this.page(), size: 50 }),
  }));
  protected readonly entries = computed(() => (this.list.hasValue() ? this.list.value() : undefined));

  protected label = (a: string) => AUDIT_LABELS[a] ?? a;
  protected value = (e: Event) => (e.target as HTMLSelectElement).value || null;

  protected go(queryParams: Record<string, unknown>) {
    void this.router.navigate([], { queryParams, queryParamsHandling: 'merge' });
  }

  protected describe(details: Record<string, unknown> | null): string {
    if (!details) return '';
    const word = (v: unknown): string => (Array.isArray(v) ? v.map(word).join(', ') : v === null || v === undefined ? 'vide' : (WORDS[String(v)] ?? String(v)));
    if ('from' in details && 'to' in details) return `${word(details['from'])}, puis ${word(details['to'])}`;
    return Object.values(details).map(word).join(', ');
  }
}
