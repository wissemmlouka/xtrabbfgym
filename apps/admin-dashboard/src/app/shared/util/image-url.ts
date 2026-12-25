/** Pictures that ship with the site, offered until the club provides its own. */
export const ILLUSTRATIONS = [
  'hero', 'hero-souleve', 'hero-rameur', 'hero-squat', 'hero-cordes', 'club-debuts', 'premiere-fois', 'final',
  'projet-facade', 'espace-plateau', 'espace-vestiaires', 'espace-douches', 'espace-vasques',
  'materiel-halteres', 'materiel-barres', 'materiel-bancs', 'materiel-machines', 'materiel-cardio', 'materiel-fonctionnel',
  'musculation', 'cardio', 'circuit', 'trx', 'cardio-mix', 'caf', 'abdos', 'stretching',
  'objectif-muscle', 'objectif-force', 'objectif-poids', 'objectif-endurance', 'objectif-forme', 'objectif-mobilite',
].map((n) => `/images/${n}`);

/** Address of the preview for a stored reference: "/images/name" or "/media/uuid". */
export const previewUrl = (ref: string) => (ref.startsWith('/media/') ? `/api/public${ref}` : `${ref}.webp`);
