/*
  The jar's physics and drawing, for the site's footer, the ball pit (Footer.tsx). Every visit is a small circle of the lander's
  glass, resting in a pile on the jar's floor: circles fall, roll off each other and come to rest. Drag through the
  pile to stir it, flick one to throw it, click one and it pops the way the lander's glass does (GlassField.tsx): it
  presses in, bursts into three or four soft blobs that stretch the way they fly and wobble when they land, and after
  a second they find each other and it comes back whole, with the glass's little overshoot.

  Positions are solved rather than sprung (position-based dynamics), so a deep pile stands still without jitter. The
  jar rests all at once: once every circle has kept to its spot for a moment, they all sleep, and the first touch wakes
  them all again, so no circle is ever left resting on one that has moved away. Nothing runs while nothing moves.
*/


const GRAVITY = 2600; // px/s²
const AIR = 0.3; // speed decays by e^-0.3 a second in the air
const RUB = 5; // and by e^-5 a second while touching something, so a pile settles instead of flowing
const ITERATIONS = 4; // passes that push overlapping circles apart, each substep
const TICK = 1 / 240; // s: every substep is this long, however the frames come, so a pile at rest stays at rest
const REST_DRIFT = 0.6; // px: a circle kept within this of one spot for SLEEP_AFTER seconds is still, even if the
// pile nudges it back and forth a little; when every circle is, the jar rests
const SLEEP_AFTER = 0.25;
const CALM_SPEED = 60; // px/s: if nothing has gone faster than this for CALM_AFTER seconds, the jar rests anyway
const CALM_AFTER = 3;
const WAKE_OVERLAP = 0.2; // a resting jar wakes when a moving circle presses this far (of a radius) into one at rest
const WAKE_SPEED = 120; // or touches one moving this fast
const BOUNCE = 0.45; // energy kept off the jar's walls, when hit harder than BOUNCE_FROM
const BOUNCE_FROM = 240;
const MAX_SPEED = 3500;
const DROP_SPEED = 1100; // your circle falls in no faster than this, so it lands on the pile, not into it
// As the lander's glass (GlassField.tsx): thrown into a wall this hard it pops; let go this soon and this close to
// where it was taken, it was a click, and it pops where it is
const POP = 1250;
const CLICK = { ms: 320, px: 10 };
const SQUASH = 90; // ms it presses in before it pops
const MEND_AFTER = 1200; // ms the blobs bounce around before they find each other
const MEND_STIFFNESS = 60;
const MEND_DAMPING = 13;
const JELLY_STIFFNESS = 260; // how fast a blob's stretch springs back, with a wobble or two
const JELLY_DAMPING = 9;
const BLOB_BOUNCE = 0.45;
const FORM = 520; // ms the circle takes to pop back whole
// GlassField's pop back, as keyframes: progress, width, height
const FORM_KEYS = [
  [0, 0.62, 0.78],
  [0.4, 1.1, 0.9],
  [0.7, 0.96, 1.05],
  [1, 1, 1],
];

const WAITING = 0; // yours, before it drops in
const WHOLE = 1;
const SQUASHING = 2;
const POPPED = 3;

type Blob = {
  x: number; // its middle
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  m: number; // its share of the circle
  d: number; // above 0 it's wider and shorter, below 0 narrower and taller
  dv: number;
  shrink: number; // 1, until it's nearly back with the others
};

type Circle = {
  x: number; // its middle
  y: number;
  px: number; // where it was at the start of the substep
  py: number;
  vx: number;
  vy: number;
  ivx: number; // its speed before anything pushed it this substep, for how hard it hit a wall
  ivy: number;
  r: number;
  size: number; // its radius right now: smaller while it pops back whole
  inv: number; // how easily it's pushed; bigger circles are heavier
  color: number; // which sprite it's stamped with: one per palette color, then the clear glass
  you: boolean;
  mode: number;
  held: boolean;
  asleep: boolean;
  still: number; // seconds it has kept to one spot
  restX: number; // the spot
  restY: number;
  fresh: boolean; // just woken: the squeeze it slept in mustn't turn into speed
  touching: boolean;
  spooned: boolean; // pushed by the stirring pointer this substep
  thrown: boolean;
  entering: boolean; // coming in through the top
  dropping: boolean; // yours, falling in, until it first touches something
  hit: { nx: number; ny: number } | null; // the wall it met this substep
  squash: { at: number; nx: number; ny: number } | null;
  blobs: Blob[] | null;
  poppedAt: number;
  mend: { x: number; y: number } | null;
  formedAt: number;
};

export type Sprite = { canvas: HTMLCanvasElement; k: number }; // k: the sprite's size over its circle's

// A number in [0, 1) that's the same for the same visit every time (mulberry32's first step)
export function noise(seed: number) {
  let t = (seed * 2654435761 + 0x6d2b79f5) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

// cubic-bezier(0.2, 0.7, 0.3, 1), the pop back's easing in GlassField
function ease(t: number) {
  const [x1, y1, x2, y2] = [0.2, 0.7, 0.3, 1];
  const at = (u: number, a: number, b: number) => 3 * (1 - u) * (1 - u) * u * a + 3 * (1 - u) * u * u * b + u * u * u;
  const slope = (u: number, a: number, b: number) => 3 * (1 - u) * (1 - u) * a + 6 * (1 - u) * u * (b - a) + 3 * u * u * (1 - b);
  let u = t;
  for (let i = 0; i < 8; i++) {
    const off = at(u, x1, x2) - t;
    if (Math.abs(off) < 1e-5) break;
    u = clamp(u - off / (slope(u, x1, x2) || 1), 0, 1);
  }
  return at(u, y1, y2);
}

function formScale(t: number) {
  const p = ease(clamp(t, 0, 1));
  for (let k = 0; k < FORM_KEYS.length - 1; k++) {
    const [a, aw, ah] = FORM_KEYS[k];
    const [b, bw, bh] = FORM_KEYS[k + 1];
    if (p <= b) {
      const f = (p - a) / (b - a);
      return [aw + (bw - aw) * f, ah + (bh - ah) * f];
    }
  }
  return [1, 1];
}

function circle(x: number, y: number, r: number, color: number, you: boolean): Circle {
  return {
    ...{ x, y, px: x, py: y, restX: x, restY: y, vx: 0, vy: 0, ivx: 0, ivy: 0, r, size: r, inv: 1, color, you },
    ...{ mode: you ? WAITING : WHOLE, held: false, asleep: false, still: 0, fresh: false, touching: false, spooned: false, thrown: false, entering: false, dropping: false },
    ...{ hit: null, squash: null, blobs: null, poppedAt: 0, mend: null, formedAt: -Infinity },
  };
}

export class Jar {
  readonly w: number;
  readonly h: number;
  readonly corner: number; // the jar's corner radius, inside its edge
  circles: Circle[] = [];
  you: Circle | null = null;
  landed = false; // yours has come to rest since it dropped in
  private calm = 0; // seconds nothing has moved faster than CALM_SPEED
  private spare = 0; // seconds of the last frame not yet stepped through
  mean = 10; // the circles' radius, before each is varied a little
  maxR = 10;
  private grab = { c: null as Circle | null, dx: 0, dy: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, vx: 0, vy: 0, at: 0, downAt: 0, downX: 0, downY: 0 };
  private stir = { on: false, r: 0, x: 0, y: 0, fromX: 0, fromY: 0, toX: 0, toY: 0, vx: 0, vy: 0, at: 0 };
  // A grid that finds a circle's neighbours
  private cell = 20;
  private cols = 1;
  private rows = 1;
  private above = 0; // the grid reaches this far above the jar, for a circle dropping in
  private start = new Int32Array(1);
  private fillAt = new Int32Array(1);
  private order = new Int32Array(0);
  private cellOf = new Int32Array(0);

  constructor(w: number, h: number, corner: number) {
    this.w = w;
    this.h = h;
    this.corner = corner;
  }

  // The pile: the others from the floor up, oldest first, then yours waiting above. Their size is set so the pile comes
  // to about `pile` px deep; settled before it's ever drawn.
  fill(others: { color: number; seed: number }[], yours: number, pile: number) {
    const n = others.length + 1;
    const largest = Math.min(22, this.w / 18);
    const r = clamp(Math.sqrt((this.w * pile * 0.8) / (n * Math.PI)), Math.min(4, largest), largest);
    this.mean = r;
    this.maxR = r * 1.12;
    this.cell = this.maxR * 2;
    this.above = this.maxR * 4;
    this.cols = Math.ceil(this.w / this.cell) + 1;
    this.rows = Math.ceil((this.h + this.above) / this.cell) + 1;
    this.start = new Int32Array(this.cols * this.rows + 1);
    this.fillAt = new Int32Array(this.cols * this.rows);

    const across = Math.max(1, Math.floor(this.w / (r * 2.05)));
    const gap = this.w / across;
    this.circles = others.map(({ color, seed }, i) => {
      const row = Math.floor(i / across);
      const col = i % across;
      const size = r * (0.88 + 0.24 * noise(seed * 7 + 1));
      const x = clamp((col + 0.5 + (row % 2) * 0.5) * gap + (noise(seed * 3 + 2) - 0.5) * r * 0.4, size, this.w - size);
      const y = this.h - r - row * r * 1.75;
      return circle(x, y, size, color, false);
    });
    this.you = circle(this.w / 2, -r, r, yours, true);
    this.circles.push(this.you);
    for (const c of this.circles) c.inv = (r * r) / (c.r * c.r);
    this.order = new Int32Array(this.circles.length);
    this.cellOf = new Int32Array(this.circles.length);

    for (let i = 0; i < 300 && this.moving(0); i++) this.substep(1 / 120, 0, 1);
    this.rest();
  }

  // Everything comes to rest where it is
  private rest() {
    for (const c of this.circles) {
      if (c.mode !== WHOLE) continue;
      Object.assign(c, { asleep: true, vx: 0, vy: 0, still: 0, thrown: false });
    }
  }

  // Yours drops in through the top of the jar, here across, from `from` above the jar's top, out of sight
  dropYou(x: number, from = 0) {
    const c = this.you;
    if (!c || c.mode !== WAITING) return;
    Object.assign(c, { x: clamp(x, c.r, this.w - c.r), y: -c.r - from, vx: 0, vy: 0, mode: WHOLE, entering: true, dropping: true, asleep: false });
    c.px = c.x;
    c.py = c.y;
    this.landed = false;
  }

  // Yours, already resting on top, with no fall to watch (reduced motion, or the jar redrawn at a new size)
  placeYou(x: number) {
    this.dropYou(x);
    const c = this.you;
    for (let i = 0; i < 600 && c && !c.asleep; i++) this.substep(1 / 120, 0, 1);
    this.rest();
    this.landed = true;
  }

  // Where yours is, for the pill beside it
  youSpot() {
    const c = this.you;
    if (!c) return null;
    return { x: c.x, y: c.y, r: c.r, on: this.landed && c.mode === WHOLE };
  }

  // The circle under a point, the topmost first
  hit(x: number, y: number) {
    const held = this.grab.c;
    const reach = (c: Circle) => c.mode === WHOLE && Math.hypot(c.x - x, c.y - y) < Math.max(c.r, 7);
    if (held && reach(held)) return held;
    if (this.you && reach(this.you)) return this.you;
    for (let i = this.circles.length - 1; i >= 0; i--) if (reach(this.circles[i])) return this.circles[i];
    return null;
  }

  take(c: Circle, x: number, y: number, now: number) {
    if (c.mode !== WHOLE) return;
    const g = this.grab;
    Object.assign(c, { held: true, asleep: false, still: 0, vx: 0, vy: 0, thrown: false });
    Object.assign(g, { c, dx: x - c.x, dy: y - c.y, fromX: c.x, fromY: c.y, toX: c.x, toY: c.y, vx: 0, vy: 0, at: now, downAt: now, downX: x, downY: y });
    // What it held up comes down
    this.wake();
  }

  drag(x: number, y: number, now: number) {
    const g = this.grab;
    const c = g.c;
    if (!c) return;
    const to = this.inside(x - g.dx, y - g.dy, c.r);
    const dt = Math.max(8, now - g.at) / 1000;
    g.vx = g.vx * 0.4 + ((to.x - g.toX) / dt) * 0.6;
    g.vy = g.vy * 0.4 + ((to.y - g.toY) / dt) * 0.6;
    g.toX = to.x;
    g.toY = to.y;
    g.at = now;
  }

  // Let go: a quick click pops it where it is; otherwise it flies on as it was moving
  letGo(x: number, y: number, now: number, mayPop: boolean) {
    const g = this.grab;
    const c = g.c;
    if (!c) return;
    g.c = null;
    c.held = false;
    c.x = g.toX;
    c.y = g.toY;
    c.px = c.x;
    c.py = c.y;
    const clicked = now - g.downAt < CLICK.ms && Math.hypot(x - g.downX, y - g.downY) < CLICK.px;
    if (mayPop && clicked) {
      Object.assign(c, { mode: SQUASHING, squash: { at: now, nx: 0, ny: 0 }, vx: 0, vy: 0 });
      return;
    }
    const still = now - g.at > 80;
    let vx = still ? 0 : g.vx;
    let vy = still ? 0 : g.vy;
    const speed = Math.hypot(vx, vy);
    if (speed > MAX_SPEED) {
      vx *= MAX_SPEED / speed;
      vy *= MAX_SPEED / speed;
    }
    Object.assign(c, { vx, vy, thrown: speed > 300, still: 0 });
  }

  // Stirring: the pointer, pressed down off any circle, pushes through the pile like a spoon
  stirFrom(x: number, y: number, now: number) {
    Object.assign(this.stir, { on: true, r: Math.max(this.mean * 2.2, 14), x, y, fromX: x, fromY: y, toX: x, toY: y, vx: 0, vy: 0, at: now });
  }

  stirTo(x: number, y: number, now: number) {
    const s = this.stir;
    if (!s.on) return;
    const dt = Math.max(8, now - s.at) / 1000;
    s.vx = s.vx * 0.4 + ((x - s.toX) / dt) * 0.6;
    s.vy = s.vy * 0.4 + ((y - s.toY) / dt) * 0.6;
    s.toX = x;
    s.toY = y;
    s.at = now;
  }

  stirEnd() {
    this.stir.on = false;
  }

  // From the keyboard: a shake of the jar, every circle tossed up a little
  shake() {
    this.wake();
    for (const c of this.circles) {
      if (c.mode !== WHOLE || c.held || c.entering) continue;
      Object.assign(c, { fresh: false, vx: (Math.random() - 0.5) * 300, vy: -(300 + Math.random() * 500) });
    }
  }

  // Is anything moving, or about to?
  moving(now: number) {
    if (this.grab.c || this.stir.on) return true;
    for (const c of this.circles) {
      if (c.mode === SQUASHING || c.mode === POPPED) return true;
      if (c.mode === WHOLE && (!c.asleep || now - c.formedAt < FORM)) return true;
    }
    return false;
  }

  // One frame: as many substeps of the same length as the time it covers. Steady steps keep a resting pile from
  // trembling (a short one would turn what's left of an overlap into a kick), and short enough that nothing passes
  // through anything.
  step(dt: number, now: number) {
    for (const c of this.circles) {
      // Popping back whole, it grows into its room, nudging the others aside
      if (c.mode === WHOLE) {
        const [sw, sh] = now - c.formedAt < FORM ? formScale((now - c.formedAt) / FORM) : [1, 1];
        c.size = c.r * Math.min(1, (sw + sh) / 2);
      }
    }
    this.spare = Math.min(this.spare + dt, 1 / 30 + TICK);
    const n = Math.floor(this.spare / TICK + 1e-6);
    this.spare = Math.max(0, this.spare - n * TICK);
    for (let s = 0; s < n; s++) this.substep(TICK, now, (s + 1) / n);
    if (n > 0) {
      const g = this.grab;
      g.fromX = g.toX;
      g.fromY = g.toY;
      const st = this.stir;
      st.fromX = st.toX;
      st.fromY = st.toY;
    }

    for (const c of this.circles) {
      if (c.mode === SQUASHING && c.squash && now >= c.squash.at + SQUASH) this.pop(c, now);
      if (c.mode === POPPED && c.mend && c.blobs?.every((b) => Math.hypot(c.mend!.x - b.x, c.mend!.y - b.y) < 4 && Math.hypot(b.vx, b.vy) < 40)) {
        Object.assign(c, { mode: WHOLE, x: c.mend.x, y: c.mend.y, vx: 0, vy: 0, blobs: null, mend: null, asleep: false, still: 0, formedAt: now, size: c.r * 0.7 });
        c.px = c.x;
        c.py = c.y;
      }
    }
    return this.moving(now);
  }

  private substep(h: number, now: number, f: number) {
    const cs = this.circles;
    const g = this.grab;
    for (const c of cs) {
      c.hit = null;
      if (c.mode !== WHOLE) continue;
      if (c.held) {
        c.px = c.x;
        c.py = c.y;
        c.x = g.fromX + (g.toX - g.fromX) * f;
        c.y = g.fromY + (g.toY - g.fromY) * f;
        continue;
      }
      if (c.asleep) continue;
      c.vy += GRAVITY * h;
      const keep = Math.exp(-(c.touching ? RUB : AIR) * h);
      c.vx *= keep;
      c.vy *= keep;
      if (c.dropping) c.vy = Math.min(c.vy, DROP_SPEED);
      const speed = Math.hypot(c.vx, c.vy);
      if (speed > MAX_SPEED) {
        c.vx *= MAX_SPEED / speed;
        c.vy *= MAX_SPEED / speed;
      }
      c.ivx = c.vx;
      c.ivy = c.vy;
      c.px = c.x;
      c.py = c.y;
      c.x += c.vx * h;
      c.y += c.vy * h;
      c.touching = false;
      c.spooned = false;
    }
    const st = this.stir;
    if (st.on) {
      st.x = st.fromX + (st.toX - st.fromX) * f;
      st.y = st.fromY + (st.toY - st.fromY) * f;
    }

    this.index();
    for (let k = 0; k < ITERATIONS; k++) {
      for (let i = 0; i < cs.length; i++) {
        const a = cs[i];
        if (!this.active(a)) continue;
        const speed = a.held ? Math.hypot(g.vx, g.vy) : Math.hypot(a.vx, a.vy);
        this.near(a.x, a.y, 1, (j) => {
          if (j === i) return;
          const b = cs[j];
          if (this.active(b) && j < i) return; // met already, from b's side
          this.meet(a, b, speed);
        });
      }
      if (st.on) this.spoon();
      for (const c of cs) if (c.mode === WHOLE && !c.asleep && !c.held) this.walls(c);
    }

    // Speeds from how far each circle really went
    let awake = 0;
    let settled = true;
    let fastest = 0;
    for (const c of cs) {
      if (c.mode !== WHOLE || c.asleep || c.held) continue;
      if (c.fresh) {
        // Settling out of the overlaps it slept in moves it, but doesn't launch it
        c.fresh = false;
        c.vx = c.ivx;
        c.vy = c.ivy;
      } else {
        c.vx = (c.x - c.px) / h;
        c.vy = (c.y - c.py) / h;
      }
      // Stirred, a circle moves off a little slower than the pointer, as through a full jar
      const most = c.spooned ? Math.min(MAX_SPEED, Math.max(200, 0.8 * Math.hypot(this.stir.vx, this.stir.vy))) : MAX_SPEED;
      const went = Math.hypot(c.vx, c.vy);
      if (went > most) {
        c.vx *= most / went;
        c.vy *= most / went;
      }
      if (c.touching) c.dropping = false;
      if (c.hit) {
        const { nx, ny } = c.hit;
        const into = c.ivx * nx + c.ivy * ny;
        if (into > BOUNCE_FROM) {
          const along = c.vx * nx + c.vy * ny;
          c.vx += (-BOUNCE * into - along) * nx;
          c.vy += (-BOUNCE * into - along) * ny;
        }
        // Thrown hard into a wall, it squashes against it and pops
        if (c.thrown && into > POP && now > 0) {
          Object.assign(c, { mode: SQUASHING, squash: { at: now, nx, ny }, vx: 0, vy: 0, thrown: false });
          continue;
        }
      }
      if (Math.hypot(c.x - c.restX, c.y - c.restY) < REST_DRIFT && !c.entering) {
        c.still += h;
        if (c.you && c.still > SLEEP_AFTER) this.landed = true;
      } else {
        c.still = 0;
        c.restX = c.x;
        c.restY = c.y;
      }
      awake++;
      if (c.still <= SLEEP_AFTER) settled = false;
      fastest = Math.max(fastest, Math.hypot(c.vx, c.vy));
    }
    this.blobStep(h, now);

    // The jar rests all at once, so no circle is left sleeping on a support that has since moved away
    if (!awake) return;
    const busy = g.c !== null || st.on || cs.some((c) => c.mode === SQUASHING || c.mode === POPPED);
    this.calm = busy || fastest > CALM_SPEED ? 0 : this.calm + h;
    if (!busy && (settled || this.calm > CALM_AFTER)) {
      if (this.you?.mode === WHOLE && !this.you.entering) this.landed = true;
      this.rest();
    }
  }

  // Moved by the physics this substep, or moving others: awake, held, or pressing in before it pops
  private active(c: Circle) {
    return c.mode === SQUASHING || (c.mode === WHOLE && (c.held || !c.asleep));
  }

  // Every circle at rest wakes, settling out of the overlaps it slept in without being launched by them
  private wake() {
    this.calm = 0;
    for (const c of this.circles) {
      if (c.mode !== WHOLE || !c.asleep) continue;
      Object.assign(c, { asleep: false, still: 0, fresh: true, vx: 0, vy: 0, ivx: 0, ivy: 0 });
      c.px = c.x;
      c.py = c.y;
      c.restX = c.x;
      c.restY = c.y;
    }
  }

  // Two circles that overlap are pushed apart, the lighter one further. A held or pressing one doesn't give.
  private meet(a: Circle, b: Circle, speed: number) {
    if (b.mode !== WHOLE && b.mode !== SQUASHING) return;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const reach = a.size + b.size;
    const d2 = dx * dx + dy * dy;
    const near = reach + this.mean * 0.5;
    if (d2 >= near * near) return;
    const d = Math.sqrt(d2) || 1e-4;
    const overlap = reach - d;
    if (b.mode === WHOLE && b.asleep && !b.held && (overlap > WAKE_OVERLAP * b.r || speed > WAKE_SPEED)) this.wake();
    if (overlap <= 0) return;
    const ia = a.mode === WHOLE && !a.held && !a.asleep ? a.inv : 0;
    const ib = b.mode === WHOLE && !b.held && !b.asleep ? b.inv : 0;
    if (ia + ib === 0) return;
    const push = overlap / (ia + ib);
    const nx = dx / d;
    const ny = dy / d;
    a.x -= nx * push * ia;
    a.y -= ny * push * ia;
    b.x += nx * push * ib;
    b.y += ny * push * ib;
    a.touching = true;
    b.touching = true;
  }

  // The stirring pointer pushes every circle it meets out of its way
  private spoon() {
    const s = this.stir;
    const span = Math.ceil((s.r + this.maxR) / this.cell);
    this.near(s.x, s.y, span, (j) => {
      const c = this.circles[j];
      if (c.mode !== WHOLE || c.held) return;
      const dx = c.x - s.x;
      const dy = c.y - s.y;
      const reach = s.r + c.size;
      const d = Math.hypot(dx, dy);
      if (d >= reach) return;
      if (c.asleep) this.wake();
      c.spooned = true;
      const k = d ? reach / d : 0;
      c.x = d ? s.x + dx * k : c.x;
      c.y = d ? s.y + dy * k : c.y - reach;
      c.touching = true;
    });
  }

  // Inside the jar: its sides, floor and top, and its rounded corners. Notes the wall it met.
  private walls(c: Circle) {
    const r = c.size;
    const { w, h, corner } = this;
    let nx = 0;
    let ny = 0;
    if (c.x < r) {
      c.x = r;
      nx = -1;
    } else if (c.x > w - r) {
      c.x = w - r;
      nx = 1;
    }
    if (c.y > h - r) {
      c.y = h - r;
      ny = 1;
    } else if (c.y < r && !c.entering) {
      c.y = r;
      ny = -1;
    }
    if (corner > r) {
      const cx = c.x < corner ? corner : c.x > w - corner ? w - corner : -1;
      const cy = c.y < corner ? corner : c.y > h - corner ? h - corner : -1;
      if (cx >= 0 && cy >= 0 && !(c.entering && cy === corner)) {
        const dx = c.x - cx;
        const dy = c.y - cy;
        const d = Math.hypot(dx, dy);
        const room = corner - r;
        if (d > room) {
          c.x = cx + (dx / d) * room;
          c.y = cy + (dy / d) * room;
          nx = dx / d;
          ny = dy / d;
        }
      }
    }
    if (c.entering && c.y >= r) c.entering = false;
    if (nx || ny) {
      c.touching = true;
      const len = Math.hypot(nx, ny);
      c.hit ??= { nx: nx / len, ny: ny / len };
    }
  }

  private inside(x: number, y: number, r: number) {
    const c = { size: r, x, y, entering: false, hit: null, touching: false } as unknown as Circle;
    this.walls(c);
    return { x: c.x, y: c.y };
  }

  // The squash is over: it bursts into blobs, out from its middle and away from what it hit
  private pop(c: Circle, now: number) {
    const { nx, ny } = c.squash ?? { nx: 0, ny: 0 };
    const D = c.r * 2;
    const count = Math.random() < 0.45 ? 4 : 3;
    // Three or four, one big and the rest smaller, never the same twice (GlassField's `varied`)
    const sizes = Array.from({ length: count }, (_, k) => {
      const bh = D * (k === 0 ? 0.6 + Math.random() * 0.18 : 0.26 + Math.random() * 0.34);
      return { w: bh * (1 + Math.random() * 0.22), h: bh };
    }).sort(() => Math.random() - 0.5);
    const kick = Math.sqrt(clamp(D / 95, 0.12, 1)); // the lander's pieces are about 95px; smaller glass flies less far
    c.blobs = sizes.map((size, k) => {
      const along = ((k + 0.5) / sizes.length - 0.5) * (D - size.w);
      const lift = (Math.random() - 0.5) * (D - size.h);
      const angle = Math.atan2(lift, along) + (Math.random() - 0.5) * 0.9;
      const burst = (450 + Math.random() * 450) * kick;
      const vx = Math.cos(angle) * burst - nx * 300 * kick;
      const vy = Math.sin(angle) * burst - ny * 300 * kick - Math.random() * 200 * kick;
      const speed = Math.hypot(vx, vy) || 1;
      return {
        ...{ x: c.x + along, y: c.y + lift, vx, vy, w: size.w, h: size.h, m: (size.w * size.h) / (D * D) },
        ...{ d: (0.3 * (vx * vx - vy * vy)) / (speed * speed), dv: 0, shrink: 1 },
      };
    });
    Object.assign(c, { mode: POPPED, squash: null, poppedAt: now, mend: null, vx: 0, vy: 0, asleep: false });
    this.wake();
    // The burst knocks the circles around it away, so a pop deep in the pile makes room for its blobs
    const reach = c.r + this.mean * 2.5;
    for (const o of this.circles) {
      if (o === c || o.mode !== WHOLE || o.held) continue;
      const dx = o.x - c.x;
      const dy = o.y - c.y;
      const d = Math.hypot(dx, dy);
      if (d >= reach || !d) continue;
      const shove = 500 * kick * (1 - d / reach);
      o.vx += (dx / d) * shove;
      o.vy += (dy / d) * shove - 150 * kick;
    }
  }

  // Blobs fall and bounce, knock the circles they land on, and stretch and wobble all the while. After a beat they
  // drift back together, shrinking as they meet.
  private blobStep(h: number, now: number) {
    for (const c of this.circles) {
      if (c.mode !== POPPED || !c.blobs) continue;
      if (!c.mend && now - c.poppedAt > MEND_AFTER) c.mend = this.meetingPoint(c);
      for (const s of c.blobs) {
        if (c.mend) {
          const toX = c.mend.x - s.x;
          const toY = c.mend.y - s.y;
          s.vx += (toX * MEND_STIFFNESS - s.vx * MEND_DAMPING) * h;
          s.vy += (toY * MEND_STIFFNESS - s.vy * MEND_DAMPING) * h;
          s.shrink = clamp(Math.hypot(toX, toY) / (c.r * 2.4), 0.55, 1);
        } else {
          s.vy += GRAVITY * h;
          const keep = Math.exp(-AIR * h);
          s.vx *= keep;
          s.vy *= keep;
        }
        s.x += s.vx * h;
        s.y += s.vy * h;
        if (!c.mend) {
          this.blobWalls(s, h);
          this.blobHits(s);
        }
        const speed = Math.hypot(s.vx, s.vy);
        const stretch = speed > 1 ? (Math.min(0.28, speed / 5000) * (s.vx * s.vx - s.vy * s.vy)) / (speed * speed) : 0;
        s.dv += (-(s.d - stretch) * JELLY_STIFFNESS - s.dv * JELLY_DAMPING) * h;
        s.d = clamp(s.d + s.dv * h, -0.45, 0.45);
      }
    }
  }

  private blobWalls(s: Blob, h: number) {
    const rx = s.w / 2;
    const ry = s.h / 2;
    const bounce = (v: number) => (Math.abs(v) > 60 ? -v * BLOB_BOUNCE : 0);
    if (s.x < rx) {
      s.x = rx;
      this.jiggle(s, Math.abs(s.vx), true);
      s.vx = Math.abs(bounce(s.vx));
    } else if (s.x > this.w - rx) {
      s.x = this.w - rx;
      this.jiggle(s, Math.abs(s.vx), true);
      s.vx = -Math.abs(bounce(s.vx));
    }
    if (s.y > this.h - ry) {
      s.y = this.h - ry;
      this.jiggle(s, Math.abs(s.vy), false);
      s.vy = -Math.abs(bounce(s.vy));
      s.vx *= Math.exp(-RUB * h);
    } else if (s.y < ry) {
      s.y = ry;
      this.jiggle(s, Math.abs(s.vy), false);
      s.vy = Math.abs(bounce(s.vy));
    }
  }

  // A blob that lands on circles knocks them aside, and is knocked back itself
  private blobHits(s: Blob) {
    const r = (s.w + s.h) / 4;
    const span = Math.ceil((r + this.maxR) / this.cell);
    const ib = 1 / Math.max(0.05, s.m);
    this.near(s.x, s.y, span, (j) => {
      const c = this.circles[j];
      if (c.mode !== WHOLE || c.held) return;
      const dx = s.x - c.x;
      const dy = s.y - c.y;
      const reach = r + c.size;
      const d = Math.hypot(dx, dy);
      if (d >= reach || !d) return;
      const overlap = reach - d;
      if (c.asleep && overlap > WAKE_OVERLAP * c.r) this.wake();
      const ic = c.asleep ? 0 : c.inv;
      const nx = dx / d;
      const ny = dy / d;
      const push = overlap / (ib + ic);
      s.x += nx * push * ib;
      s.y += ny * push * ib;
      c.x -= nx * push * ic;
      c.y -= ny * push * ic;
      const into = -(s.vx * nx + s.vy * ny);
      if (into > 0) {
        s.vx += (1 + 0.3) * into * nx;
        s.vy += (1 + 0.3) * into * ny;
        this.jiggle(s, into, Math.abs(nx) > Math.abs(ny));
      }
      c.touching = true;
    });
  }

  // A knock squashes a blob along the way it was hit; its stretch springs back with a wobble
  private jiggle(s: Blob, speed: number, horizontal: boolean) {
    if (speed < 30) return;
    s.dv += (horizontal ? -1 : 1) * Math.min(6, speed / 300);
  }

  // Where a popped circle comes back together: where its blobs are, on average by size, inside the jar
  private meetingPoint(c: Circle) {
    const blobs = c.blobs ?? [];
    const mass = blobs.reduce((sum, s) => sum + s.m, 0) || 1;
    const x = blobs.reduce((sum, s) => sum + s.x * s.m, 0) / mass;
    const y = blobs.reduce((sum, s) => sum + s.y * s.m, 0) / mass;
    return { x: clamp(x, c.r, this.w - c.r), y: clamp(y, c.r, this.h - c.r) };
  }

  // The grid, sorted by cell, for every circle that takes up room
  private index() {
    const cs = this.circles;
    const start = this.start;
    start.fill(0);
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (c.mode !== WHOLE && c.mode !== SQUASHING) {
        this.cellOf[i] = -1;
        continue;
      }
      const cell = this.cellAt(c.x, c.y);
      this.cellOf[i] = cell;
      start[cell + 1]++;
    }
    for (let k = 1; k < start.length; k++) start[k] += start[k - 1];
    this.fillAt.set(start.subarray(0, this.fillAt.length));
    for (let i = 0; i < cs.length; i++) {
      const cell = this.cellOf[i];
      if (cell >= 0) this.order[this.fillAt[cell]++] = i;
    }
  }

  private cellAt(x: number, y: number) {
    const cx = clamp(Math.floor(x / this.cell), 0, this.cols - 1);
    const cy = clamp(Math.floor((y + this.above) / this.cell), 0, this.rows - 1);
    return cy * this.cols + cx;
  }

  // Every circle in the cells around a point, `span` cells out
  private near(x: number, y: number, span: number, visit: (j: number) => void) {
    const cx = clamp(Math.floor(x / this.cell), 0, this.cols - 1);
    const cy = clamp(Math.floor((y + this.above) / this.cell), 0, this.rows - 1);
    for (let yy = Math.max(0, cy - span); yy <= Math.min(this.rows - 1, cy + span); yy++) {
      for (let xx = Math.max(0, cx - span); xx <= Math.min(this.cols - 1, cx + span); xx++) {
        const cell = yy * this.cols + xx;
        for (let k = this.start[cell]; k < this.start[cell + 1]; k++) visit(this.order[k]);
      }
    }
  }

  // Drawn each frame: the pile, then yours, then whatever's in hand, then anything mid-pop
  draw(ctx: CanvasRenderingContext2D, sprites: Sprite[], now: number) {
    ctx.clearRect(0, 0, this.w, this.h);
    const held = this.grab.c;
    const later: Circle[] = [];
    for (const c of this.circles) {
      if (c.mode === WAITING) continue;
      if (c.you || c === held || c.mode !== WHOLE || now - c.formedAt < FORM) {
        later.push(c);
        continue;
      }
      paint(ctx, sprites[c.color], c.x, c.y, c.r, c.r);
    }
    const rank = (c: Circle) => (c.mode === POPPED ? 3 : c === held ? 2 : c.you ? 1 : 0);
    later.sort((a, b) => rank(a) - rank(b));
    for (const c of later) {
      const sprite = sprites[c.color];
      if (c.mode === POPPED) {
        for (const s of c.blobs ?? []) {
          paint(ctx, sprite, s.x, s.y, (s.w / 2) * (1 + s.d) * s.shrink, ((s.h / 2) * s.shrink) / (1 + s.d));
        }
      } else if (c.mode === SQUASHING && c.squash) {
        const t = clamp((now - c.squash.at) / SQUASH, 0, 1);
        const e = 1 - (1 - t) ** 3;
        const { nx, ny } = c.squash;
        if (!nx && !ny) {
          // Clicked: it presses in evenly, from its middle
          paint(ctx, sprite, c.x, c.y, c.r * (1 - 0.16 * e), c.r * (1 - 0.16 * e));
        } else {
          // Flattened against the wall it hit, anchored where it touches
          const along = 1 - 0.32 * e;
          const across = 1 + 0.2 * e;
          ctx.save();
          ctx.translate(c.x + nx * c.r, c.y + ny * c.r);
          ctx.rotate(Math.atan2(ny, nx));
          paint(ctx, sprite, -c.r * along, 0, c.r * along, c.r * across);
          ctx.restore();
        }
      } else if (now - c.formedAt < FORM) {
        const [sw, sh] = formScale((now - c.formedAt) / FORM);
        paint(ctx, sprite, c.x, c.y, c.r * sw, c.r * sh);
      } else {
        paint(ctx, sprite, c.x, c.y, c.r, c.r);
      }
    }
  }
}

function paint(ctx: CanvasRenderingContext2D, sprite: Sprite | undefined, x: number, y: number, rx: number, ry: number) {
  if (!sprite) return;
  const k = sprite.k;
  ctx.drawImage(sprite.canvas, x - rx * k, y - ry * k, rx * 2 * k, ry * 2 * k);
}

// One circle of glass, drawn once and stamped for every circle of its color. As the lander's: the glass's color at 62%,
// with its fine frosted grain laid over in soft light, a hairline edge and a little shade inside its lower rim
// (Lander.module.css, ".glass"). `color` null: the nav's glass, white frost with a faint cool tint (tokens.css, --glass-*).
export function glassSprite(color: string | null, r: number, dpr: number, grain: CanvasImageSource | null): Sprite {
  const R = Math.max(2, Math.ceil(r * dpr));
  const pad = Math.ceil(6 * dpr); // room for the clear glass's shadow
  const size = (R + pad) * 2;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext("2d");
  if (!g) return { canvas, k: 1 };
  const mid = size / 2;
  const round = () => {
    g.beginPath();
    g.arc(mid, mid, R, 0, Math.PI * 2);
  };

  if (!color) {
    // Lifted a little off the jar, as the nav is off the page
    g.save();
    g.shadowColor = "rgb(0 0 0 / 0.14)";
    g.shadowBlur = 4 * dpr;
    g.shadowOffsetY = 1.5 * dpr;
    round();
    g.fillStyle = "rgb(255 255 255 / 0.9)";
    g.fill();
    g.restore();
  }

  g.save();
  round();
  g.clip();
  if (color) {
    g.globalAlpha = 0.62; // any CSS color the canvas reads, so a new palette drops straight in
    g.fillStyle = color;
  } else {
    const fill = g.createLinearGradient(0, mid - R, 0, mid + R);
    fill.addColorStop(0, "rgb(255 255 255 / 0.72)");
    fill.addColorStop(1, "rgb(238 245 255 / 0.5)");
    g.fillStyle = fill;
  }
  g.fillRect(0, 0, size, size);
  g.globalAlpha = 1;
  if (grain) {
    const pattern = g.createPattern(grain, "repeat");
    if (pattern) {
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = pattern;
      g.fillRect(0, 0, size, size);
      g.globalCompositeOperation = "source-over";
    }
  }
  // inset 0 -0.04em 0.1em rgb(0 0 0 / 0.08), the piece being about 1em tall: a ring outside, its shadow falling inside.
  // Half that on the pit's balls (Noah, Dec 8: "The balls outlines are also a little too noticeable, make subtler")
  g.shadowColor = "rgb(0 0 0 / 0.04)";
  g.shadowBlur = 0.2 * R;
  g.shadowOffsetY = -0.08 * R;
  g.beginPath();
  g.rect(-size, -size, size * 3, size * 3);
  g.arc(mid, mid, R, 0, Math.PI * 2, true);
  g.fillStyle = "#000";
  g.fill("evenodd");
  g.restore();
  if (!color) {
    // inset 0 1px 0 rgb(255 255 255 / 0.9): the nav's bright top edge
    g.save();
    round();
    g.clip();
    g.shadowColor = "rgb(255 255 255 / 0.9)";
    g.shadowOffsetY = dpr;
    g.beginPath();
    g.rect(-size, -size, size * 3, size * 3);
    g.arc(mid, mid, R, 0, Math.PI * 2, true);
    g.fillStyle = "#000";
    g.fill("evenodd");
    g.restore();
  }
  // inset 0 0 0 1px rgb(0 0 0 / 0.05): the hairline edge, half that on the pit's balls (as above)
  g.beginPath();
  g.arc(mid, mid, R - dpr / 2, 0, Math.PI * 2);
  g.lineWidth = dpr;
  g.strokeStyle = color ? "rgb(0 0 0 / 0.025)" : "rgb(0 0 0 / 0.1)";
  g.stroke();
  return { canvas, k: (R + pad) / R };
}
