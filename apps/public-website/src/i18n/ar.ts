import type { Dictionary } from './fr';

/**
 * Arabic interface text, to be written and proofread by a native speaker before the locale is enabled.
 * Every key left out falls back to French.
 */
export const ar: { [K in keyof Dictionary]?: Partial<Dictionary[K]> } = {};
