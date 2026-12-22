// Almost Future Worker. Static files come from ./dist (Workers static assets). The Worker runs first
// on every request: it applies the private-preview password gate (worker/gate.ts), then serves
// /mcp and /api/subscribe itself and hands everything else to the static assets.

import { gate, noindex } from './gate';

interface Env {
  ASSETS: Fetcher;
  SUBSCRIBERS?: KVNamespace;
  BUTTONDOWN_API_KEY?: string;
  /** "on" = private preview: password page, no crawling. Set to "off" at launch. */
  PREVIEW?: string;
  /** The preview password (a secret). */
  PREVIEW_PASSWORD?: string;
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    // One canonical URL per page, in a single permanent hop: no www, and a trailing slash on
    // page paths (not files like /rss.xml, and not the /mcp and /api endpoints).
    let move = false;
    if (url.hostname.startsWith('www.')) { url.hostname = url.hostname.slice(4); move = true; }
    if ((req.method === 'GET' || req.method === 'HEAD') && needsSlash(url.pathname)) { url.pathname += '/'; move = true; }
    if (move) return Response.redirect(url.href, 301);
    const preview = env.PREVIEW !== 'off';
    const stop = await gate(req, preview, env.PREVIEW_PASSWORD);
    if (stop) return stop;
    const res = await route(req, env, url);
    return preview ? noindex(res) : res;
  },
} satisfies ExportedHandler<Env>;

function needsSlash(path: string): boolean {
  if (path.endsWith('/')) return false;
  if (path === '/mcp' || path.startsWith('/api/') || path.startsWith('/__')) return false;
  return !path.slice(path.lastIndexOf('/') + 1).includes('.');
}

function route(req: Request, env: Env, url: URL): Promise<Response> {
  if (url.pathname === '/mcp' || url.pathname.startsWith('/mcp/')) return mcp(req, env);
  if (url.pathname === '/api/subscribe') return subscribe(req, env);
  return env.ASSETS.fetch(req);
}

/* ======================================================================
   Newsletter sign-up
   ====================================================================== */

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

async function subscribe(req: Request, env: Env): Promise<Response> {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: { Allow: 'POST' } });
  const wantsJson = (req.headers.get('Accept') || '').includes('application/json');
  const reply = (status: number, message: string) =>
    wantsJson
      ? Response.json({ ok: status < 300, message }, { status })
      : Response.redirect(new URL(status < 300 ? '/thanks/' : '/#newsletter', req.url).href, 303);

  // Only accept posts from our own pages.
  const origin = req.headers.get('Origin');
  if (origin && new URL(origin).host !== new URL(req.url).host) return reply(403, 'Sign up from almostfuturepodcast.com.');

  let form: FormData;
  try { form = await req.formData(); } catch { return reply(400, 'Please enter your email address.'); }
  if (String(form.get('company_website') || '')) return reply(200, "You're on the list."); // honeypot: quietly accept
  const email = String(form.get('email') || '').trim().toLowerCase();
  const source = String(form.get('source') || 'site').slice(0, 40);
  if (!EMAIL.test(email) || email.length > 254) return reply(400, "That email address doesn't look right.");

  if (!env.SUBSCRIBERS && !env.BUTTONDOWN_API_KEY) return reply(503, "Sign-ups open soon. Follow us on socials in the meantime.");

  if (env.SUBSCRIBERS) {
    const key = `sub:${email}`;
    const existing = await env.SUBSCRIBERS.get(key);
    if (!existing) {
      const country = (req as Request & { cf?: { country?: string } }).cf?.country ?? null;
      await env.SUBSCRIBERS.put(key, JSON.stringify({ email, source, country, at: new Date().toISOString() }));
    }
  }
  if (env.BUTTONDOWN_API_KEY) {
    const r = await fetch('https://api.buttondown.com/v1/subscribers', {
      method: 'POST',
      headers: { Authorization: `Token ${env.BUTTONDOWN_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email_address: email, tags: [source], referrer_url: req.headers.get('Referer') || undefined }),
    });
    if (!r.ok && r.status !== 409 && !env.SUBSCRIBERS) return reply(502, 'Something went wrong. Please try again.');
  }
  return reply(200, "You're on the list. See you in the almost future.");
}

/* ======================================================================
   MCP server: Streamable HTTP, stateless, read-only, no auth.
   Data comes from /api/show.json, built by Astro alongside the pages.
   ====================================================================== */

const SUPPORTED = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const SERVER = { name: 'almost-future', title: 'Almost Future podcast', version: '1.0.0' };
const INSTRUCTIONS =
  'Almost Future is a weekly podcast on tech, AI and the future, hosted by Raj Singh (engineering voice, Toronto) and Tez Chiu (entrepreneurial voice, Manchester). Use search_episodes to find what the hosts said about a topic, then get_episode for the full context. Quote the host by name and link the episode URL.';

type Json = Record<string, unknown>;
type Show = {
  name: string; tagline: string; url: string; description: string; launch: string;
  hosts: Json[]; format: string[]; audience: string; follow: Json[]; subscribe: string; faqs: { q: string; a: string }[];
  episodes: {
    number: number; id: string; title: string; question: string; answer: string; summary: string; date: string; url: string;
    topics: { title: string; raj: string; tez: string; blastRadius?: string; call?: { raj: string; tez: string } }[];
    sources: { label: string; url: string }[]; tags: string[]; transcript: string; youtube: string | null; durationMinutes: number | null;
  }[];
};

const TOOLS = [
  {
    name: 'get_show_info',
    title: 'About the show',
    description: 'What Almost Future is: the hosts, the format, the audience, launch date, where to follow and how to subscribe.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'list_episodes',
    title: 'List episodes',
    description: 'All published episodes, newest first, with number, date, title, URL and the question each one answers.',
    inputSchema: { type: 'object', properties: { limit: { type: 'integer', minimum: 1, maximum: 200, description: 'How many to return (default 20).' } }, additionalProperties: false },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'get_episode',
    title: 'Get an episode',
    description: "One episode in full: the short answer, each topic with Raj's engineering read and Tez's entrepreneurial read, sources and (optionally) the full transcript.",
    inputSchema: {
      type: 'object',
      properties: {
        episode: { type: ['integer', 'string'], description: 'Episode number (e.g. 12) or its id from list_episodes. Use "latest" for the newest.' },
        include_transcript: { type: 'boolean', description: 'Include the full transcript (default true).' },
      },
      required: ['episode'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: 'search_episodes',
    title: 'Search episodes',
    description: 'Find episodes, and the transcript passages, that mention a topic, company, technology or person. Returns ranked matches with short excerpts.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Words to look for, e.g. "deepfake scams" or "Nvidia".' }, limit: { type: 'integer', minimum: 1, maximum: 20 } },
      required: ['query'],
      additionalProperties: false,
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
];

async function loadShow(req: Request, env: Env): Promise<Show> {
  const r = await env.ASSETS.fetch(new Request(new URL('/api/show.json', req.url)));
  if (!r.ok) throw new Error(`show data unavailable (${r.status})`);
  return r.json();
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, Mcp-Session-Id, Mcp-Protocol-Version, Last-Event-ID',
  'Access-Control-Expose-Headers': 'Mcp-Session-Id, Mcp-Protocol-Version',
};

async function mcp(req: Request, env: Env): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method === 'GET') {
    // No server-initiated stream. A browser visiting /mcp gets pointed to the docs.
    if ((req.headers.get('Accept') || '').includes('text/html')) return Response.redirect(new URL('/ai/', req.url).href, 302);
    return new Response('Method not allowed', { status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS' } });
  }
  if (req.method === 'DELETE') return new Response(null, { status: 405, headers: CORS });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: CORS });

  let body: unknown;
  try { body = await req.json(); } catch { return rpcResponse(rpcError(null, -32700, 'Parse error')); }

  const batch = Array.isArray(body) ? body : [body];
  const out: Json[] = [];
  for (const msg of batch) {
    const res = await handle(msg as Json, req, env);
    if (res) out.push(res);
  }
  if (!out.length) return new Response(null, { status: 202, headers: CORS });
  return rpcResponse(Array.isArray(body) ? out : out[0]);
}

const rpcResponse = (payload: unknown) => new Response(JSON.stringify(payload), { headers: { ...CORS, 'Content-Type': 'application/json' } });
const rpcError = (id: unknown, code: number, message: string) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message } });
const rpcResult = (id: unknown, result: unknown) => ({ jsonrpc: '2.0', id, result });

async function handle(msg: Json, req: Request, env: Env): Promise<Json | null> {
  if (!msg || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return rpcError(msg?.id, -32600, 'Invalid request');
  const id = msg.id;
  const isNotification = id === undefined;
  const params = (msg.params || {}) as Json;
  try {
    switch (msg.method) {
      case 'initialize': {
        const asked = String(params.protocolVersion || '');
        return rpcResult(id, {
          protocolVersion: SUPPORTED.includes(asked) ? asked : SUPPORTED[0],
          capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
          serverInfo: SERVER,
          instructions: INSTRUCTIONS,
        });
      }
      case 'ping':
        return isNotification ? null : rpcResult(id, {});
      case 'tools/list':
        return rpcResult(id, { tools: TOOLS });
      case 'tools/call':
        return rpcResult(id, await callTool(String(params.name), (params.arguments || {}) as Json, req, env));
      case 'resources/list': {
        const show = await loadShow(req, env);
        return rpcResult(id, {
          resources: [
            { uri: `${show.url}/llms-full.txt`, name: 'llms-full', title: 'Every episode and transcript (Markdown)', mimeType: 'text/markdown' },
            ...show.episodes.map((e) => ({ uri: e.url, name: `episode-${e.number}`, title: `${e.number}. ${e.title}`, mimeType: 'text/markdown' })),
          ],
        });
      }
      case 'resources/read': {
        const show = await loadShow(req, env);
        const uri = String(params.uri || '');
        if (uri.endsWith('/llms-full.txt')) {
          const r = await env.ASSETS.fetch(new Request(new URL('/llms-full.txt', req.url)));
          return rpcResult(id, { contents: [{ uri, mimeType: 'text/markdown', text: await r.text() }] });
        }
        const ep = show.episodes.find((e) => e.url === uri);
        if (!ep) return rpcError(id, -32002, 'Resource not found');
        return rpcResult(id, { contents: [{ uri, mimeType: 'text/markdown', text: episodeMarkdown(ep, true) }] });
      }
      case 'prompts/list':
        return rpcResult(id, { prompts: [] });
      default:
        if (isNotification) return null; // notifications/initialized and friends
        return rpcError(id, -32601, `Method not found: ${msg.method}`);
    }
  } catch (e) {
    return isNotification ? null : rpcError(id, -32603, (e as Error).message);
  }
}

const text = (t: string, structured?: unknown, isError = false) => ({
  content: [{ type: 'text', text: t }],
  ...(structured !== undefined ? { structuredContent: structured } : {}),
  ...(isError ? { isError: true } : {}),
});

function episodeMarkdown(e: Show['episodes'][number], transcript: boolean) {
  return [
    `# ${e.number}. ${e.title}`,
    `${e.url} · published ${e.date}${e.durationMinutes ? ` · ${e.durationMinutes} min` : ''}${e.youtube ? ` · video ${e.youtube}` : ''}`,
    `**${e.question}**\n\n${e.answer}`,
    ...e.topics.map((t) => `## ${t.title}\n- Raj (engineering read): ${t.raj}\n- Tez (entrepreneurial read): ${t.tez}${t.blastRadius ? `\n- Blast radius: ${t.blastRadius}` : ''}${t.call ? `\n- Hype or Here: Raj ${t.call.raj}, Tez ${t.call.tez}` : ''}`),
    e.sources.length ? `## Sources\n${e.sources.map((s) => `- ${s.label}: ${s.url}`).join('\n')}` : '',
    transcript && e.transcript ? `## Transcript\n${e.transcript}` : '',
  ].filter(Boolean).join('\n\n');
}

async function callTool(name: string, args: Json, req: Request, env: Env) {
  const show = await loadShow(req, env);
  const none = `No episodes are published yet. Episode one comes out on ${show.launch}. Subscribe at ${show.subscribe}.`;
  switch (name) {
    case 'get_show_info': {
      const { episodes, ...info } = show;
      const t = [
        `# ${show.name}: ${show.tagline}`, show.description,
        `## Hosts\n${show.hosts.map((h) => `- ${h.name}, ${String(h.role).toLowerCase()} (${h.city}): ${h.bio}`).join('\n')}`,
        `## Format\n${show.format.map((f) => `- ${f}`).join('\n')}`,
        `## Audience\n${show.audience}`,
        `## Follow\n${show.follow.map((f) => `- ${f.network} ${f.handle}: ${f.url}`).join('\n')}\n- Newsletter: ${show.subscribe}`,
        `Episodes published: ${episodes.length}. First episode: ${show.launch}.`,
      ].join('\n\n');
      return text(t, { ...info, episodeCount: episodes.length });
    }
    case 'list_episodes': {
      const limit = Math.min(Math.max(Number(args.limit) || 20, 1), 200);
      const eps = show.episodes.slice(0, limit).map(({ number, id, title, question, date, url }) => ({ number, id, title, question, date, url }));
      if (!eps.length) return text(none, { episodes: [] });
      return text(eps.map((e) => `${e.number}. ${e.title} (${e.date}): ${e.question} ${e.url}`).join('\n'), { episodes: eps });
    }
    case 'get_episode': {
      if (!show.episodes.length) return text(none, undefined, true);
      const key = String(args.episode ?? '').trim().toLowerCase();
      const ep = key === 'latest' ? show.episodes[0] : show.episodes.find((e) => String(e.number) === key.replace(/^0+(?=\d)/, '') || e.id === key);
      if (!ep) return text(`No episode "${args.episode}". Use list_episodes to see what exists.`, undefined, true);
      const withT = args.include_transcript !== false;
      return text(episodeMarkdown(ep, withT), withT ? ep : { ...ep, transcript: undefined });
    }
    case 'search_episodes': {
      const q = String(args.query || '').toLowerCase().trim();
      const limit = Math.min(Math.max(Number(args.limit) || 5, 1), 20);
      if (!q) return text('Give a query.', undefined, true);
      if (!show.episodes.length) return text(none, { results: [] });
      const terms = q.split(/\s+/).filter((t) => t.length > 1);
      const results = show.episodes
        .map((e) => {
          const fields = [e.title, e.question, e.answer, e.summary, e.tags.join(' '), ...e.topics.flatMap((t) => [t.title, t.raj, t.tez, t.blastRadius || ''])].join(' \n ').toLowerCase();
          const tr = e.transcript.toLowerCase();
          let score = 0;
          for (const t of terms) score += count(fields, t) * 3 + count(tr, t);
          if (fields.includes(q)) score += 10;
          if (!score) return null;
          const excerpts = e.transcript.split(/\n+/).filter((p) => terms.some((t) => p.toLowerCase().includes(t))).slice(0, 3).map((p) => (p.length > 320 ? p.slice(0, 317) + '...' : p));
          return { number: e.number, title: e.title, question: e.question, url: e.url, date: e.date, score, excerpts };
        })
        .filter((r): r is NonNullable<typeof r> => !!r)
        .sort((a, b) => b.score - a.score)
        .slice(0, limit);
      if (!results.length) return text(`Nothing found for "${args.query}".`, { results: [] });
      return text(results.map((r) => `${r.number}. ${r.title} (${r.date}) ${r.url}\n${r.question}\n${r.excerpts.map((x) => `> ${x}`).join('\n')}`).join('\n\n'), { results });
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function count(hay: string, needle: string) {
  let n = 0;
  for (let i = hay.indexOf(needle); i !== -1; i = hay.indexOf(needle, i + needle.length)) n++;
  return n;
}
