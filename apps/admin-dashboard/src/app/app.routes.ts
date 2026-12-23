import { Routes } from '@angular/router';
import { hasSession, needs, signedIn, signedOut } from './core/auth/guards';

export const routes: Routes = [
  { path: 'connexion', title: 'Connexion', canActivate: [signedOut], loadComponent: () => import('./features/account/login') },
  { path: 'mot-de-passe', title: 'Mot de passe', canActivate: [hasSession], loadComponent: () => import('./features/account/change-password') },
  {
    path: '',
    canActivate: [signedIn],
    loadComponent: () => import('./core/layout/shell'),
    children: [
      { path: '', pathMatch: 'full', title: 'Vue d’ensemble', loadComponent: () => import('./features/overview/overview') },
      { path: 'prospects', title: 'Prospects', loadComponent: () => import('./features/leads/lead-list') },
      { path: 'prospects/:id', title: 'Fiche prospect', loadComponent: () => import('./features/leads/lead-detail') },
      { path: 'relances', title: 'Relances', loadComponent: () => import('./features/follow-ups/follow-up-list') },
      { path: 'campagnes', title: 'Campagnes', canActivate: [needs('CAMPAIGNS_MANAGE')], loadComponent: () => import('./features/campaigns/campaign-list') },
      { path: 'contenu', pathMatch: 'full', redirectTo: 'contenu/activites' },
      { path: 'contenu/:module', title: 'Contenu du site', canActivate: [needs('CONTENT_MANAGE')], loadComponent: () => import('./features/content/content-page') },
      { path: 'reglages', title: 'Réglages du site', canActivate: [needs('SETTINGS_MANAGE')], loadComponent: () => import('./features/settings/settings-page') },
      { path: 'equipe', title: 'Équipe', canActivate: [needs('USERS_MANAGE')], loadComponent: () => import('./features/users/user-list') },
      { path: 'journal', title: 'Journal', canActivate: [needs('AUDIT_VIEW')], loadComponent: () => import('./features/audit/audit-list') },
      { path: 'acces-refuse', title: 'Accès refusé', loadComponent: () => import('./features/errors/forbidden') },
      { path: '**', title: 'Page introuvable', loadComponent: () => import('./features/errors/not-found') },
    ],
  },
];
