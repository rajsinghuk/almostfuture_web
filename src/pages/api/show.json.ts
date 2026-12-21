import type { APIRoute } from 'astro';
import { showData } from '../../data/feed';

export const GET: APIRoute = async () =>
  new Response(JSON.stringify(await showData(), null, 2), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
