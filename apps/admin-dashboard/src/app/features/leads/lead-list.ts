import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Params, Router, RouterLink } from '@angular/router';
import { debounceTime, distinctUntilChanged } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import type { LeadRow, LeadStatus, Page, UserOption } from '../../core/models';
import { formatPhone, OBJECTIVE_LABELS, DURATION_LABELS, sourceLabel, STATUS_LABELS, STATUSES } from '../../core/models/labels';
import { Cell, Column, DataTable, Sort } from '../../shared/ui/data-table';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Paginator } from '../../shared/ui/paginator';
import { Empty } from '../../shared/ui/state';
import { StatusBadge } from '../../shared/ui/status-badge';
import { query } from '../../shared/util/query';
import { LeadsApi } from './leads.api';

const PAGE_SIZE = 25;

/** Every filter lives in the address: a filtered list can be bookmarked, shared, and survives the back button. */
@Component({
  selector: 'app-lead-list',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, PageHeader, DataTable, Cell, StatusBadge, Paginator, Empty, Icon],
  templateUrl: './lead-list.html',
  styleUrl: './lead-list.css',
})
export default class LeadList {
  readonly q = input<string>();
  readonly statut = input<LeadStatus>();
  readonly source = input<string>();
  readonly responsable = input<string>();
  readonly du = input<string>();
  readonly au = input<string>();
  readonly campagne = input<string>();
  readonly tri = input<string>();
  readonly page = input<string>();

  private readonly router = inject(Router);
  protected readonly auth = inject(AuthService);

  protected readonly statuses = STATUSES;
  protected readonly statusLabels = STATUS_LABELS;
  protected readonly objectives: Record<string, string> = OBJECTIVE_LABELS;
  protected readonly durations: Record<string, string> = DURATION_LABELS;
  protected readonly sourceLabel = sourceLabel;
  protected readonly phone = formatPhone;
  protected readonly size = PAGE_SIZE;
  protected readonly search = new FormControl('', { nonNullable: true });

  protected readonly columns: Column[] = [
    { key: 'fullName', label: 'Nom', sortable: true },
    { key: 'phoneNumber', label: 'Téléphone' },
    { key: 'wish', label: 'Souhait', from: 1160 },
    { key: 'source', label: 'Canal', sortable: true, from: 760 },
    { key: 'assignedUserName', label: 'Responsable', sortable: true, from: 960 },
    { key: 'status', label: 'Statut', sortable: true },
    { key: 'createdAt', label: 'Reçue le', sortable: true },
    { key: 'lastInteractionAt', label: 'Dernier échange', sortable: true, from: 1160 },
    { key: 'nextFollowUpAt', label: 'Relance', sortable: true, from: 760 },
  ];
  protected readonly sort = computed<Sort>(() => {
    const [key, direction] = (this.tri() ?? 'createdAt.desc').split('.');
    return { key, direction: direction === 'asc' ? 'asc' : 'desc' };
  });
  protected readonly pageIndex = computed(() => Math.max(0, (Number(this.page()) || 1) - 1));

  private readonly filters = computed(() => ({
    q: this.q(),
    status: this.statut(),
    source: this.source(),
    campaignId: this.campagne(),
    assignedUserId: this.responsable() === 'aucun' ? undefined : this.responsable(),
    unassigned: this.responsable() === 'aucun',
    from: this.du(),
    to: this.au(),
  }));
  protected readonly filtered = computed(() => Object.values(this.filters()).some(Boolean));
  protected readonly exportUrl = computed(() => `${LeadsApi.URL}/export?${query({ ...this.filters(), sort: this.sort().key, direction: this.sort().direction })}`);

  protected readonly leads = httpResource<Page<LeadRow>>(() => ({
    url: LeadsApi.URL,
    params: query({ ...this.filters(), sort: this.sort().key, direction: this.sort().direction, page: this.pageIndex(), size: PAGE_SIZE }),
  }));
  protected readonly shown = linkedSignal<Page<LeadRow> | undefined, Page<LeadRow> | undefined>({
    source: () => (this.leads.hasValue() ? this.leads.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly sources = httpResource<string[]>(() => `${LeadsApi.URL}/sources`, { defaultValue: [] });
  protected readonly team = httpResource<UserOption[]>(() => (this.auth.can('LEADS_ASSIGN') ? '/api/admin/users/assignable' : undefined), {
    defaultValue: [],
  });
  protected readonly now = Date.now();

  constructor() {
    this.search.valueChanges
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed())
      .subscribe((q) => this.go({ q: q.trim() || null }));
  }

  ngOnInit() {
    this.search.setValue(this.q() ?? '', { emitEvent: false });
  }

  /** Changing a filter goes back to the first page. */
  protected go(params: Params) {
    void this.router.navigate([], { queryParams: { page: null, ...params }, queryParamsHandling: 'merge', replaceUrl: 'q' in params });
  }

  protected value = (e: Event) => (e.target as HTMLInputElement).value || null;

  protected clear() {
    this.search.setValue('', { emitEvent: false });
    void this.router.navigate([], { queryParams: { tri: this.tri() } });
  }

  protected late = (at: string) => Date.parse(at) < this.now;
}
