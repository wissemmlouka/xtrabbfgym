import node from '@astrojs/node';
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Pages are rendered on request so that a change made in the dashboard shows up without a rebuild.
  output: 'server',
  adapter: node({ mode: 'standalone' }),
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  vite: {
    server: {
      proxy: { '/api': { target: process.env.API_INTERNAL_URL || 'http://localhost:8080' } },
    },
  },
});
