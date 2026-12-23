import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import type { Permission, Role, RoleCode, TeamMember } from '../../core/models';
import { PERMISSION_LABELS, ROLE_LABELS } from '../../core/models/labels';
import { Dialogs } from '../../shared/ui/dialogs';
import { Cell, Column, DataTable } from '../../shared/ui/data-table';
import { Icon } from '../../shared/ui/icon';
import { PageHeader } from '../../shared/ui/page-header';
import { ToastService } from '../../shared/ui/toasts';
import { PasswordDialog } from './password-dialog';
import { UserDialog } from './user-dialog';
import { UsersApi } from './users.api';

/** Rights a manager may be given. Users and the journal stay with administrators. */
const CONFIGURABLE: Permission[] = [
  'LEADS_READ_ALL',
  'LEADS_ASSIGN',
  'LEADS_EXPORT',
  'LEADS_ERASE',
  'REPORTS_VIEW',
  'CONTENT_MANAGE',
  'SETTINGS_MANAGE',
  'CAMPAIGNS_MANAGE',
];

@Component({
  selector: 'app-user-list',
  imports: [DatePipe, PageHeader, DataTable, Cell, Icon],
  template: `
    <app-page-header heading="Équipe">
      <button type="button" class="btn btn-primary" (click)="edit()"><app-icon name="plus" [size]="18" />Ajouter une personne</button>
    </app-page-header>
    <div class="panel">
      <app-data-table caption="Équipe" [columns]="columns" [rows]="list.hasValue() ? list.value() : undefined" [loading]="list.isLoading()" [error]="list.error()" (retry)="list.reload()">
        <ng-template appCell="fullName" let-u>
          <button type="button" class="name" (click)="edit(u)">{{ u.fullName }}</button>
          @if (u.id === auth.user()?.id) {
            <span class="muted you">(vous)</span>
          }
          <span class="second">{{ u.email }}</span>
        </ng-template>
        <ng-template appCell="roles" let-u>{{ role(u) }}</ng-template>
        <ng-template appCell="enabled" let-u>
          <span class="tag" [class.tag-success]="u.enabled && !u.mustChangePassword" [class.tag-warning]="u.enabled && u.mustChangePassword">{{ !u.enabled ? 'Désactivé' : u.mustChangePassword ? 'Mot de passe à changer' : 'Actif' }}</span>
        </ng-template>
        <ng-template appCell="lastLoginAt" let-u><span class="num nowrap">{{ u.lastLoginAt ? (u.lastLoginAt | date: 'd MMM yyyy, HH:mm') : 'Jamais' }}</span></ng-template>
        <ng-template appCell="actions" let-u>
          <button type="button" class="btn btn-quiet btn-small" (click)="edit(u)" [attr.aria-label]="'Modifier ' + u.fullName">Modifier</button>
          @if (u.id !== auth.user()?.id) {
            <button type="button" class="btn btn-quiet btn-small" (click)="reset(u)" [attr.aria-label]="'Nouveau mot de passe pour ' + u.fullName">Nouveau mot de passe</button>
          }
        </ng-template>
      </app-data-table>
    </div>

    <section class="panel pad rights" aria-labelledby="rights">
      <h2 id="rights">Droits du rôle Responsable</h2>
      <p class="muted">Un administrateur a tous les droits. Un commercial ne voit que ses propres prospects.</p>
      <div class="list">
        @for (p of configurable; track p) {
          <label class="check"><input type="checkbox" [checked]="chosen().has(p)" [disabled]="!roles.hasValue()" (change)="toggle(p)" />{{ labels[p] }}</label>
        }
      </div>
      <button type="button" class="btn btn-line" [disabled]="!changed() || saving()" (click)="saveRights()">Enregistrer ces droits</button>
    </section>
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
    }
    .name:hover {
      text-decoration: underline;
    }
    .you {
      margin-inline-start: 6px;
    }
    .second {
      display: block;
      color: var(--text-2);
      font-size: 0.875rem;
    }
    .rights {
      margin-block-start: 16px;
    }
    .rights p {
      margin-block: 6px 18px;
    }
    .list {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
      gap: 12px 24px;
      margin-block-end: 20px;
    }
  `,
})
export default class UserList {
  private readonly api = inject(UsersApi);
  private readonly dialogs = inject(Dialogs);
  private readonly toasts = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly labels = PERMISSION_LABELS;
  protected readonly configurable = CONFIGURABLE;
  protected readonly list = httpResource<TeamMember[]>(() => this.api.url);
  protected readonly roles = httpResource<Role[]>(() => `${this.api.url}/roles`);
  protected readonly columns: Column[] = [
    { key: 'fullName', label: 'Nom' },
    { key: 'roles', label: 'Rôle' },
    { key: 'enabled', label: 'Compte' },
    { key: 'lastLoginAt', label: 'Dernière connexion', from: 960 },
    { key: 'actions', label: 'Action', align: 'end' },
  ];

  private readonly granted = computed(() => {
    const manager = this.roles.hasValue() ? this.roles.value().find((r) => r.code === 'MANAGER') : undefined;
    return new Set((manager?.permissions ?? []).filter((p) => CONFIGURABLE.includes(p)));
  });
  protected readonly chosen = linkedSignal(() => new Set(this.granted()));
  protected readonly changed = computed(() => {
    const [a, b] = [this.granted(), this.chosen()];
    return a.size !== b.size || [...a].some((p) => !b.has(p));
  });
  protected readonly saving = signal(false);

  protected role = (u: TeamMember) => u.roles.map((r: RoleCode) => ROLE_LABELS[r]).join(', ');

  protected async edit(u?: TeamMember) {
    const saved = await this.dialogs.open<TeamMember, TeamMember | undefined>(UserDialog, u ? 'Modifier un compte' : 'Ajouter une personne', u);
    if (!saved) return;
    this.list.reload();
    this.toasts.done(u ? 'Compte modifié.' : `Compte créé. Transmettez le mot de passe provisoire à ${saved.fullName}.`);
  }

  protected async reset(u: TeamMember) {
    if (!(await this.dialogs.open<boolean, TeamMember>(PasswordDialog, 'Nouveau mot de passe provisoire', u))) return;
    this.list.reload();
    this.toasts.done('Mot de passe remplacé.');
  }

  protected toggle(p: Permission) {
    this.chosen.update((s) => {
      const next = new Set(s);
      if (!next.delete(p)) next.add(p);
      return next;
    });
  }

  protected saveRights() {
    this.saving.set(true);
    this.api.setManagerPermissions([...this.chosen()]).subscribe({
      next: () => {
        this.saving.set(false);
        this.roles.reload();
        this.toasts.done('Droits enregistrés. Les responsables connectés devront se reconnecter.');
      },
      error: (e) => {
        this.saving.set(false);
        this.toasts.failed(e);
      },
    });
  }
}
