"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal, flushSync } from "react-dom";
import { FlipText } from "@/components/Flip";
import { Media } from "@/components/Media";
import { LAB_PIECES, useReducedMotion, type Piece } from "@/components/v2/lab/shared";
import { ARRIVE_FROM, stackDelay } from "@/components/opening/motion";
import styles from "./LabD.module.css";

/*
  The lab, since Dec 11 (Noah: "let's fix the lab so that it reflects our intro animation and again has that panning
  effect or that zooming effect when you move your cursor. Let's also make sure the lab doesn't have a footer and it's
  just the entire viewport itself. And for now, make the lab pieces a little bit bigger so that they cover a little bit
  more of the screen, just because we have not that many"). Grown from the lab-bundles workshop of Dec 10
  (the workshop's lab/LabBundles.tsx), which it replaces there too; until now the lab was a still grid
  (LabC.tsx, unused since).

  One screen and nothing under it: each lab piece one tile, its loop playing, on the opening's own hexagonal grid
  (the workshop's intro/grid.ts): Flipbook Scroll in the middle (Noah, Dec 10: "Lets have flipbook scroll in the
  middle"), then the others (content/site.ts `lab`, in their order there) round it from the top, every other place
  first. The tiles are seven eighths of the icons workshop's own sizes, fit to the room beside the rail where it's
  short; the group sits in the middle of that room.

  They come in all at once, as the opening's last tick does (Noah, Dec 11: "the Lab pieces could actually be a little
  smaller than this, and the effect can just be all at once, you know, kind of like the final tick of the loading
  animation. Like they all just come together and maybe 2 or 3 quick clicks sound as they all just come in together";
  for an hour before, the opening's B, one by one: the middle, its snap, the ring): every tile in the opening's quick
  way, each at its own moment within its spread (components/opening/motion.ts, stackDelay), with a bundle of three
  clicks set where they land. Each is there at once on its click, no fade, only the touch of scale that makes it a
  click; and on a fresh load they wait for the site's loader to clear first, so they click in where they can be seen
  (Noah, Dec 11: "Because of the fade-in that happens on the lab, I can't actually see the lab pieces when they click
  in. Could we sync that together and not have a fade-in for the lab, just a click-in?": they had clicked in under the
  loader's white, and the page faded up with them already there). The clicks are the opening's, asked for with a "noaoh:cue" event that the local sound
  answers (the workshop's sound/Sound.tsx); live there's no sound, as on the rest of the site. With reduced motion
  they're simply there.

  The camera, Depth (Noah, Dec 10: "love B depth, but i think we could dampen the effect slightly"): the field leans
  toward the pointer, a few pixels at most, and settles quickly when it stops; the middle tile a little nearer than the
  rest, so it moves a little more. Off with reduced motion, and with touch or a pen.

  Click a tile, or press Enter on it, and its piece opens as it did on the lab before (LabC.tsx): it grows out of its
  tile into a frame in the middle of the screen, with its title, what it is and its line coming out from under it,
  while everything else shrinks a little behind the frosted paper. The arrows step to the next piece; Escape, Close or
  a click anywhere else puts it back. A press on a tile makes the lab's own sound, the swoosh (`data-lab-tile`).
*/

// A place on the grid (as grid.ts's Cell, which stays local)
type Cell = { ring: number; at: number; x: number; y: number; id: string; n: number };

// The opening's clicks, asked for; heard only where the local sound is mounted
const cue = (name: "piece" | "cluster", times?: number[], count?: number) =>
  window.dispatchEvent(new CustomEvent("noaoh:cue", { detail: { name, times, count } }));

// Depth: how far each tile moves with the camera, as a share of it. The middle a little nearer than the rest. Gentler
// than the first Depth (Dec 10, "dampen the effect slightly"), whose middle loop moved 1.32 of the camera and the other
// loops 1.04: each about a sixth less now, the middle and the rest still 8px apart at the room's edge (9 before).
// Proposals, not tokens
const DEPTH = { middle: 1.1, rest: 0.85 };

// The camera: how quickly it catches up with the pointer, a time constant, so it settles in about --dur-mid (300ms).
// Proposal, not a token
const TAU_MS = 100;

// The longest the loops' first frames are waited for before the entrance starts, as the opening waits for its pictures
// (NameIntro.tsx, WAIT_MS)
const WAIT_MS = 600;

// The longest the page around the lab is waited for: the loader (Loader.tsx) has cleared by 1720ms, the stage has faded
// back in about a second after a jump, and the opening the local site plays instead has gone by about 6 seconds (a
// proposal, not a token)
const VEIL_MS = 8000;

// The piece in the middle (Noah, Dec 10: "Lets have flipbook scroll in the middle"); the rest keep the site's order
const MIDDLE = "Flipbook Scroll";


// The tile sizes and the grid's pitch, from the tokens: SIZE of the icons workshop's own sizes, and the pitch that goes
// with them, the opening's --space-10 + --space-9 at its three quarters (grid.ts, fit)
type Sizes = { wide: number; square: number; tall: number; pitch: number };

type Tile = Cell & { piece: Piece; w: number; h: number; depth: number };

// How big the tiles are, a share of the icons workshop's own sizes: seven eighths, halfway between the opening's three
// quarters and the workshop's whole (Noah, Dec 11: "a little bit bigger", which took them to the whole; then "a little
// smaller than this"), so a landscape one comes to --space-10 + --space-9. Proposal, not a token
const SIZE = 7 / 8;

// A tile's size, by its piece's shape, at SIZE of the icons workshop's sizes: landscape ones a laptop's width (two
// --space-10s), portrait ones a little taller than the phone (--space-10 + --space-9), and square ones --space-10 +
// --space-8. Proposal: the opening sizes its square icons a step under the phone, but these
// are whole pictures, so a square one takes about a landscape one's area, and a portrait one the same
function tileSize(piece: Piece, s: Sizes) {
  const [w, h] = (piece.media ?? piece.ratio).split("/").map((n) => Number(n.trim()));
  const shape = w / h;
  const width = shape >= 1.2 ? s.wide : shape >= 0.9 ? s.square : s.tall * shape;
  return { w: width, h: width * piece.tall }; // in a window, `tall` takes in its title bar
}

// Ring k of the grid, walked from the top round to the right, in axial coordinates (grid.ts)
function ring(k: number): [number, number][] {
  if (k === 0) return [[0, 0]];
  const steps: [number, number][] = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const out: [number, number][] = [];
  let q = 0;
  let r = -k;
  for (const [dq, dr] of steps)
    for (let i = 0; i < k; i++) {
      out.push([q, r]);
      q += dq;
      r += dr;
    }
  return out;
}

// The opening's places, in the order they fill (grid.ts, `places`): ring by ring, every other one first. With five
// pieces: the middle, the upper left, the right, the lower left, then the upper right
function build(s: Sizes) {
  const row = (s.pitch * Math.sqrt(3)) / 2;
  const places: Omit<Cell, "id" | "n">[] = [];
  for (let k = 0; places.length < LAB_PIECES.length; k++)
    places.push(...ring(k).map(([q, r], at) => ({ ring: k, at, x: s.pitch * (q + r / 2), y: row * r })));
  places.sort((a, b) => a.ring - b.ring || (a.at % 2) - (b.at % 2) || a.at - b.at);
  const middle = LAB_PIECES.find((p) => p.title === MIDDLE) ?? LAB_PIECES[0];
  const ordered = [middle, ...LAB_PIECES.filter((p) => p !== middle)];
  const tiles: Tile[] = ordered.map((piece, n) => ({
    ...places[n],
    id: String(piece.id),
    n,
    piece,
    ...tileSize(piece, s),
    depth: places[n].ring === 0 ? DEPTH.middle : DEPTH.rest,
  }));
  // The group's extent at full size, to center it in the room and fit it there
  const box = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity };
  for (const t of tiles) {
    box.left = Math.min(box.left, t.x - t.w / 2);
    box.right = Math.max(box.right, t.x + t.w / 2);
    box.top = Math.min(box.top, t.y - t.h / 2);
    box.bottom = Math.max(box.bottom, t.y + t.h / 2);
  }
  // Reading order for the keyboard: top row first, left to right
  const order = [...tiles].sort((a, b) => a.y - b.y || a.x - b.x);
  return { tiles: order, box };
}

const ms = (value: string, fallback: number) => {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return value.trim().endsWith("ms") ? n : n * 1000;
};

// ——— Opening a piece, as on today's lab (LabC.tsx, its numbers) ———

const OPEN = 460; // ms, a piece growing out of its tile
const CLOSE = 420; // ms, and going back
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)"; // the site's --ease
const SHRINK = 0.96; // what everything behind an open piece scales to
const FADE = 160; // ms, with reduced motion: the piece fades in and out, nothing moves
const STEP = 200; // ms, the cross-fade from one piece to the next
const TUCK = 14; // px up under the frame's edge its words start from
const SOFT = 4; // px of blur they resolve from
const EMERGE = { delay: 250, length: 420, gap: 45 };
const REEMERGE = { delay: 60, length: 320, gap: 35 };
const HIDE = { length: 120, gap: 12, lead: 128 };
const tucked = { opacity: 0, transform: `translateY(-${TUCK}px)`, filter: `blur(${SOFT}px)` };

type Rect = { left: number; top: number; width: number; height: number };

const rectOf = (el: Element): Rect => {
  const r = el.getBoundingClientRect();
  return { left: r.left, top: r.top, width: r.width, height: r.height };
};

const over = (on: Rect, at: Rect) =>
  `translate(${on.left - at.left}px, ${on.top - at.top}px) scale(${on.width / at.width}, ${on.height / at.height})`;

const scaleOf = (el: Element) => parseFloat(getComputedStyle(el).scale) || 1;

// What sits behind an open piece: the page and its footer, and the site's nav or rail, whichever shows
function sceneParts() {
  const index = document.querySelector('nav[aria-label="Index"]')?.parentElement;
  const parts = [
    document.getElementById("main"),
    ...document.querySelectorAll<HTMLElement>("footer, [data-nav]"),
    ...(index ? [...index.children] : []),
  ];
  return parts.filter((el): el is HTMLElement => el instanceof HTMLElement && el.getClientRects().length > 0);
}

// Each part shrinks about the middle of the screen, so they all shrink as one
function aim(el: HTMLElement) {
  const s = scaleOf(el);
  const r = el.getBoundingClientRect();
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  el.style.transformOrigin = `${cx - (cx + (r.left - cx) / s)}px ${cy - (cy + (r.top - cy) / s)}px`;
}

// Where an element sits once everything behind is back to full size
function restingOf(el: Element): Rect {
  const main = document.getElementById("main");
  const s = main ? scaleOf(main) : 1;
  const r = el.getBoundingClientRect();
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  return { left: cx + (r.left - cx) / s, top: cy + (r.top - cy) / s, width: r.width / s, height: r.height / s };
}

// The desktop window a piece can sit in (LabC.tsx, Framed)
function Framed({ window: framed, children }: { window?: boolean; children: ReactNode }) {
  if (!framed) return <>{children}</>;
  return (
    <span className={styles.window}>
      <span className={styles.pane}>
        <span className={styles.bar} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {children}
      </span>
    </span>
  );
}

export function LabD({ replay: replayable = false }: { replay?: boolean }) {
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ sizes: Sizes; k: number; cx: number; cy: number; w: number; h: number } | null>(null);
  const roomRef = useRef(room);
  roomRef.current = room;
  const [shown, setShown] = useState<number | null>(null);
  const [run, setRun] = useState(0); // each Replay
  const held = useRef(false); // the camera holds still while a piece is open

  const layout = useMemo(() => (room ? build(room.sizes) : null), [room]);
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const ready = layout !== null;
  const pieces = useMemo(() => layout?.tiles.map((t) => t.piece) ?? [], [layout]);
  const order = useMemo(() => LAB_PIECES.map((p) => p.id), []);

  // The room beside the rail, and the scale the group takes to fit it: never more than the opening's own size
  useEffect(() => {
    const el = section.current;
    if (!el) return;
    const measure = () => {
      const css = getComputedStyle(el);
      const px = (name: string) => parseFloat(css.getPropertyValue(name)) || 0;
      const sizes: Sizes = {
        wide: SIZE * 2 * px("--space-10"),
        square: SIZE * (px("--space-10") + px("--space-8")),
        tall: SIZE * (px("--space-10") + px("--space-9")),
        pitch: (SIZE * (px("--space-10") + px("--space-9"))) / 0.75,
      };
      // Across: from the rail's edge (where it shows) to a --space-8 short of the screen's right; down: inside the
      // room's own padding. In the room's coordinates
      const r = el.getBoundingClientRect();
      const edge = px("--space-8");
      const rail = window.innerWidth >= 760 ? px("--rail-room") : edge;
      const left = Math.max(rail, r.left + edge) - r.left;
      const right = Math.min(window.innerWidth - edge, r.right - edge) - r.left;
      const top = parseFloat(css.paddingTop);
      const bottom = parseFloat(css.paddingBottom);
      const w = right - left;
      const h = el.clientHeight - top - bottom;
      const { box } = build(sizes);
      const k = Math.min(1, w / (box.right - box.left), h / (box.bottom - box.top));
      setRoom({ sizes, k, cx: left + w / 2, cy: top + h / 2, w, h });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // ——— The entrance, the opening's last tick (NameIntro.tsx, "together"; components/opening/motion.ts) ———
  // Once the loops have a first frame (or WAIT_MS has gone by): every tile at once, each at its own moment within the
  // spread, mostly together, with a bundle of three clicks
  useEffect(() => {
    const sheet = field.current;
    const tiles = layoutRef.current?.tiles;
    if (!ready || !sheet || !tiles) return;
    const els = new Map<number, HTMLElement>();
    for (const el of sheet.querySelectorAll<HTMLElement>("[data-n]")) els.set(Number(el.dataset.n), el);
    const reset = (el: HTMLElement, opacity: "0" | "1") => {
      el.getAnimations().forEach((a) => a.cancel());
      el.style.opacity = opacity;
    };
    if (reduced) {
      els.forEach((el) => reset(el, "1"));
      return;
    }
    els.forEach((el) => {
      reset(el, "0");
      el.style.transform = "";
    });
    let alive = true;
    const play = async () => {
      const videos = [...sheet.querySelectorAll("video")];
      await Promise.race([
        Promise.all(
          videos.map((v) =>
            v.readyState >= 2
              ? undefined
              : new Promise((resolve) => {
                  v.addEventListener("loadeddata", resolve, { once: true });
                  v.addEventListener("error", resolve, { once: true });
                }),
          ),
        ),
        new Promise((resolve) => window.setTimeout(resolve, WAIT_MS)),
      ]);
      if (!alive) return;
      // Everything else first, then the pieces, on their clicks and never fading with anything (Noah, Dec 11: "For lab,
      // I don't want the fade in for the pieces. I just wanted to fade in the kind of stuff at the side, the rail, the
      // name, and then after all that, it can just come in with the clicks"). On a fresh load, whatever covers the page
      // as the site opens (data-veil: the loader, Loader.tsx, or locally the opening), until it has gone; arriving by
      // the rail, the stage the page sits on (Stage.module.css), until it has faded all the way back in, since it had
      // clicked the pieces in while the stage was still out and then faded them up with it.
      const covered = () =>
        [...document.querySelectorAll<HTMLElement>("[data-veil]")].some((veil) => {
          const look = getComputedStyle(veil);
          return look.display !== "none" && look.visibility !== "hidden";
        });
      const faded = () => {
        for (let el = sheet.parentElement; el; el = el.parentElement) if (Number(getComputedStyle(el).opacity) < 1) return true;
        return false;
      };
      // While the opening waits for the visitor's click (data-waiting, as long as it takes), the wait starts over
      let until = performance.now() + VEIL_MS;
      while ((covered() || faded()) && performance.now() < until) {
        await new Promise((resolve) => requestAnimationFrame(resolve));
        if (!alive) return;
        if (document.querySelector("[data-waiting]")) until = performance.now() + VEIL_MS;
      }
      const style = getComputedStyle(document.documentElement);
      const quick = ms(style.getPropertyValue("--dur-fast"), 150);
      const soon = style.getPropertyValue("--ease").trim() || "ease-out";
      // Every tile at its own moment, as the opening's last tick brings its rest: there at once on its click (opacity
      // steps, it doesn't fade), settling from a touch smaller, quickly
      const times = tiles.map((t) => stackDelay(t.n));
      tiles.forEach((t, i) => {
        const el = els.get(t.n);
        if (!el) return;
        el.style.opacity = "1";
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: quick, delay: times[i], easing: "step-start", fill: "backwards" });
        el.animate([{ transform: `scale(${ARRIVE_FROM.far})` }, { transform: "scale(1)" }], {
          duration: quick,
          delay: times[i],
          easing: soon,
          fill: "backwards",
        });
      });
      cue("cluster", times, 3);
    };
    play();
    return () => {
      alive = false;
    };
  }, [ready, run, reduced]);

  const replay = () => setRun((n) => n + 1);

  // ——— The camera, Depth ———
  useEffect(() => {
    const el = section.current;
    const sheet = field.current;
    if (!el || !sheet || !ready) return;
    const tiles = () => [...sheet.querySelectorAll<HTMLElement>("[data-depth]")];
    const clear = () => {
      for (const t of tiles()) t.style.translate = "";
    };
    if (reduced) {
      clear();
      return;
    }
    const cam = { x: 0, y: 0, tx: 0, ty: 0 };
    let box = el.getBoundingClientRect();
    let lean = parseFloat(getComputedStyle(el).getPropertyValue("--space-6")) || 32; // at the edge of the room, at most
    let raf = 0;
    let last = 0;
    // Each tile by its own share; on a whole device pixel once it rests, so the pictures rest sharp
    const write = (x: number, y: number, rest: boolean) => {
      const d = window.devicePixelRatio || 1;
      const snap = (v: number) => (rest ? Math.round(v * d) / d : v);
      for (const t of tiles()) {
        const n = Number(t.dataset.depth);
        t.style.translate = `${snap(x * n)}px ${snap(y * n)}px`;
      }
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      const a = 1 - Math.exp(-dt / TAU_MS);
      cam.x += (cam.tx - cam.x) * a;
      cam.y += (cam.ty - cam.y) * a;
      if (Math.abs(cam.tx - cam.x) < 0.1 && Math.abs(cam.ty - cam.y) < 0.1) {
        cam.x = cam.tx;
        cam.y = cam.ty;
        write(cam.x, cam.y, true);
        raf = 0;
        last = 0;
        return;
      }
      write(cam.x, cam.y, false);
      raf = requestAnimationFrame(tick);
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    const clamp = (v: number) => Math.max(-1, Math.min(1, v));
    // Toward the pointer: the field slides the other way, so what's under the pointer comes toward the middle. Measured
    // from the group's own middle, out to the edges of its room
    const move = (event: PointerEvent) => {
      const r = roomRef.current;
      if (event.pointerType !== "mouse" || held.current || !r) return;
      cam.tx = -clamp((event.clientX - box.left - r.cx) / (r.w / 2)) * lean;
      cam.ty = -clamp((event.clientY - box.top - r.cy) / (r.h / 2)) * lean;
      go();
    };
    const away = () => {
      if (held.current) return;
      cam.tx = 0;
      cam.ty = 0;
      go();
    };
    const remeasure = () => {
      box = el.getBoundingClientRect();
      lean = parseFloat(getComputedStyle(el).getPropertyValue("--space-6")) || lean;
    };
    window.addEventListener("pointermove", move, { passive: true });
    document.documentElement.addEventListener("pointerleave", away);
    window.addEventListener("blur", away);
    window.addEventListener("resize", remeasure);
    window.addEventListener("scroll", remeasure, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      document.documentElement.removeEventListener("pointerleave", away);
      window.removeEventListener("blur", away);
      window.removeEventListener("resize", remeasure);
      window.removeEventListener("scroll", remeasure);
      clear();
    };
  }, [reduced, ready]);

  // ——— Opening a piece ———
  const boxes = useRef(new Map<number, HTMLElement>()); // each tile's picture, its box
  const was = useRef<number | null>(null);
  const phase = useRef<"opening" | "open" | "closing" | null>(null);
  const from = useRef<Rect | null>(null);
  const home = useRef<Rect | null>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const figure = useRef<HTMLElement>(null);
  const frame = useRef<HTMLSpanElement>(null);
  const meta = useRef<HTMLElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const buttons = useRef(new Map<number, HTMLButtonElement>());
  const running = useRef(new Map<Element, Animation>());
  const scene = useRef<{ el: HTMLElement; origin: string }[]>([]);
  const page = useRef<{ overflow: string; gutter: string } | null>(null);
  const piece = shown === null ? null : (pieces.find((p) => p.id === shown) ?? null);

  const play = useCallback((el: Element | null, keyframes: Keyframe[], options: KeyframeAnimationOptions) => {
    if (!el) return null;
    running.current.get(el)?.cancel();
    const animation = el.animate(keyframes, { fill: "both", ...options });
    running.current.set(el, animation);
    return animation;
  }, []);

  const words = useCallback(() => [...(meta.current?.children ?? [])], []);

  const emerge = useCallback(
    ({ delay, length, gap }: typeof EMERGE) =>
      words().forEach((el, k) =>
        play(el, [tucked, { opacity: 1, transform: "none", filter: "blur(0px)" }], { duration: length, delay: delay + k * gap, easing: EASE }),
      ),
    [play, words],
  );

  const hold = useCallback((event: WheelEvent) => {
    if (!event.ctrlKey) event.preventDefault();
  }, []);

  const lock = useCallback(() => {
    const html = document.documentElement;
    page.current = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
    html.style.overflow = "hidden";
    html.style.scrollbarGutter = "stable";
    window.addEventListener("wheel", hold, { capture: true, passive: false });
    const main = document.getElementById("main");
    if (main) main.inert = true;
  }, [hold]);

  const restore = useCallback(() => {
    for (const animation of running.current.values()) animation.cancel();
    running.current.clear();
    for (const { el, origin } of scene.current) el.style.transformOrigin = origin;
    scene.current = [];
    const html = document.documentElement;
    if (page.current) {
      html.style.overflow = page.current.overflow;
      html.style.scrollbarGutter = page.current.gutter;
      page.current = null;
    }
    window.removeEventListener("wheel", hold, { capture: true });
    const main = document.getElementById("main");
    if (main) main.inert = false;
  }, [hold]);

  useEffect(() => restore, [restore]);

  const open = (id: number) => {
    const tile = boxes.current.get(id);
    if (phase.current || !tile) return;
    from.current = rectOf(tile);
    phase.current = "opening";
    held.current = true;
    lock();
    setShown(id);
  };

  useLayoutEffect(() => {
    const before = was.current;
    was.current = shown;
    if (shown === null || !frame.current) return;
    home.current = rectOf(frame.current);
    if (before === null) {
      dialog.current?.focus({ preventScroll: true });
      const done = () => {
        if (phase.current === "opening") phase.current = "open";
      };
      if (reduced) {
        play(figure.current, [{ opacity: 0 }, { opacity: 1 }], { duration: FADE, easing: "ease-out" })?.finished.then(done, () => {});
        return;
      }
      play(frame.current, [{ transform: over(from.current ?? home.current, home.current) }, { transform: "none" }], {
        duration: OPEN,
        easing: EASE,
      })?.finished.then(done, () => {});
      play(backdrop.current, [{ opacity: 0 }, { opacity: 1 }], { duration: OPEN, easing: EASE });
      emerge(EMERGE);
      play(closer.current, [{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 180, easing: "linear" });
      scene.current = sceneParts().map((el) => ({ el, origin: el.style.transformOrigin }));
      for (const { el } of scene.current) {
        aim(el);
        play(el, [{ scale: "1" }, { scale: String(SHRINK) }], { duration: OPEN, easing: EASE });
      }
    } else if (before !== shown) {
      play(figure.current, [{ opacity: 0 }, { opacity: 1 }], { duration: STEP, easing: "ease-out" });
      if (!reduced) emerge(REEMERGE);
    }
  }, [shown, reduced, play, emerge]);

  const close = useCallback(() => {
    if (shown === null || phase.current === "closing") return;
    phase.current = "closing";
    const tile = boxes.current.get(shown);
    // The open piece goes first, then its animations let go: the other way round, the piece stood back in the middle,
    // whole, for a frame before it went (Noah, Dec 11: "as soon as I click off of it, I see a very quick glitch of the
    // lab piece again on my screen before it disappears")
    const finish = () => {
      flushSync(() => setShown(null));
      restore();
      phase.current = null;
      held.current = false;
      buttons.current.get(shown)?.focus({ preventScroll: true });
    };
    const fadeOut = (el: Element | null, duration: number) =>
      play(el, [{ opacity: getComputedStyle(el ?? document.body).opacity }, { opacity: 0 }], { duration, easing: "linear" });
    if (reduced || !tile || !frame.current || !home.current) {
      fadeOut(closer.current, FADE);
      fadeOut(figure.current, FADE)?.finished.then(finish, () => {});
      if (!figure.current) finish();
      return;
    }
    const rest = restingOf(tile);
    const list = words();
    list.forEach((el, k) => {
      const at = getComputedStyle(el);
      play(el, [{ opacity: at.opacity, transform: at.transform, filter: at.filter }, tucked], {
        duration: HIDE.length,
        delay: (list.length - 1 - k) * HIDE.gap,
        easing: "cubic-bezier(0.4, 0, 0.6, 1)",
      });
    });
    fadeOut(closer.current, HIDE.length);
    const leave = { duration: CLOSE, delay: HIDE.lead, easing: EASE };
    const now = getComputedStyle(frame.current).transform;
    play(frame.current, [{ transform: now === "none" ? "none" : now }, { transform: over(rest, home.current) }], leave)?.finished.then(
      finish,
      () => {},
    );
    play(backdrop.current, [{ opacity: getComputedStyle(backdrop.current ?? document.body).opacity }, { opacity: 0 }], leave);
    for (const { el } of scene.current) play(el, [{ scale: String(scaleOf(el)) }, { scale: "1" }], leave);
  }, [shown, reduced, play, restore, words]);

  const step = useCallback(
    (by: number) => {
      if (shown === null || phase.current !== "open") return;
      setShown(order[(order.indexOf(shown) + by + order.length) % order.length]);
    },
    [shown, order],
  );

  useEffect(() => {
    if (shown === null) return;
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close();
      } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
        event.preventDefault();
        step(event.key === "ArrowRight" ? 1 : -1);
      } else if (event.key === "Tab") {
        event.preventDefault();
        closer.current?.focus();
      }
    };
    const resize = () => {
      if (phase.current === "open" && frame.current) home.current = rectOf(frame.current);
    };
    window.addEventListener("keydown", key);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", resize);
    };
  }, [shown, close, step]);

  const k = room?.k ?? 1;
  const mid = layout ? { x: (layout.box.left + layout.box.right) / 2, y: (layout.box.top + layout.box.bottom) / 2 } : { x: 0, y: 0 };

  return (
    <section ref={section} className={styles.lab} aria-labelledby="lab-title">
      <h1 id="lab-title" className="visually-hidden">
        Lab
      </h1>
      {room && layout && (
        <div ref={field} className={styles.field} style={{ left: room.cx, top: room.cy }}>
          {layout.tiles.map((t) => (
            <button
              key={t.piece.id}
              ref={(el) => {
                if (el) buttons.current.set(t.piece.id, el);
                else buttons.current.delete(t.piece.id);
              }}
              type="button"
              className={styles.tile}
              style={{
                left: (t.x - t.w / 2 - mid.x) * k,
                top: (t.y - t.h / 2 - mid.y) * k,
                width: t.w * k,
                height: t.h * k,
              }}
              aria-label={`${t.piece.title}, ${t.piece.context}`}
              aria-haspopup="dialog"
              data-lab-tile
              data-n={t.n}
              data-depth={t.depth}
              data-away={shown === t.piece.id || undefined}
              onClick={() => open(t.piece.id)}
            >
              <span className={styles.lift}>
                <span
                  ref={(el) => {
                    if (el) boxes.current.set(t.piece.id, el);
                    else boxes.current.delete(t.piece.id);
                  }}
                  className={styles.box}
                  data-window={t.piece.window || undefined}
                >
                  <Framed window={t.piece.window}>
                    <Media
                      media={{
                        ratio: t.piece.media ?? t.piece.ratio,
                        src: t.piece.src,
                        video: t.piece.video,
                        webm: t.piece.webm,
                        poster: t.piece.poster,
                        still: t.piece.still,
                        alt: "",
                      }}
                      sizes="240px"
                      controls={false}
                    />
                  </Framed>
                </span>
              </span>
            </button>
          ))}
        </div>
      )}
      {room && replayable && !reduced && (
        <div className={styles.controls} style={{ left: room.cx }}>
          <button type="button" className={styles.option} onClick={replay}>
            Replay
          </button>
        </div>
      )}
      {piece &&
        createPortal(
          <div
            className={styles.layer}
            onClick={(event) => {
              if (!(event.target as Element).closest("[data-keep]")) close();
            }}
          >
            <div ref={backdrop} className={styles.backdrop} />
            <div ref={dialog} className={styles.dialog} role="dialog" aria-modal="true" aria-labelledby="lab-piece-title" tabIndex={-1}>
              <figure ref={figure} className={styles.figure} data-keep style={{ "--ar": 1 / piece.tall } as CSSProperties}>
                <span ref={frame} className={`${styles.box} ${styles.frame}`} style={{ aspectRatio: piece.ratio }} data-window={piece.window || undefined}>
                  <Framed window={piece.window}>
                    <Media
                      media={{
                        ratio: piece.media ?? piece.ratio,
                        src: piece.src,
                        video: piece.video,
                        webm: piece.webm,
                        poster: piece.poster,
                        still: piece.still,
                        alt: piece.title,
                      }}
                      sizes="80vw"
                    />
                  </Framed>
                </span>
                <figcaption ref={meta} className={styles.meta}>
                  <h2 id="lab-piece-title" className={styles.title} data-text="title">
                    {piece.title}
                  </h2>
                  <p className={styles.kind} data-text="small">
                    <span>{piece.context}</span>
                    {piece.tryIt && (
                      <a className={styles.try} href={piece.tryIt} target="_blank" rel="noopener noreferrer">
                        <FlipText text="Try it ↗" />
                      </a>
                    )}
                  </p>
                  <p className={styles.note} data-text="small">
                    {piece.note}
                  </p>
                </figcaption>
              </figure>
              <button ref={closer} type="button" className={styles.close} data-text="small" onClick={close}>
                <FlipText text="Close" />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
