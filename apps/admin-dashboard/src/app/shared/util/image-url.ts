/** Licensed photographs that ship with the site, offered until the club provides its own. */
export const ILLUSTRATIONS = [
  'hero', 'club', 'espace-force', 'espace-halteres', 'espace-cardio', 'espace-libre', 'espace-cours', 'final',
  'musculation', 'cardio', 'circuit', 'trx', 'cardio-mix', 'caf', 'abdos', 'stretching',
  'objectif-muscle', 'objectif-poids', 'objectif-endurance', 'objectif-forme', 'objectif-mobilite',
].map((n) => `/images/${n}`);

/** Address of the preview for a stored reference: "/images/name" or "/media/uuid". */
export const previewUrl = (ref: string) => (ref.startsWith('/media/') ? `/api/public${ref}` : `${ref}.webp`);
