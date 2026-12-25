import { DURATION_LABELS, OBJECTIVE_LABELS, toOptions } from '../../core/models/labels';
import type { ContentItem } from '../../core/models';

export interface Option {
  value: string | number;
  label: string;
}
export interface FieldConfig {
  key: string;
  label: string;
  type: 'text' | 'textarea' | 'select' | 'choices' | 'lines' | 'image' | 'check' | 'number' | 'time';
  required?: boolean;
  max?: number;
  help?: string;
  options?: Option[];
  /** Another content module that provides the options. */
  from?: { module: string; label: string };
  initial?: unknown;
  step?: number;
  min?: number;
}
export interface ContentModule {
  slug: string;
  /** Last part of the API address. */
  api: string;
  label: string;
  singular: string;
  add: string;
  text: string;
  empty: string;
  fields: FieldConfig[];
  title: (i: ContentItem) => string;
  summary: (i: ContentItem) => string;
  image?: string;
  /** Sessions are ordered by day and time, not by hand. */
  fixedOrder?: boolean;
  /** What still prevents publication, if anything. */
  missing: (i: ContentItem) => string;
}

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche'];
const CATEGORIES: Record<string, string> = { STRENGTH: 'Force', CARDIO: 'Cardio', GROUP: 'Cours collectif', TARGETED: 'Ciblé', MOBILITY: 'Mobilité' };
const AVAILABILITY: Record<string, string> = { TO_CONFIRM: 'À confirmer', AVAILABLE: 'Disponible', COMING_SOON: 'Bientôt' };
const SESSION: Record<string, string> = { OPEN: 'Places disponibles', FULL: 'Complet', CANCELLED: 'Annulé' };
const join = (...parts: unknown[]) => parts.filter(Boolean).join(', ');
const price = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 3 });

const ILLUSTRATIVE: FieldConfig = {
  key: 'illustrative',
  label: 'Cette image ne montre pas le club',
  type: 'check',
  initial: true,
  help: 'Le site la signale alors comme « Visuel d’illustration ». Décochez uniquement pour une vraie photo du club.',
};

export const MODULES: ContentModule[] = [
  {
    slug: 'activites',
    api: 'activities',
    label: 'Activités',
    singular: 'cette activité',
    add: 'Ajouter une activité',
    text: 'Publiez une activité une fois qu’elle est confirmée pour La Marsa.',
    empty: 'Aucune activité',
    image: 'imageUrl',
    title: (i) => String(i['name']),
    summary: (i) => join(CATEGORIES[String(i['category'])], AVAILABILITY[String(i['availability'])].toLowerCase()),
    missing: () => '',
    fields: [
      { key: 'name', label: 'Nom', type: 'text', required: true, max: 80 },
      { key: 'description', label: 'Description', type: 'textarea', max: 600 },
      { key: 'category', label: 'Catégorie', type: 'select', required: true, options: toOptions(CATEGORIES), initial: 'GROUP' },
      { key: 'objectives', label: 'Convient pour', type: 'choices', options: toOptions(OBJECTIVE_LABELS).filter((o) => o.value !== 'OTHER') },
      { key: 'availability', label: 'Disponibilité', type: 'select', required: true, options: toOptions(AVAILABILITY), initial: 'TO_CONFIRM' },
      { key: 'scheduleNote', label: 'Horaires en une phrase', type: 'text', max: 200, help: 'Par exemple : du lundi au vendredi, 18 h 30.' },
      { key: 'imageUrl', label: 'Image', type: 'image' },
      ILLUSTRATIVE,
    ],
  },
  {
    slug: 'coachs',
    api: 'coaches',
    label: 'Coachs',
    singular: 'ce coach',
    add: 'Ajouter un coach',
    text: 'Publiez un profil avec l’accord du coach. Les diplômes n’apparaissent sur le site qu’une fois vérifiés.',
    empty: 'Aucun coach',
    image: 'photoUrl',
    title: (i) => String(i['fullName']),
    summary: (i) => join(i['title'], i['specialization']),
    missing: () => '',
    fields: [
      { key: 'fullName', label: 'Nom', type: 'text', required: true, max: 120 },
      { key: 'title', label: 'Fonction', type: 'text', max: 120, help: 'Par exemple : coach sportif, responsable plateau.' },
      { key: 'specialization', label: 'Spécialité', type: 'text', max: 160 },
      { key: 'biography', label: 'Présentation', type: 'textarea', max: 800 },
      { key: 'qualifications', label: 'Diplômes et certifications', type: 'lines', help: 'Un par ligne.' },
      { key: 'qualificationsVerified', label: 'J’ai vu les justificatifs de ces diplômes', type: 'check', help: 'Sans cette confirmation, le site n’affiche pas les diplômes.' },
      { key: 'photoUrl', label: 'Portrait', type: 'image' },
    ],
  },
  {
    slug: 'planning',
    api: 'schedule',
    label: 'Planning',
    singular: 'ce cours',
    add: 'Ajouter un cours',
    text: 'Un cours n’apparaît sur le site que si son activité est publiée.',
    empty: 'Aucun cours au planning',
    fixedOrder: true,
    title: (i) => `${DAYS[Number(i['dayOfWeek']) - 1]} ${String(i['startTime']).slice(0, 5)}, ${i['activityName']}`,
    summary: (i) => join(`${i['durationMinutes']} min`, i['coachName'], SESSION[String(i['availability'])].toLowerCase()),
    missing: () => '',
    fields: [
      { key: 'activityId', label: 'Activité', type: 'select', required: true, from: { module: 'activities', label: 'name' } },
      { key: 'dayOfWeek', label: 'Jour', type: 'select', required: true, options: DAYS.map((label, i) => ({ value: i + 1, label })), initial: 1 },
      { key: 'startTime', label: 'Début', type: 'time', required: true },
      { key: 'durationMinutes', label: 'Durée en minutes', type: 'number', required: true, initial: 60, min: 5 },
      { key: 'coachId', label: 'Coach', type: 'select', from: { module: 'coaches', label: 'fullName' } },
      { key: 'availability', label: 'Disponibilité', type: 'select', required: true, options: toOptions(SESSION), initial: 'OPEN' },
    ],
  },
  {
    slug: 'abonnements',
    api: 'memberships',
    label: 'Abonnements',
    singular: 'cette formule',
    add: 'Ajouter une formule',
    text: 'Une formule se publie avec son prix. Tant qu’aucune n’est publiée, le site invite à laisser ses coordonnées.',
    empty: 'Aucune formule',
    title: (i) => String(i['name']),
    summary: (i) => join(i['price'] === null ? 'Prix à renseigner' : `${price.format(Number(i['price']))} DT`, i['recommended'] && 'mise en avant'),
    missing: (i) => (i['price'] === null ? 'Indiquez d’abord le prix.' : ''),
    fields: [
      { key: 'name', label: 'Nom', type: 'text', required: true, max: 80 },
      { key: 'duration', label: 'Durée', type: 'select', required: true, options: toOptions(DURATION_LABELS).filter((o) => o.value !== 'UNDECIDED'), initial: 'ONE_MONTH' },
      { key: 'price', label: 'Prix en dinars', type: 'number', step: 0.001, min: 0.001, help: 'Montant total de la formule. Obligatoire pour publier.' },
      { key: 'benefits', label: 'Avantages compris', type: 'lines', help: 'Un par ligne. N’indiquez que ce qui est réellement compris.' },
      { key: 'conditions', label: 'Conditions', type: 'textarea', max: 600 },
      { key: 'ctaLabel', label: 'Texte du bouton', type: 'text', max: 60, help: 'Vide : « Choisir cette formule ».' },
      { key: 'recommended', label: 'Mettre cette formule en avant', type: 'check' },
    ],
  },
  {
    slug: 'galerie',
    api: 'gallery',
    label: 'Espaces',
    singular: 'cette image',
    add: 'Ajouter une image',
    text: 'Les images de la section « Espaces » du site, dans cet ordre.',
    empty: 'Aucune image',
    image: 'imageUrl',
    title: (i) => String(i['title']),
    summary: (i) => join(i['illustrative'] ? 'Visuel d’illustration' : 'Photo du club', i['caption']),
    missing: (i) => (!i['imageUrl'] ? 'Choisissez d’abord une image.' : !i['altText'] ? 'Décrivez d’abord l’image.' : ''),
    fields: [
      { key: 'title', label: 'Nom de l’espace', type: 'text', required: true, max: 80 },
      { key: 'imageUrl', label: 'Image', type: 'image' },
      ILLUSTRATIVE,
      { key: 'altText', label: 'Description de l’image', type: 'text', max: 240, help: 'Lue aux personnes qui ne voient pas l’image. Obligatoire pour publier.' },
      { key: 'caption', label: 'Légende', type: 'text', max: 240 },
    ],
  },
  {
    slug: 'temoignages',
    api: 'testimonials',
    label: 'Témoignages',
    singular: 'ce témoignage',
    add: 'Ajouter un témoignage',
    text: 'Uniquement de vrais avis, avec l’accord écrit de leur auteur.',
    empty: 'Aucun témoignage',
    title: (i) => String(i['displayName']),
    summary: (i) => String(i['content']),
    missing: (i) => (i['consentConfirmed'] ? '' : 'Confirmez d’abord l’accord de l’auteur.'),
    fields: [
      { key: 'displayName', label: 'Nom à afficher', type: 'text', required: true, max: 80 },
      { key: 'content', label: 'Témoignage', type: 'textarea', required: true, max: 600, help: 'Recopiez les mots de la personne, sans les modifier.' },
      { key: 'rating', label: 'Note sur 5', type: 'number', min: 1, help: 'Seulement si la personne en a donné une.' },
      { key: 'origin', label: 'Origine', type: 'text', max: 120, help: 'Par exemple : avis Google, mars 2027.' },
      { key: 'consentConfirmed', label: 'La personne accepte la publication de son témoignage', type: 'check', help: 'Obligatoire pour publier.' },
      { key: 'photoUrl', label: 'Photo', type: 'image' },
      { key: 'photoPermission', label: 'La personne accepte la publication de sa photo', type: 'check' },
    ],
  },
  {
    slug: 'faq',
    api: 'faqs',
    label: 'Questions',
    singular: 'cette question',
    add: 'Ajouter une question',
    text: 'Une question se publie avec sa réponse.',
    empty: 'Aucune question',
    title: (i) => String(i['question']),
    summary: (i) => String(i['answer'] ?? 'Réponse à écrire'),
    missing: (i) => (i['answer'] ? '' : 'Écrivez d’abord la réponse.'),
    fields: [
      { key: 'question', label: 'Question', type: 'text', required: true, max: 200 },
      { key: 'answer', label: 'Réponse', type: 'textarea', max: 1500, help: 'Obligatoire pour publier.' },
    ],
  },
];
