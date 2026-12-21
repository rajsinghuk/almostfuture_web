import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// Static build. A small Cloudflare Worker (worker/index.ts) serves the built files
// and handles the two dynamic routes: /mcp and /api/subscribe. See wrangler.jsonc.
export default defineConfig({
  site: 'https://almostfuturepodcast.com',
  output: 'static',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'auto', format: 'directory' },
  integrations: [sitemap({ filter: (page) => !page.includes('/404') })],
});
