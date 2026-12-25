export type Permission =
  | 'LEADS_READ_ALL'
  | 'LEADS_ASSIGN'
  | 'LEADS_EXPORT'
  | 'LEADS_ERASE'
  | 'REPORTS_VIEW'
  | 'CONTENT_MANAGE'
  | 'SETTINGS_MANAGE'
  | 'CAMPAIGNS_MANAGE'
  | 'USERS_MANAGE'
  | 'AUDIT_VIEW';
export type RoleCode = 'ADMIN' | 'MANAGER' | 'SALES_AGENT';

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  mustChangePassword: boolean;
  roles: RoleCode[];
  permissions: Permission[];
}

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  total: number;
}

export type LeadStatus = 'NEW' | 'CONTACTED' | 'INTERESTED' | 'VISIT_BOOKED' | 'CONVERTED' | 'LOST';
export type FitnessObjective = 'MUSCLE_GAIN' | 'STRENGTH' | 'WEIGHT_LOSS' | 'ENDURANCE' | 'FITNESS' | 'WELLBEING' | 'OTHER';
export type MembershipDuration = 'ONE_MONTH' | 'THREE_MONTHS' | 'SIX_MONTHS' | 'TWELVE_MONTHS' | 'UNDECIDED';
export type RequestType = 'LAUNCH_OFFER' | 'VISIT' | 'MEMBERSHIP';
export type ActivityType =
  | 'CREATED'
  | 'RESUBMITTED'
  | 'STATUS_CHANGED'
  | 'ASSIGNED'
  | 'NOTE'
  | 'CALL'
  | 'WHATSAPP'
  | 'FOLLOW_UP_SCHEDULED'
  | 'FOLLOW_UP_UPDATED'
  | 'FOLLOW_UP_DONE'
  | 'FOLLOW_UP_CANCELLED'
  | 'ANONYMIZED';

export interface LeadRow {
  id: string;
  fullName: string;
  phoneNumber: string | null;
  fitnessObjective: FitnessObjective | null;
  preferredMembershipDuration: MembershipDuration | null;
  requestType: RequestType;
  source: string;
  medium: string | null;
  campaignName: string | null;
  assignedUserId: string | null;
  assignedUserName: string | null;
  status: LeadStatus;
  createdAt: string;
  lastInteractionAt: string | null;
  nextFollowUpAt: string | null;
  demo: boolean;
  anonymized: boolean;
}

export interface Lead extends Omit<LeadRow, 'nextFollowUpAt'> {
  version: number;
  email: string | null;
  message: string | null;
  campaignId: string | null;
  landingPage: string | null;
  referrer: string | null;
  consentTimestamp: string;
  consentVersion: string;
  marketingConsent: boolean;
  updatedAt: string;
  statusHistory: { previousStatus: LeadStatus | null; newStatus: LeadStatus; changedAt: string }[];
}

export interface LeadActivity {
  id: string;
  type: ActivityType;
  description: string | null;
  previousStatus: LeadStatus | null;
  newStatus: LeadStatus | null;
  userName: string | null;
  createdAt: string;
}

export type FollowUpBucket = 'OVERDUE' | 'TODAY' | 'UPCOMING' | 'HISTORY';
export interface FollowUp {
  id: string;
  leadId: string;
  leadName: string;
  leadPhone: string | null;
  leadStatus: LeadStatus;
  assignedUserId: string | null;
  assignedUserName: string | null;
  scheduledAt: string;
  status: 'PENDING' | 'DONE' | 'CANCELLED';
  note: string | null;
  completedAt: string | null;
  createdAt: string;
}
export interface FollowUpCounts {
  overdue: number;
  today: number;
  upcoming: number;
}

export type Bucket = 'DAY' | 'WEEK' | 'MONTH';
export interface Dashboard {
  from: string;
  to: string;
  bucket: Bucket;
  total: number;
  byStatus: Partial<Record<LeadStatus, number>>;
  conversionRate: number | null;
  previousTotal: number;
  unassigned: number;
  containsDemoData: boolean;
  trend: { start: string; created: number; converted: number }[];
  sources: { source: string; leads: number; qualified: number; converted: number }[];
}

export interface CampaignInput {
  name: string;
  source: string;
  medium: string;
  identifier: string;
  startDate: string | null;
  endDate: string | null;
  active: boolean;
}
export interface Campaign extends CampaignInput {
  id: string;
  trackingUrl: string;
  leads: number;
  qualified: number;
  converted: number;
}

/** What the seven content modules share. */
export interface ContentItem {
  id: string;
  published: boolean;
  sortOrder: number;
  updatedAt: string;
  [field: string]: unknown;
}

export type SettingType = 'TEXT' | 'LONG_TEXT' | 'PHONE' | 'EMAIL' | 'EMAIL_LIST' | 'URL' | 'IMAGE' | 'DATE' | 'NUMBER' | 'HOURS' | 'PHASE';
export interface Setting {
  key: string;
  value: string | null;
  type: SettingType;
  group: 'business' | 'home' | 'contact' | 'marketing' | 'privacy';
  label: string;
  helpText: string | null;
  needsVerification: boolean;
  verified: boolean;
  updatedAt: string;
}

export interface Media {
  id: string;
  url: string;
  originalName: string;
  width: number;
  height: number;
}

export interface TeamMember {
  id: string;
  email: string;
  fullName: string;
  enabled: boolean;
  mustChangePassword: boolean;
  roles: RoleCode[];
  lastLoginAt: string | null;
  createdAt: string;
}
export interface UserOption {
  id: string;
  fullName: string;
}
export interface Role {
  code: RoleCode;
  label: string;
  permissions: Permission[];
}

export interface AuditEntry {
  id: string;
  userName: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown> | null;
  createdAt: string;
}
