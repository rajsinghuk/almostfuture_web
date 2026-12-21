// Builds the favicon, app icons, logo and share card from the brand SVG.
// Needs Google Chrome (for rendering) and macOS `sips` (for resizing). Run: npm run brand
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(new URL('..', import.meta.url).pathname);
const pub = join(root, 'public');
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = join(tmpdir(), 'af-brand');
mkdirSync(tmp, { recursive: true });

const mark = readFileSync(join(pub, 'heads-mic.svg'), 'utf8');
const inner = mark.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').replace(/<title>[\s\S]*?<\/title>/, '');

// Favicon: the heads-and-mic mark on a navy-to-plum tile with an orange glow.
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<defs><linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0B1033"/><stop offset=".6" stop-color="#1B0E3A"/><stop offset="1" stop-color="#3A1230"/></linearGradient>
<radialGradient id="g" cx=".85" cy=".8" r=".6"><stop offset="0" stop-color="#FF7510" stop-opacity=".55"/><stop offset="1" stop-color="#FF7510" stop-opacity="0"/></radialGradient></defs>
<rect width="64" height="64" rx="14" fill="url(#b)"/><rect width="64" height="64" rx="14" fill="url(#g)"/>
<svg x="3" y="14" width="58" height="31" viewBox="0 14 280 150">${inner}</svg>
<rect x="10" y="50" width="44" height="4" rx="2" fill="#ffffff" fill-opacity=".15"/><rect x="10" y="50" width="42.7" height="4" rx="2" fill="#FF7510"/>
</svg>`;
writeFileSync(join(pub, 'favicon.svg'), favicon);

function shot(html, w, h, out) {
  const file = join(tmp, 'page.html');
  writeFileSync(file, html);
  execFileSync(chrome, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--window-size=${w},${h}`, '--virtual-time-budget=6000', `--screenshot=${out}`, `file://${file}`], { stdio: 'ignore' });
}

const fonts = `<link href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,700;0,900;1,500&display=swap" rel="stylesheet">`;

// App icons
const iconHtml = (s) => `<html><body style="margin:0;background:#0B1033"><img src="data:image/svg+xml;base64,${Buffer.from(favicon).toString('base64')}" width="${s}" height="${s}" style="display:block"></body></html>`;
for (const [s, name] of [[512, 'icon-512.png'], [192, 'icon-192.png'], [180, 'apple-touch-icon.png'], [32, 'favicon-32.png']]) {
  const big = Math.max(s, 128);
  shot(iconHtml(big), big, big, join(tmp, name));
  if (big !== s) execFileSync('sips', ['-z', String(s), String(s), join(tmp, name), '--out', join(pub, name)], { stdio: 'ignore' });
  else copyFileSync(join(tmp, name), join(pub, name));
}

// Logo for schema.org and podcast directories: the final artwork from the brain, 1254px square, as-is.
copyFileSync(join(root, 'scripts', 'logo-source.png'), join(pub, 'logo.png'));

// Share card 1200x630
const og = `<html><head>${fonts}<style>
body{margin:0;width:1200px;height:630px;overflow:hidden;font-family:Montserrat,Arial,sans-serif;color:#fff;
background:linear-gradient(100deg,#0B1033 0%,#1B0E3A 55%,#3A1230 80%,#8A2A10 93%,#FF7510 100%);position:relative}
.sun{position:absolute;right:70px;top:120px;width:300px;height:300px;border-radius:50%;background:linear-gradient(#FFB300,#FF7510 55%,#FF4D00);
box-shadow:0 0 80px rgba(255,117,16,.6);-webkit-mask:linear-gradient(#000 52%,transparent 52% 56%,#000 56% 63%,transparent 63% 68%,#000 68% 75%,transparent 75% 81%,#000 81% 87%,transparent 87% 94%,#000 94%)}
.floor{position:absolute;left:0;right:0;bottom:0;height:170px;background:linear-gradient(#1F0C2E,#070A24);border-top:2px solid rgba(255,179,0,.7);
box-shadow:0 -6px 30px rgba(255,117,16,.45)}
.floor:before{content:'';position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(255,117,16,.35) 0 1px,transparent 1px 80px);transform:perspective(220px) rotateX(55deg);transform-origin:top}
.floor:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(180deg,rgba(255,117,16,.3) 0 1px,transparent 1px 34px)}
.c{position:absolute;left:80px;top:56px}
.mark{width:190px;display:block;margin-bottom:14px}
h1{font-weight:900;font-size:84px;line-height:.92;margin:0;letter-spacing:.005em;text-shadow:0 0 40px rgba(255,117,16,.35)}
.p{font-weight:700;letter-spacing:.6em;font-size:20px;margin:16px 0 4px}
.t{font-style:italic;font-weight:500;color:#FFB300;letter-spacing:.14em;font-size:24px}
.bar{position:absolute;left:80px;bottom:56px;width:620px;display:flex;align-items:center;gap:16px;z-index:2}
.tr{flex:1;height:12px;border-radius:12px;background:rgba(255,255,255,.14);overflow:hidden}.f{width:97%;height:100%;background:linear-gradient(90deg,#FFB300,#FF7510 55%,#FF4D00)}
.bar b{color:#FF7510;font-weight:900;font-size:30px}
</style></head><body><div class="sun"></div><div class="floor"></div>
<div class="c"><img class="mark" src="file://${join(pub, 'heads-mic.svg')}"><h1>ALMOST<br>FUTURE</h1><div class="p">PODCAST</div><div class="t">Always almost there.</div></div>
<div class="bar"><div class="tr"><div class="f"></div></div><b>97%</b></div></body></html>`;
shot(og, 1200, 630, join(tmp, 'og.png'));
execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '86', join(tmp, 'og.png'), '--out', join(pub, 'og.jpg')], { stdio: 'ignore' });

rmSync(tmp, { recursive: true, force: true });
console.log('Brand images written to public/');
