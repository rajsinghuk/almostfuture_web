import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static build. A small Cloudflare Worker (worker/index.ts) serves the built files
// and handles the two dynamic routes: /mcp and /api/subscribe. See wrangler.jsonc.
export default defineConfig({
  site: 'https://almostfuturepodcast.com',
  output: 'static',
  // One URL per page: always with a trailing slash, matching build.format 'directory'.
  // The Worker 301s /about to /about/ so there's never a duplicate.
  trailingSlash: 'always',
  build: { inlineStylesheets: 'auto', format: 'directory' },
  integrations: [sitemap({ filter: (page) => !/\/(404|thanks)\/?$/.test(page) })],
});
