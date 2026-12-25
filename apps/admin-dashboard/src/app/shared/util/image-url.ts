/** Pictures that ship with the site, offered until the club provides its own. */
export const ILLUSTRATIONS = [
  'hero', 'club-origine', 'premiere-fois', 'final',
  'projet-facade', 'projet-plateau', 'projet-accueil', 'projet-vestiaires', 'projet-sanitaires',
  'materiel-halteres', 'materiel-barres', 'materiel-bancs', 'materiel-machines', 'materiel-cardio', 'materiel-fonctionnel',
  'musculation', 'cardio', 'circuit', 'trx', 'cardio-mix', 'caf', 'abdos', 'stretching',
  'objectif-muscle', 'objectif-force', 'objectif-poids', 'objectif-endurance', 'objectif-forme', 'objectif-mobilite',
].map((n) => `/images/${n}`);

/** Address of the preview for a stored reference: "/images/name" or "/media/uuid". */
export const previewUrl = (ref: string) => (ref.startsWith('/media/') ? `/api/public${ref}` : `${ref}.webp`);
