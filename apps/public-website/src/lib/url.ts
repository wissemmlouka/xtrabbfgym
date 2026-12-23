/** Public address of the site, read when the server runs so one build can serve staging and production. */
export const SITE_URL = (process.env.SITE_URL || 'http://localhost:4321').replace(/\/$/, '');

export const absolute = (path: string) => new URL(path, `${SITE_URL}/`).href;
