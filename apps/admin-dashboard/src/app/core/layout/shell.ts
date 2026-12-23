import { A11yModule } from '@angular/cdk/a11y';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { FollowUpsApi } from '../../features/follow-ups/follow-ups.api';
import { Brand } from '../../shared/ui/brand';
import { Icon, IconName } from '../../shared/ui/icon';
import { ToastService } from '../../shared/ui/toasts';
import { AuthService } from '../auth/auth.service';
import type { Permission } from '../models';
import { ROLE_LABELS } from '../models/labels';

interface Entry {
  path: string;
  label: string;
  icon: IconName;
  needs?: Permission;
}

const GROUPS: { label: string; entries: Entry[] }[] = [
  {
    label: 'Commercial',
    entries: [
      { path: '/', label: 'Vue d’ensemble', icon: 'overview' },
      { path: '/prospects', label: 'Prospects', icon: 'people' },
      { path: '/relances', label: 'Relances', icon: 'calendar' },
      { path: '/campagnes', label: 'Campagnes', icon: 'megaphone', needs: 'CAMPAIGNS_MANAGE' },
    ],
  },
  {
    label: 'Site public',
    entries: [
      { path: '/contenu', label: 'Contenu', icon: 'page', needs: 'CONTENT_MANAGE' },
      { path: '/reglages', label: 'Réglages', icon: 'sliders', needs: 'SETTINGS_MANAGE' },
    ],
  },
  {
    label: 'Administration',
    entries: [
      { path: '/equipe', label: 'Équipe', icon: 'team', needs: 'USERS_MANAGE' },
      { path: '/journal', label: 'Journal', icon: 'journal', needs: 'AUDIT_VIEW' },
    ],
  },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, A11yModule, Brand, Icon],
  templateUrl: './shell.html',
  styleUrl: './shell.css',
  host: { '(document:keydown.escape)': 'open.set(false)' },
})
export default class Shell {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  protected readonly followUps = inject(FollowUpsApi);

  protected readonly open = signal(false);
  protected readonly groups = computed(() =>
    GROUPS.map((g) => ({ ...g, entries: g.entries.filter((e) => !e.needs || this.auth.can(e.needs)) })).filter((g) => g.entries.length),
  );
  protected readonly role = computed(() => this.auth.user()?.roles.map((r) => ROLE_LABELS[r]).join(', '));
  /** Overdue and today's follow-ups: what is waiting for this person right now. */
  protected readonly due = computed(() => {
    const c = this.followUps.counts.hasValue() ? this.followUps.counts.value() : undefined;
    return c ? c.overdue + c.today : 0;
  });

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(),
      )
      .subscribe(() => {
        this.open.set(false);
        this.followUps.counts.reload();
      });
  }

  protected logout() {
    this.auth.logout().subscribe({
      next: () => void this.router.navigate(['/connexion']),
      error: (e) => this.toasts.failed(e),
    });
  }
}
