export type Phase = 'PRE_LAUNCH' | 'OPENING' | 'OPERATIONAL';
export type Objective = 'MUSCLE_GAIN' | 'STRENGTH' | 'WEIGHT_LOSS' | 'ENDURANCE' | 'FITNESS' | 'WELLBEING' | 'OTHER';
export type Duration = 'ONE_MONTH' | 'THREE_MONTHS' | 'SIX_MONTHS' | 'TWELVE_MONTHS' | 'UNDECIDED';
export type ActivityCategory = 'STRENGTH' | 'CARDIO' | 'GROUP' | 'TARGETED' | 'MOBILITY';

export interface PublicSettings {
  demo: boolean;
  values: Record<string, string>;
  unverified: string[];
}
export interface Activity {
  id: string;
  name: string;
  description: string;
  category: ActivityCategory;
  objectives: Objective[];
  imageUrl: string;
  illustrative: boolean;
  availability: 'AVAILABLE' | 'COMING_SOON' | 'TO_CONFIRM';
  scheduleNote: string | null;
}
export interface Plan {
  id: string;
  name: string;
  duration: Duration;
  price: number;
  benefits: string[];
  conditions: string | null;
  recommended: boolean;
  ctaLabel: string | null;
}
export interface Coach {
  id: string;
  fullName: string;
  title: string;
  specialization: string | null;
  biography: string | null;
  qualifications: string[];
  photoUrl: string;
}
export interface GalleryImage {
  id: string;
  title: string;
  caption: string | null;
  altText: string;
  imageUrl: string;
  illustrative: boolean;
}
export interface Testimonial {
  id: string;
  displayName: string;
  content: string;
  rating: number | null;
  origin: string;
  photoUrl: string | null;
}
export interface Faq {
  id: string;
  question: string;
  answer: string;
}
export interface ClassSession {
  id: string;
  activityName: string;
  coachName: string | null;
  dayOfWeek: number;
  startTime: string;
  durationMinutes: number;
  availability: 'OPEN' | 'FULL' | 'CANCELLED';
}
export interface OpeningHours {
  days: number[];
  opens: string;
  closes: string;
}
