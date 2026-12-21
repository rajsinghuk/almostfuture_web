// Private-preview gate. While PREVIEW is "on" (wrangler.jsonc vars), every page needs the
// PREVIEW_PASSWORD secret
// (one shared password, remembered in a cookie for 30 days), robots.txt disallows everything and
// every response carries X-Robots-Tag: noindex. If the secret is missing, nobody gets in.
// At launch set PREVIEW to "off" and the site is public.

const COOKIE = 'af_preview';
const MAX_AGE = 60 * 60 * 24 * 30;
// Served without the password so the login page can show the logo and favicon.
const OPEN = new Set(['/heads-mic.svg', '/favicon.svg', '/favicon-32.png', '/apple-touch-icon.png', '/robots.txt', '/__login', '/__logout']);
export const NOINDEX = 'noindex, nofollow, noarchive, nosnippet, noimageindex';

const enc = new TextEncoder();
async function token(password: string) {
  const key = await crypto.subtle.importKey('raw', enc.encode(password), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode('almost-future-preview-v1'));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function same(a: string, b: string) {
  const x = enc.encode(a), y = enc.encode(b);
  if (x.length !== y.length) return false;
  return crypto.subtle.timingSafeEqual(x, y);
}
const cookie = (req: Request, name: string) =>
  (req.headers.get('Cookie') || '').split(/;\s*/).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1) || '';

export function noindex(res: Response) {
  const r = new Response(res.body, res);
  r.headers.set('X-Robots-Tag', NOINDEX);
  return r;
}

/** Returns a Response when the request must stop at the gate, or null when it may go on. */
export async function gate(req: Request, preview: boolean, password: string | undefined): Promise<Response | null> {
  if (!preview) return null;
  const url = new URL(req.url);
  // Fail closed: preview mode with no password set yet lets nobody in.
  if (!password) password = crypto.randomUUID() + crypto.randomUUID();

  if (url.pathname === '/robots.txt') {
    return new Response('# Private preview\nUser-agent: *\nDisallow: /\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': NOINDEX } });
  }

  const good = await token(password);
  if (url.pathname === '/__logout') {
    return new Response(null, { status: 303, headers: { Location: '/', 'Set-Cookie': `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
  }
  if (url.pathname === '/__login' && req.method === 'POST') {
    const form = await req.formData().catch(() => null);
    const tried = String(form?.get('password') || '');
    const next = safeNext(String(form?.get('next') || '/'));
    if (tried && same(await token(tried), good)) {
      return new Response(null, {
        status: 303,
        headers: { Location: next, 'Set-Cookie': `${COOKIE}=${good}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; Secure; SameSite=Lax`, 'X-Robots-Tag': NOINDEX },
      });
    }
    await new Promise((r) => setTimeout(r, 800)); // slow down guessing
    return loginPage(next, true);
  }

  if (OPEN.has(url.pathname)) return null;
  if (same(cookie(req, COOKIE), good)) return null;
  // Machine clients (the MCP server) can send the password as a bearer token instead of a cookie.
  const bearer = (req.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (bearer && same(await token(bearer), good)) return null;

  if (url.pathname.startsWith('/mcp') || url.pathname.startsWith('/api/')) {
    return Response.json({ error: 'Private preview. Send the preview password as a Bearer token.' }, { status: 401, headers: { 'X-Robots-Tag': NOINDEX, 'WWW-Authenticate': 'Bearer' } });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response('Private preview', { status: 401, headers: { 'X-Robots-Tag': NOINDEX } });
  return loginPage(url.pathname + url.search, false);
}

function safeNext(n: string) {
  return n.startsWith('/') && !n.startsWith('//') ? n : '/';
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

function loginPage(next: string, wrong: boolean) {
  const html = `<!doctype html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Almost Future · Private preview</title><meta name="robots" content="${NOINDEX}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}html,body{margin:0;height:100%}
body{font-family:'Helvetica Neue',Arial,sans-serif;color:#F3F0FA;display:grid;place-items:center;padding:24px;
background:radial-gradient(120% 70% at 75% 100%,rgba(255,117,16,.35),transparent 60%),linear-gradient(180deg,#0B1033,#1B0E3A 60%,#3A1230)}
.card{width:100%;max-width:400px;text-align:center}
img{width:200px;margin:0 auto 18px;display:block}
h1{font-weight:900;letter-spacing:.02em;text-transform:uppercase;font-size:34px;margin:0}
.tag{font-style:italic;color:#FFB300;letter-spacing:.14em;margin:6px 0 30px}
p{color:#CFCBE3;margin:0 0 18px}
form{display:grid;gap:12px}
input{font:inherit;font-size:17px;color:#fff;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.25);border-radius:999px;padding:14px 22px;text-align:center}
input:focus{outline:none;border-color:#FFB300;box-shadow:0 0 0 3px rgba(255,179,0,.25)}
button{font:inherit;font-weight:700;font-size:16px;color:#0B1033;border:0;border-radius:999px;padding:14px 24px;cursor:pointer;background:linear-gradient(90deg,#FFB300,#FF7510 55%,#FF4D00)}
.err{color:#FF9A8A;min-height:1.4em;margin-top:12px;font-size:15px}
.bar{display:flex;align-items:center;gap:10px;margin-top:34px}.bar i{flex:1;height:6px;border-radius:6px;background:rgba(255,255,255,.12);overflow:hidden}
.bar i b{display:block;width:97%;height:100%;background:linear-gradient(90deg,#FFB300,#FF7510 55%,#FF4D00)}.bar span{color:#FF7510;font-weight:900}
</style></head><body><main class="card">
<img src="/heads-mic.svg" alt="">
<h1>Almost Future</h1><div class="tag">Always almost there.</div>
<p>This is a private preview. Enter the password to come in.</p>
<form method="post" action="/__login"><input type="hidden" name="next" value="${esc(next)}">
<label for="pw" style="position:absolute;left:-9999px">Password</label>
<input id="pw" name="password" type="password" autocomplete="current-password" placeholder="Password" required autofocus>
<button type="submit">Let me in</button></form>
<div class="err" role="alert">${wrong ? 'That password isn\u2019t right.' : ''}</div>
<div class="bar" aria-hidden="true"><i><b></b></i><span>97%</span></div>
</main></body></html>`;
  return new Response(html, { status: 401, headers: { 'Content-Type': 'text/html; charset=utf-8', 'X-Robots-Tag': NOINDEX, 'Cache-Control': 'no-store' } });
}
