import type { APIRoute } from 'astro';
import { site } from '../data/site';

// Crawling stays allowed even before launch, so share cards can be read and the noindex seen.
// AI crawlers are welcome: being cited by assistants is part of the plan.
export const GET: APIRoute = () =>
  new Response(`User-agent: *\nAllow: /\nDisallow: /api/subscribe\n\nSitemap: ${site.url}/sitemap-index.xml\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
