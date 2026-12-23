import { DecimalPipe, PercentPipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import type { Bucket, Dashboard } from '../../core/models';
import { sourceLabel, STATUSES } from '../../core/models/labels';
import { TrendChart } from '../../shared/charts/trend-chart';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { Empty, LoadError } from '../../shared/ui/state';
import { StatusBadge } from '../../shared/ui/status-badge';
import { clubDay } from '../../shared/util/dates';
import { FollowUpsApi } from '../follow-ups/follow-ups.api';

const PRESETS = [
  { label: 'Aujourd’hui', days: 1 },
  { label: '7 jours', days: 7 },
  { label: '30 jours', days: 30 },
  { label: '90 jours', days: 90 },
];
const BUCKETS: { label: string; value: Bucket }[] = [
  { label: 'Jour', value: 'DAY' },
  { label: 'Semaine', value: 'WEEK' },
  { label: 'Mois', value: 'MONTH' },
];

@Component({
  selector: 'app-overview',
  imports: [RouterLink, DecimalPipe, PercentPipe, PageHeader, TrendChart, StatusBadge, Icon, Empty, LoadError],
  templateUrl: './overview.html',
  styleUrl: './overview.css',
})
export default class Overview {
  private readonly auth = inject(AuthService);
  protected readonly followUps = inject(FollowUpsApi);

  protected readonly presets = PRESETS;
  protected readonly buckets = BUCKETS;
  protected readonly statuses = STATUSES;
  protected readonly sourceLabel = sourceLabel;
  protected readonly today = clubDay();

  protected readonly from = signal(clubDay(-29));
  protected readonly to = signal(this.today);
  protected readonly days = computed(() => Math.round((Date.parse(this.to()) - Date.parse(this.from())) / 86_400_000) + 1);
  /** Follows the length of the period until someone picks another grouping. */
  protected readonly bucket = linkedSignal<Bucket>(() => (this.days() <= 45 ? 'DAY' : this.days() <= 200 ? 'WEEK' : 'MONTH'));

  protected readonly report = httpResource<Dashboard>(() =>
    this.days() > 0 ? { url: '/api/admin/dashboard', params: { from: this.from(), to: this.to(), bucket: this.bucket() } } : undefined,
  );
  /** Keeps the last figures on screen while the next ones load. */
  protected readonly data = linkedSignal<Dashboard | undefined, Dashboard | undefined>({
    source: () => (this.report.hasValue() ? this.report.value() : undefined),
    computation: (next, previous) => next ?? previous?.value,
  });
  protected readonly wholeTeam = computed(() => this.auth.can('REPORTS_VIEW'));
  protected readonly counts = computed(() => (this.followUps.counts.hasValue() ? this.followUps.counts.value() : undefined));

  protected readonly change = computed(() => {
    const d = this.data();
    if (!d) return '';
    const diff = d.total - d.previousTotal;
    const before = d.previousTotal === 0 ? 'aucune sur la période précédente' : `${d.previousTotal} sur la période précédente`;
    return diff === 0 ? `Autant que sur la période précédente` : `${diff > 0 ? '+' : '−'}${Math.abs(diff)}, contre ${before}`;
  });
  protected readonly sources = computed(() => {
    const all = this.data()?.sources ?? [];
    if (all.length <= 7) return all;
    const rest = all.slice(6).reduce(
      (o, s) => ({ ...o, leads: o.leads + s.leads, qualified: o.qualified + s.qualified, converted: o.converted + s.converted }),
      { source: 'Autres canaux', leads: 0, qualified: 0, converted: 0 },
    );
    return [...all.slice(0, 6), rest];
  });
  protected readonly topSource = computed(() => Math.max(1, ...this.sources().map((s) => s.leads)));
  protected readonly topStatus = computed(() => Math.max(1, ...Object.values(this.data()?.byStatus ?? {})));

  protected hasConversions = (d: Dashboard) => d.trend.some((p) => p.converted);

  protected preset(days: number) {
    this.to.set(this.today);
    this.from.set(clubDay(1 - days));
  }

  protected isPreset = (days: number) => this.to() === this.today && this.days() === days;

  protected setDate(which: 'from' | 'to', value: string) {
    if (!value) return;
    this[which].set(value);
  }
}
