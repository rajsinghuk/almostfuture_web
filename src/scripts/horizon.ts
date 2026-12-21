// The synthwave horizon behind the page: a striped sun, a perspective grid that rolls toward
// the viewer as you scroll, and a few stars. On the home page ('journey') the sun sets steadily
// as you scroll down, never jumping about, and a crescent moon rises over the last stretch. Light by design: Canvas 2D, ~30fps on phones,
// pauses when the tab is hidden, and draws a single still frame under reduced motion.

type Scene = { moon: number; sunX: number; sunY: number; sunR: number; horizon: number; grid: number; glow: number; stars: number; alpha: number };

// sunY: 0 = sun sits fully above the horizon, 1 = fully set. horizon: fraction of the height.
export const scenes: Record<string, Scene> = {
  dawn: { moon: 0, sunX: 0.72, sunY: 0.12, sunR: 0.2, horizon: 0.7, grid: 0.42, glow: 0.9, stars: 0.5, alpha: 1 },
  cruise: { moon: 0, sunX: 0.84, sunY: 0.68, sunR: 0.17, horizon: 0.74, grid: 0.26, glow: 0.55, stars: 0.6, alpha: 0.55 },
  horizon: { moon: 0, sunX: 0.86, sunY: 0.42, sunR: 0.22, horizon: 0.72, grid: 0.34, glow: 0.8, stars: 0.5, alpha: 0.75 },
  sunset: { moon: 0, sunX: 0.26, sunY: 0.74, sunR: 0.24, horizon: 0.76, grid: 0.3, glow: 0.7, stars: 0.7, alpha: 0.6 },
  dusk: { moon: 0, sunX: 0.5, sunY: 0.8, sunR: 0.2, horizon: 0.8, grid: 0.24, glow: 0.45, stars: 0.85, alpha: 0.55 },
  glow: { moon: 0, sunX: 0.5, sunY: 0.8, sunR: 0.26, horizon: 0.8, grid: 0.3, glow: 0.75, stars: 0.7, alpha: 0.7 },
  night: { moon: 1, sunX: 0.5, sunY: 1.05, sunR: 0.18, horizon: 0.82, grid: 0.2, glow: 0.25, stars: 1, alpha: 0.6 },
};

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (a: number, b: number, v: number) => { const x = clamp((v - a) / (b - a)); return x * x * (3 - 2 * x); };

/** The home page as one sunset: p is how far down the page you are (0 to 1). */
function journey(p: number, mobile: boolean): Scene {
  const set = smooth(0, 0.8, p); // the sun is fully down by 80% of the way
  const settle = smooth(0, 0.12, p); // leaving the hero: grid and glow calm down
  const sc: Scene = {
    sunX: lerp(0.7, 0.9, set), // sets on a slant, drifting left to right as it sinks (northern-hemisphere sunset)
    sunY: lerp(0.12, 1.08, set),
    sunR: 0.2,
    horizon: lerp(0.7, 0.78, settle),
    grid: lerp(0.42, 0.28, settle),
    glow: lerp(0.9, 0.3, set),
    stars: lerp(0.45, 1, set),
    alpha: lerp(1, 0.66, settle),
    moon: smooth(0.8, 0.97, p), // then the moon comes up
  };
  return mobile ? { ...sc, sunX: lerp(0.36, 0.66, set), sunY: lerp(0.6, 1.08, set), horizon: Math.max(sc.horizon, 0.84), alpha: sc.alpha * 0.75 } : sc;
}
const progress = () => clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight));

export class Horizon {
  private ctx: CanvasRenderingContext2D;
  private w = 0;
  private h = 0;
  private dpr = 1;
  private cur: Scene = { ...scenes.dawn };
  private target: Scene = scenes.dawn;
  private travel = 0;
  private lastScroll = scrollY;
  private stars: { x: number; y: number; r: number; tw: number }[] = [];
  private raf = 0;
  private frame = 0;
  private started = false;
  private journey = false;
  private mobile = matchMedia('(max-width: 860px)').matches;

  constructor(private canvas: HTMLCanvasElement, private reduced: boolean, initial = 'dawn') {
    this.ctx = canvas.getContext('2d')!;
    this.show(initial);
    this.resize();
    addEventListener('resize', () => { this.resize(); if (this.reduced) this.draw(0); });
    for (let i = 0; i < (this.mobile ? 60 : 120); i++) {
      this.stars.push({ x: Math.random(), y: Math.random() * 0.7, r: Math.random() * 1.2 + 0.3, tw: Math.random() * Math.PI * 2 });
    }
    document.addEventListener('visibilitychange', () => (document.hidden ? cancelAnimationFrame(this.raf) : this.loop()));
    if (reduced) {
      this.draw(0);
      let queued = false;
      addEventListener('scroll', () => {
        if (!this.journey || queued) return;
        queued = true;
        requestAnimationFrame(() => { queued = false; this.cur = journey(progress(), this.mobile); this.draw(0); });
      }, { passive: true });
    } else this.loop();
  }

  show(name: string) {
    this.journey = name === 'journey';
    if (this.journey) {
      this.target = journey(progress(), this.mobile);
      if (!this.started || this.reduced) this.cur = { ...this.target };
      this.started = true;
      if (this.reduced) this.draw(0);
      return;
    }
    const sc = scenes[name] || scenes.cruise;
    // Phones: keep the sun centred and lower, behind the grid, so it never sits under text.
    const first = !this.started;
    this.started = true;
    this.target = this.mobile ? { ...sc, sunX: 0.5, sunY: Math.max(sc.sunY, 0.6), horizon: Math.max(sc.horizon, 0.84), alpha: sc.alpha * 0.75 } : sc;
    if (this.reduced || first) this.cur = { ...this.target };
    if (this.reduced) this.draw(0);
  }

  private resize() {
    this.dpr = Math.min(devicePixelRatio || 1, this.mobile ? 1.5 : 2);
    this.w = innerWidth;
    this.h = innerHeight;
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop);
    if (this.mobile && this.frame++ % 2) return; // ~30fps on phones
    const t = performance.now() / 1000;
    if (this.journey) this.target = journey(progress(), this.mobile);
    const k = this.journey ? 0.09 : 0.04;
    (Object.keys(this.cur) as (keyof Scene)[]).forEach((key) => (this.cur[key] = lerp(this.cur[key], this.target[key], k)));
    // Scrolling moves you toward the horizon; idle drift keeps it alive.
    const dy = scrollY - this.lastScroll;
    this.lastScroll = scrollY;
    this.travel += 0.0035 + Math.min(Math.abs(dy), 120) * 0.0009;
    this.draw(t);
  };

  private draw(t: number) {
    const { ctx, w, h } = this;
    const s = this.cur;
    const hy = h * s.horizon;
    const cx = w / 2;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = s.alpha;

    // stars
    ctx.fillStyle = '#FFFFFF';
    for (const st of this.stars) {
      const a = s.stars * (0.35 + 0.35 * Math.sin(t * 1.3 + st.tw));
      if (st.y * h > hy - 8) continue;
      ctx.globalAlpha = s.alpha * a;
      ctx.fillRect(st.x * w, st.y * h, st.r, st.r);
    }
    ctx.globalAlpha = s.alpha;

    // horizon glow
    const gx = lerp(cx, w * s.sunX, 0.7);
    const glow = ctx.createRadialGradient(gx, hy, 0, gx, hy, Math.max(w, h) * 0.7);
    glow.addColorStop(0, `rgba(255,117,16,${0.38 * s.glow})`);
    glow.addColorStop(0.35, `rgba(58,18,48,${0.35 * s.glow})`);
    glow.addColorStop(1, 'rgba(11,16,51,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, hy + 2);

    // sun, with the classic stripes cut out of its lower half
    const R = Math.min(w, h * 1.4) * s.sunR;
    const sx = w * s.sunX;
    const sy = hy - R + s.sunY * R * 2;
    if (sy - R < hy) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, hy);
      ctx.clip();
      const sun = ctx.createLinearGradient(0, sy - R, 0, sy + R);
      sun.addColorStop(0, '#FFB300');
      sun.addColorStop(0.55, '#FF7510');
      sun.addColorStop(1, '#FF4D00');
      ctx.shadowColor = 'rgba(255,117,16,.55)';
      ctx.shadowBlur = 50;
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(sx, sy, R, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(sx, sy, R + 1, 0, Math.PI * 2);
      ctx.clip(); // cut the stripes from the disc only, not from its glow
      ctx.globalCompositeOperation = 'destination-out';
      for (let i = 0; i < 7; i++) {
        const by = sy + R * (0.08 + i * 0.14);
        const bh = R * (0.018 + i * 0.012);
        ctx.fillRect(sx - R, by, R * 2, bh);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
    }

    // the moon: a pale crescent rising where the sun went down
    if (s.moon > 0.01) {
      const mr = Math.min(w, h * 1.4) * (this.mobile ? 0.07 : 0.06);
      // It rises on a slant, up and to the right at about 45 degrees, like a real moonrise.
      const rise = s.moon * (mr * 2 + h * 0.14);
      const mx = w * (this.mobile ? 0.62 : 0.6) - (mr * 2 + h * 0.14) + rise; // ends behind the main panels
      const my = hy + mr - rise;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, hy);
      ctx.clip();
      ctx.globalAlpha = s.alpha * Math.min(1, s.moon * 1.5);
      ctx.shadowColor = 'rgba(207,203,227,.55)';
      ctx.shadowBlur = 36;
      ctx.fillStyle = '#F3F0FA';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.beginPath();
      ctx.arc(mx, my, mr + 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(mx + mr * 0.5, my - mr * 0.22, mr * 0.92, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.restore();
      ctx.globalAlpha = s.alpha;
    }

    // floor
    const floor = ctx.createLinearGradient(0, hy, 0, h);
    floor.addColorStop(0, '#1F0C2E');
    floor.addColorStop(1, '#070A24');
    ctx.fillStyle = floor;
    ctx.fillRect(0, hy, w, h - hy);

    // perspective grid
    const depth = h - hy;
    ctx.lineWidth = 1;
    // horizontal lines, receding
    const rows = 16;
    const off = this.travel % 1;
    for (let i = 0; i < rows; i++) {
      const z = (i + 1 - off) / rows; // 0..1, near horizon -> near viewer
      const y = hy + depth * z * z;
      const a = s.grid * Math.min(1, z * 2.2);
      ctx.strokeStyle = `rgba(255,117,16,${a})`;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // vertical lines, converging on the vanishing point
    const cols = this.mobile ? 14 : 22;
    const spread = w * 2.4;
    for (let i = 0; i <= cols; i++) {
      const xb = cx - spread / 2 + (spread * i) / cols;
      const g = ctx.createLinearGradient(0, hy, 0, h);
      g.addColorStop(0, 'rgba(255,117,16,0)');
      g.addColorStop(1, `rgba(255,117,16,${s.grid})`);
      ctx.strokeStyle = g;
      ctx.beginPath();
      ctx.moveTo(cx + (xb - cx) * 0.02, hy);
      ctx.lineTo(xb, h);
      ctx.stroke();
    }
    // the horizon line itself
    ctx.strokeStyle = `rgba(255,179,0,${0.55 * s.glow})`;
    ctx.shadowColor = 'rgba(255,117,16,.8)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, hy);
    ctx.lineTo(w, hy);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.globalAlpha = 1;
  }
}
