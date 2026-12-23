/** Illustrations that ship with the site, offered until the club provides photographs. */
export const ILLUSTRATIONS = ['hero', 'halteres', 'racks', 'kettlebells', 'barre', 'studio', 'final'].map((n) => `/images/${n}`);

/** Address of the preview for a stored reference: "/images/name" or "/media/uuid". */
export const previewUrl = (ref: string) => (ref.startsWith('/media/') ? `/api/public${ref}` : `${ref}.webp`);
