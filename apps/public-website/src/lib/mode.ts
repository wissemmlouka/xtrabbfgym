/** True when the site is built for a host without an API: its content comes from src/content/snapshot.json. */
export const SNAPSHOT: boolean = import.meta.env.CONTENT_SNAPSHOT === true;

/** True when no request can be saved. The form, the FAQ and the privacy page say so. */
export const PREVIEW: boolean = SNAPSHOT || process.env.STATIC_PREVIEW === 'true';
