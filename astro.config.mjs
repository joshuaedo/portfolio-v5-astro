// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import vercel from '@astrojs/vercel';
import keystatic from '@keystatic/astro';

export default defineConfig({
  site: 'https://joshuaedo.com',
  // Pages are pre-rendered as static HTML. Only the Keystatic editor runs as a server function.
  output: 'static',
  adapter: vercel(),
  integrations: [
    react(),
    keystatic(),
    sitemap({ filter: (page) => !page.includes('/keystatic') }),
  ],
  prefetch: { prefetchAll: true, defaultStrategy: 'hover' },
  trailingSlash: 'never',
  // the old resume address still works
  redirects: { '/resume': '/work-with-me' },
});
