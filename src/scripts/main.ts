import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import type { Horizon } from './horizon';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduced = root.classList.contains('reduced');
const $ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => r.querySelector<T>(s);
const $$ = <T extends Element = HTMLElement>(s: string, r: ParentNode = document) => Array.from(r.querySelectorAll<T>(s));

/* ---------- smooth scroll ---------- */
let lenis: Lenis | null = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.11, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis!.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
$$<HTMLAnchorElement>('a[href*="#"]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const url = new URL(a.href);
    if (url.pathname !== location.pathname || url.hash.length < 2) return;
    const target = document.querySelector(url.hash);
    if (!target) return;
    e.preventDefault();
    history.replaceState(null, '', url.hash);
    lenis ? lenis.scrollTo(target as HTMLElement, { offset: -70 }) : target.scrollIntoView();
  }),
);

/* ---------- nav background once scrolled ---------- */
const nav = $('.nav');
ScrollTrigger.create({ start: 80, end: 'max', onToggle: (st) => nav?.classList.toggle('is-scrolled', st.isActive) });

/* ---------- the 97% bar: reading progress that never reaches 100 ---------- */
gsap.to('.bar97 i', { scaleX: 0.97, ease: 'none', scrollTrigger: { start: 0, end: 'max', scrub: true } });

/* ---------- horizon canvas (lazy, after first paint) ---------- */
let horizon: Horizon | null = null;
let pending = 'dawn';
const show = (name: string) => { pending = name; horizon?.show(name); };
const canvas = $<HTMLCanvasElement>('#horizon');
if (canvas) {
  const boot = () => import('./horizon').then(({ Horizon }) => { horizon = new Horizon(canvas, reduced, pending); });
  const idle = (window as any).requestIdleCallback || ((f: () => void) => setTimeout(f, 200));
  if (document.readyState === 'complete') idle(boot, { timeout: 800 });
  else addEventListener('load', () => idle(boot, { timeout: 800 }), { once: true });
}
const chapters = $$('[data-chapter]');
if (chapters.length) {
  chapters.forEach((el) =>
    ScrollTrigger.create({
      trigger: el, start: 'top 55%', end: 'bottom 45%',
      onEnter: () => show(el.dataset.scene || 'cruise'), onEnterBack: () => show(el.dataset.scene || 'cruise'),
    }),
  );
} else {
  show(root.hasAttribute('data-calm') ? 'night' : 'cruise');
}

/* ---------- hero wordmark ---------- */
const word = $('[data-split-chars]');
if (word) {
  const text = word.textContent || '';
  word.setAttribute('aria-label', text);
  word.innerHTML = text.split(' ').map((w) =>
    `<span class="wd" aria-hidden="true">${w.split('').map((c) => `<span class="ch">${c}</span>`).join('')}</span>`).join(' ');
  if (!reduced) {
    // Transform only, never opacity from 0: the wordmark is the LCP element.
    gsap.timeline()
      .from('.hero__mark', { y: 30, scale: 0.92, duration: 1.2, ease: 'expo.out' }, 0)
      .from('.hero__word .ch', { yPercent: 60, rotateX: -50, duration: 1, ease: 'expo.out', stagger: 0.04 }, 0.05)
      .to('.hero [data-reveal]', { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08 }, 0.35);
    gsap.to('.hero__inner', { yPercent: -12, opacity: 0.2, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
  }
}

/* ---------- generic reveals ---------- */
if (reduced) gsap.set('[data-reveal]', { opacity: 1, y: 0 });
else {
  ScrollTrigger.batch('[data-reveal]:not(.hero [data-reveal])', {
    start: 'top 90%',
    onEnter: (els) => gsap.to(els, { opacity: 1, y: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, overwrite: true }),
  });
}

/* ---------- the conversation: bubbles arrive as you scroll ---------- */
const thread = $('[data-chat]');
if (thread && !reduced) {
  const bubbles = $$('.bubble', thread);
  gsap.set(bubbles, { opacity: 0, y: 30, scale: 0.96 });
  gsap.timeline({ scrollTrigger: { trigger: thread, start: 'top 80%', end: 'bottom 45%', scrub: 0.6 } })
    .to(bubbles, { opacity: 1, y: 0, scale: 1, stagger: 0.5, duration: 0.6, ease: 'power2.out' });
}

/* ---------- manifesto: words light up ---------- */
$$('[data-scrub-words]').forEach((p) => {
  const hot = new Set((p.dataset.hot || '').split(' '));
  p.innerHTML = (p.textContent || '').trim().split(/\s+/)
    .map((w) => `<span class="w${hot.has(w.toLowerCase().replace(/[^a-z]/g, '')) ? ' hot' : ''}">${w}</span>`).join(' ');
  if (reduced) return;
  const words = $$('.w', p);
  ScrollTrigger.create({
    trigger: p, start: 'top 75%', end: 'bottom 40%', scrub: true,
    onUpdate: (st) => {
      const lit = Math.floor(st.progress * words.length * 1.05);
      words.forEach((w, i) => (w.style.opacity = i < lit ? '1' : '0.16'));
    },
  });
});

/* ---------- the big 97% bar fills and sticks ---------- */
$$('[data-p97]').forEach((bar) => {
  const fill = $('.fill', bar)!;
  const num = $('[data-p97-num]', bar)!;
  if (reduced) return;
  const o = { v: 0 };
  gsap.set(fill, { scaleX: 0 });
  gsap.timeline({ scrollTrigger: { trigger: bar, start: 'top 85%', end: 'top 35%', scrub: 0.5 } })
    .to(o, { v: 97, ease: 'power2.out', onUpdate: () => { num.textContent = `${Math.round(o.v)}%`; gsap.set(fill, { scaleX: o.v / 97 }); } });
});

/* ---------- running order lights up along a 45-minute timeline ---------- */
const order = $('[data-order]');
if (order) {
  const items = $$('li', order);
  const line = $('[data-timeline]');
  ScrollTrigger.create({
    trigger: order, start: 'top 75%', end: 'bottom 40%', scrub: true,
    onUpdate: (st) => {
      const n = Math.ceil(st.progress * items.length);
      items.forEach((li, i) => li.classList.toggle('is-lit', i < n));
      if (line) gsap.set(line, { scaleX: st.progress });
    },
  });
  if (reduced) { items.forEach((li) => li.classList.add('is-lit')); if (line) gsap.set(line, { scaleX: 1 }); }
}

/* ---------- blast radius rings ripple out ---------- */
const rings = $('[data-rings]');
if (rings && !reduced) {
  const groups = $$('.ring', rings);
  gsap.set(groups, { opacity: 0, scale: 0.6, transformOrigin: '0 0' });
  gsap.set('.rings .core, .rings .core-label', { scale: 0.4, transformOrigin: '0 0' });
  gsap.timeline({ scrollTrigger: { trigger: rings, start: 'top 80%', end: 'bottom 50%', scrub: 0.6 } })
    .to('.rings .core, .rings .core-label', { scale: 1, duration: 0.5 })
    .to(groups, { opacity: 1, scale: 1, stagger: 0.35, duration: 0.6, ease: 'power2.out' }, 0.2);
}

/* ---------- Toronto to Manchester arc draws in ---------- */
const arc = $<SVGPathElement>('[data-arc]');
if (arc && !reduced) {
  gsap.fromTo(arc, { strokeDashoffset: 300 }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: arc, start: 'top 90%', end: 'top 50%', scrub: true } });
}

/* ---------- launch countdown ---------- */
$$('[data-countdown]').forEach((el) => {
  const days = Math.max(0, Math.ceil((new Date(el.dataset.countdown!).getTime() - Date.now()) / 86400000));
  el.textContent = String(days);
});

/* ---------- newsletter ---------- */
$$<HTMLFormElement>('[data-signup]').forEach((form) => {
  const msg = form.parentElement!.querySelector<HTMLElement>('[data-signup-msg]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button')!;
    btn.disabled = true;
    if (msg) { msg.className = 'form__msg'; msg.textContent = 'Signing you up...'; }
    try {
      const res = await fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || 'Something went wrong. Please try again.');
      if (msg) { msg.className = 'form__msg ok'; msg.textContent = data.message || "You're on the list. See you in the almost future."; }
      form.reset();
    } catch (err) {
      if (msg) { msg.className = 'form__msg err'; msg.textContent = (err as Error).message; }
    } finally {
      btn.disabled = false;
    }
  });
});

/* ---------- YouTube: load the player only on click ---------- */
$$<HTMLButtonElement>('[data-yt]').forEach((b) =>
  b.addEventListener('click', () => {
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${b.dataset.yt}?autoplay=1&rel=0`;
    f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    f.title = b.dataset.title || 'Episode video';
    b.parentElement!.append(f);
    b.remove();
  }),
);

addEventListener('load', () => ScrollTrigger.refresh());
