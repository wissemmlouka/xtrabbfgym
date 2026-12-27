import node from '@astrojs/node';
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';

// Vercel sets VERCEL=1 while it builds.
const onVercel = process.env.VERCEL === '1';
// Without the address of an API, the pages are built once from the saved content (npm run content).
const snapshot = onVercel && !process.env.API_INTERNAL_URL;
const fixedPages = {
  name: 'fixed-pages',
  hooks: {
    'astro:route:setup': ({ route }) => {
      if (!route.component.includes('[')) route.prerender = true;
    },
  },
};

export default defineConfig({
  // Pages are rendered on request so that a change made in the dashboard shows up without a rebuild.
  output: 'server',
  adapter: onVercel ? vercel() : node({ mode: 'standalone' }),
  integrations: snapshot ? [fixedPages] : [],
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  vite: {
    define: { 'import.meta.env.CONTENT_SNAPSHOT': JSON.stringify(snapshot) },
    server: {
      proxy: { '/api': { target: process.env.API_INTERNAL_URL || 'http://localhost:8080' } },
    },
  },
});
