import type { ActivityType, FitnessObjective, LeadStatus, MembershipDuration, Permission, RequestType, RoleCode } from '.';

export const STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'INTERESTED', 'VISIT_BOOKED', 'CONVERTED', 'LOST'];
export const STATUS_LABELS: Record<LeadStatus, string> = {
  NEW: 'Nouveau',
  CONTACTED: 'Contacté',
  INTERESTED: 'Intéressé',
  VISIT_BOOKED: 'Visite réservée',
  CONVERTED: 'Inscrit',
  LOST: 'Perdu',
};
export const OBJECTIVE_LABELS: Record<FitnessObjective, string> = {
  MUSCLE_GAIN: 'Prise de muscle',
  STRENGTH: 'Force',
  WEIGHT_LOSS: 'Perte de poids',
  ENDURANCE: 'Cardio et endurance',
  FITNESS: 'Remise en forme',
  WELLBEING: 'Bien-être général',
  OTHER: 'Autre',
};
export const DURATION_LABELS: Record<MembershipDuration, string> = {
  ONE_MONTH: '1 mois',
  THREE_MONTHS: '3 mois',
  SIX_MONTHS: '6 mois',
  TWELVE_MONTHS: '12 mois',
  UNDECIDED: 'Pas encore décidé',
};
export const REQUEST_LABELS: Record<RequestType, string> = {
  LAUNCH_OFFER: 'Informations d’ouverture',
  VISIT: 'Visite du club',
  MEMBERSHIP: 'Abonnement',
};
export const ACTIVITY_LABELS: Record<ActivityType, string> = {
  CREATED: 'Demande reçue du site',
  RESUBMITTED: 'Nouvelle demande de la même personne',
  STATUS_CHANGED: 'Statut modifié',
  ASSIGNED: 'Attribution modifiée',
  NOTE: 'Note',
  CALL: 'Appel',
  WHATSAPP: 'Échange WhatsApp',
  FOLLOW_UP_SCHEDULED: 'Relance programmée',
  FOLLOW_UP_UPDATED: 'Relance modifiée',
  FOLLOW_UP_DONE: 'Relance effectuée',
  FOLLOW_UP_CANCELLED: 'Relance annulée',
  ANONYMIZED: 'Fiche anonymisée',
};
export const ROLE_LABELS: Record<RoleCode, string> = { ADMIN: 'Administrateur', MANAGER: 'Responsable', SALES_AGENT: 'Commercial' };
export const PERMISSION_LABELS: Record<Permission, string> = {
  LEADS_READ_ALL: 'Voir tous les prospects',
  LEADS_ASSIGN: 'Attribuer les prospects',
  LEADS_EXPORT: 'Exporter les prospects',
  LEADS_ERASE: 'Anonymiser ou supprimer un prospect',
  REPORTS_VIEW: 'Voir les résultats de toute l’équipe',
  CONTENT_MANAGE: 'Modifier le contenu du site',
  SETTINGS_MANAGE: 'Modifier les réglages du site',
  CAMPAIGNS_MANAGE: 'Gérer les campagnes',
  USERS_MANAGE: 'Gérer les utilisateurs',
  AUDIT_VIEW: 'Consulter le journal',
};
export const AUDIT_LABELS: Record<string, string> = {
  LEAD_STATUS_CHANGED: 'Statut d’un prospect modifié',
  LEAD_ASSIGNED: 'Prospect attribué',
  LEAD_ANONYMIZED: 'Prospect anonymisé',
  LEAD_DELETED: 'Prospect supprimé',
  LEADS_EXPORTED: 'Prospects exportés',
  LEADS_RETENTION_APPLIED: 'Anciennes fiches anonymisées',
  MEMBERSHIP_PRICE_CHANGED: 'Tarif modifié',
  CONTENT_PUBLISHED: 'Contenu publié',
  CONTENT_UNPUBLISHED: 'Contenu retiré du site',
  CONTENT_DELETED: 'Contenu supprimé',
  SETTINGS_CHANGED: 'Réglages modifiés',
  SETTING_VERIFIED: 'Information confirmée',
  SETTING_UNVERIFIED: 'Confirmation retirée',
  USER_CREATED: 'Utilisateur créé',
  USER_PERMISSIONS_CHANGED: 'Accès d’un utilisateur modifié',
  USER_PASSWORD_RESET: 'Mot de passe réinitialisé',
  ROLE_PERMISSIONS_CHANGED: 'Droits d’un rôle modifiés',
  PASSWORD_CHANGED: 'Mot de passe changé',
};

const SOURCES: Record<string, string> = {
  direct: 'Accès direct',
  google: 'Google',
  instagram: 'Instagram',
  facebook: 'Facebook',
  tiktok: 'TikTok',
  whatsapp: 'WhatsApp',
  qr: 'QR code',
};
/** Known channels get their proper name; anything else is shown as received. */
export const sourceLabel = (s: string) => SOURCES[s] ?? s;

export const toOptions = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([value, label]) => ({ value, label }));

/** "+21655755093" → "+216 55 755 093" */
export const formatPhone = (p: string | null) => p?.replace(/^(\+216)(\d{2})(\d{3})(\d{3})$/, '$1 $2 $3 $4') ?? '';
