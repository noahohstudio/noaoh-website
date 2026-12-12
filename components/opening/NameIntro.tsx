"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { TUNE, asleep, bundle, playRecording, readSound, record, wake, whenTicking, type Click } from "@/components/sound/cues";
import "./opening.css";
import {
  ARRIVE_FROM,
  SNAP,
  arrivalDelay,
  fit,
  poolOf,
  ringDelay,
  ringOrder,
  stackDelay,
  steps,
  wayOf,
  type Call,
  type Cell,
  type Order,
} from "./grid";
import { PIECES, PieceArt } from "./pieces";

/*
  The opening, in place of the loader's three circles, to try. Two parts (Noah, Dec 8: "I think the giant letters just
  won't work no matter what we do for now, so let's remove those and instead just have it be a flicker of some of the
  projects I worked at a very small scale ... they should be completely, you know, on white, like no background, but
  with a very slight shadow"):

  1. The work, small, on the white, in four clicks, two ways to try (grid.ts, steps; Noah, Dec 10, evening: "let's just
     try both and decide on what we like"): A, the first icon, half the ring round it, the other half, then everything
     else stacked, quickly, each at its own moment but mostly together ("I think we had this direction before but changed it to this more linear one. I like the
     first one more"); B, the first icon, a little bigger, a quick snap smaller, the ring round it together, in no
     set order, then everything else; a click every beat, the same pace throughout. No
     blinking (Dec 10: "i meant flicker as in appear together in a quick fashion").
     ?opening=a or b picks one for the tab; the icons and sound workshops switch it too. Palit's Spectrum first; no
     piece twice; Noah's held icons left out (the icons workshop's checklist). Then the full screen held a moment.
  2. The name, on a click of its own (Dec 10, evening: "remove the slide-in entirely and just have my name show up as a
     separate click at the very end ... Either way, the name no longer moves, it's just a click. For this reason, I
     think it could also just be smaller"): a hard cut from the full screen to "Noah Oh", still, in the middle, at the
     body size, 16px (it was the title's 20 since that morning). Until then the words glided in from the screen's ends
     and met (Dec 8 to 10); that glide, and the whoosh before it, are set aside.
  A moment; the name softens and fades, as the site fades in, already in place.

  Its sound (sound/cues.ts), where sound is on and awake: a click each click; the fourth, a bundle of four, set where the
  pieces come in (Dec 10, evening: "4th trigger should have more clicks nested together, as the rest appear"; then "now
  it sounds super cluttered ... Could we try a bundle of 3-4?"). Browsers keep sound off until a first
  click, so it's heard on Replay, not as the site first loads. Since Dec 11 its clicks are one recording, made while the
  pictures are readied and played once the sound's clock is moving, and the clicks of the pictures are timed from the
  same start, so the two stay together (Noah, Dec 11: "other times it just kind of jumbles together into like an
  ear-splitting snap ... Can we just re-record these quick fragmentations into like its own audio file"; cues.ts,
  record).

  About 4 seconds; any click, key or scroll skips to the fade. Once per load of the site, like the loader; not on the
  desk, not in a frame, not with reduced motion. On every page of the site as it loads (components/world/World.tsx):
  locally since Dec 11 (Noah: "Update so that the sound design is set into my actual site here in the local, and that the loading animation is there"),
  live the same day (Noah: "Yes, bring them to the live site"); until then with a rendition on or ?intro=name.
*/

// Asked for by the workshop's Replay, to play the opening again in place
export const INTRO_REPLAY = "noaoh:intro-replay";

// The timing (components/opening/motion.ts, BEATS, with the rest of the opening's timing, so the lab plays it too)
import { BEATS } from "@/components/opening/motion";
export { BEATS };
// The name softens as it goes, just enough to notice (Noah, Dec 8: "toned down, just enough so we actually notice
// that it blurs"): the site's own word blur (3px on the statement-size opening, HomeB2) scaled to small words, rounded up
const BLUR_OUT = 1;
const WAIT_MS = 600; // the longest the pictures and the face are waited for before it starts
// After the click that starts it, the longest the first click waits for the speakers to start (a proposal)
const WAKE_MS = 300;
// The words that ask for it, in the name's place (a session's wording, Dec 11, until Noah's)
const HINT = { click: "Click to begin", tap: "Tap to begin" };

const ms = (value: string, fallback: number) => {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return value.trim().endsWith("ms") ? n : n * 1000;
};

type Grid = { cells: Cell[]; scale: number; run: number };

export function NameIntro({ calls = {}, order = null }: { calls?: Record<string, Call | undefined>; order?: Order }) {
  const cover = useRef<HTMLDivElement>(null);
  const name = useRef<HTMLSpanElement>(null);
  const hint = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const running = useRef(false);
  const [grid, setGrid] = useState<Grid | null>(null);

  // The grid for this screen, worked out once it's known, and again for each replay (so it fits the screen as it is)
  useEffect(() => {
    const measure = () => {
      const css = getComputedStyle(document.documentElement);
      const px = (name: string) => parseFloat(css.getPropertyValue(name)) || 0;
      const { cells, scale } = fit(innerWidth, innerHeight, px("--space-10") + px("--space-9"), poolOf(calls, order));
      return { cells, scale };
    };
    // only where the opening is on, so other pages don't fetch its pictures
    if (document.documentElement.dataset.intro === "name") setGrid({ ...measure(), run: 0 });
    const replay = () => {
      if (running.current) return;
      setGrid((g) => ({ ...measure(), run: (g?.run ?? 0) + 1 }));
    };
    addEventListener(INTRO_REPLAY, replay);
    return () => removeEventListener(INTRO_REPLAY, replay);
  }, [calls, order]);

  useEffect(() => {
    const root = document.documentElement;
    const coverEl = cover.current;
    const nameEl = name.current;
    const hintEl = hint.current;
    const fieldEl = field.current;
    if (!grid || !coverEl || !nameEl || !hintEl || !fieldEl) return;
    const placed = Array.from(fieldEl.children) as HTMLElement[]; // in the order they arrive
    const words = [nameEl];
    const asking = [hintEl]; // the words that ask for the click
    let skipped = false;
    let timer = 0;
    let quiet = () => {}; // stops the opening's recording
    let unwait = () => {}; // stops waiting for the click that starts it

    const hide = (...els: HTMLElement[]) =>
      els.forEach((el) => {
        el.getAnimations().forEach((a) => a.cancel());
        el.style.opacity = "0";
      });

    const finish = () => {
      coverEl.dataset.done = "";
      coverEl.getAnimations().forEach((a) => a.cancel());
      hide(...words, ...placed, ...asking);
      running.current = false;
      unwait();
      removeEventListener("keydown", skip);
      removeEventListener("wheel", skip);
      coverEl.removeEventListener("pointerdown", skip);
    };

    // The name softens and fades, and a beat after it starts, the site fades in under it. A skip fades the cover only,
    // so nothing half-way flashes up in the middle.
    const open = (name = true) => {
      window.clearTimeout(timer);
      const style = getComputedStyle(root);
      const fade = BEATS.fade;
      const ease = style.getPropertyValue("--ease-flip").trim() || "ease-in-out";
      const soon = style.getPropertyValue("--ease").trim() || "ease-out";
      if (name)
        words.forEach((w) => {
          w.animate([{ filter: "blur(0px)" }, { filter: `blur(${BLUR_OUT}px)` }], {
            duration: fade,
            easing: soon,
            fill: "forwards",
          });
          w.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, easing: ease, fill: "forwards" });
        });
      coverEl
        .animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, delay: fade / 5, easing: ease, fill: "forwards" })
        .finished.then(finish, () => undefined);
    };

    // A click, a key or a scroll skips ahead to the fade
    function skip(event: Event) {
      if (event.type === "wheel") event.preventDefault();
      if (skipped) return;
      skipped = true;
      quiet();
      unwait();
      hide(...words, ...placed, ...asking);
      open(false);
    }

    const wait = (time: number) => new Promise((resolve) => (timer = window.setTimeout(resolve, time)));
    const going = () => running.current && !skipped;

    const play = async () => {
      if (root.dataset.intro !== "name" || matchMedia("(prefers-reduced-motion: reduce)").matches) {
        finish();
        return;
      }
      running.current = true;
      skipped = false;
      coverEl.getAnimations().forEach((a) => a.cancel());
      delete coverEl.dataset.done;
      hide(...words, ...placed, ...asking);
      const listen = () => {
        addEventListener("keydown", skip);
        addEventListener("wheel", skip, { passive: false });
        coverEl.addEventListener("pointerdown", skip);
      };

      // Where the browser keeps the sound off until a first click, tap or key (a first visit, and Safari each time), the
      // opening waits for one, so it's heard (Noah, Dec 11: "Have the opening wait for a click"): it wakes the sound and
      // starts the opening, the first picture on it. A scroll or Escape skips to the site instead. Where the sound is
      // already allowed, or off, it starts by itself, as it did
      const begun = readSound() && asleep()
        ? new Promise<boolean>((resolve) => {
            const start = (event: Event) => {
              if (event instanceof KeyboardEvent && event.key === "Escape") return away(event);
              wake(); // in the click or key itself, so the browser lets the sound start
              unwait();
              resolve(true);
            };
            const away = (event: Event) => {
              unwait();
              skip(event);
              resolve(false);
            };
            coverEl.addEventListener("pointerdown", start);
            addEventListener("keydown", start);
            addEventListener("wheel", away, { passive: false });
            coverEl.dataset.waiting = ""; // the lab waits on with it (LabD.tsx)
            unwait = () => {
              delete coverEl.dataset.waiting;
              coverEl.removeEventListener("pointerdown", start);
              removeEventListener("keydown", start);
              removeEventListener("wheel", away);
              unwait = () => {};
            };
          })
        : null;
      if (!begun) listen();

      // The plan: each click's moment, from the start, a beat apart; the full screen held longer; then the name
      const plan = steps(grid.cells.length, wayOf(root.dataset.opening));
      const at: number[] = []; // ms from the start, each click
      plan.forEach((_, s) => at.push(s === 0 ? 0 : at[s - 1] + BEATS.beat));
      const nameAt = at[at.length - 1] + BEATS.full;
      const fresh = plan.map(({ upTo }, s) => grid.cells.slice(s === 0 ? 0 : plan[s - 1].upTo, upTo));
      // Its sound, the clicks as one recording: a click each click; the last, a bundle of a few, set where the pieces
      // come in; and the name's
      const clicks: Click[] = plan.flatMap(({ how }, s) =>
        how === "together"
          ? bundle(fresh[s].map((c) => stackDelay(c.n))).map((c) => ({ ...c, at: c.at + at[s] / 1000 }))
          : [{ at: at[s] / 1000, level: TUNE.piece.click }],
      );
      clicks.push({ at: nameAt / 1000, level: TUNE.piece.click });

      // The pictures, decoded, and the face, so nothing arrives half-drawn; the recording made meanwhile
      const images = Array.from(fieldEl.querySelectorAll("img"));
      const pictures = Promise.all([document.fonts.ready, ...images.map((img) => img.decode().catch(() => undefined))]);
      const [, tape] = await Promise.all([
        Promise.race([pictures, new Promise((resolve) => window.setTimeout(resolve, WAIT_MS))]),
        readSound() ? record(clicks) : null,
      ]);
      if (!going()) return;

      // Waiting for the click: the words that ask for it, in the name's place, in the site's small gray, coming in the
      // site's way. The pictures go on arriving meanwhile, and once it's clicked, the speakers get a moment to start
      if (begun) {
        const style = getComputedStyle(root);
        hintEl.textContent = matchMedia("(hover: none)").matches ? HINT.tap : HINT.click;
        hintEl.style.opacity = "1";
        hintEl.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: ms(style.getPropertyValue("--dur-mid"), 300),
          easing: style.getPropertyValue("--ease").trim() || "ease-out",
          fill: "backwards",
        });
        const go = await begun;
        if (!go || !going()) return;
        listen();
        hide(hintEl);
        await Promise.all([Promise.race([pictures, wait(WAIT_MS)]), whenTicking(WAKE_MS)]);
        if (!going()) return;
      }

      // 1. The work, in four clicks, A or B (grid.ts, steps): a click each, BEATS.beat apart; the full screen held longer.
      // Each on its moment from one start, as the recording is, so a late timer doesn't pull the pictures off the sound
      const start = performance.now();
      if (tape) quiet = playRecording(tape, start);
      const until = (ms: number) => wait(Math.max(0, start + ms - performance.now()));
      const style = getComputedStyle(root);
      const dur = ms(style.getPropertyValue("--dur-mid"), 300);
      const quick = ms(style.getPropertyValue("--dur-fast"), 150);
      const soon = style.getPropertyValue("--ease").trim() || "ease-out";
      for (let s = 0; s < plan.length; s++) {
        await until(at[s]);
        if (!going()) return;
        const { how, big } = plan[s];
        // in from a touch smaller (the first hexagon a little more), after `delay`, over `length`, to `size` (kept)
        const arrive = (c: Cell, delay: number, length: number, size = 1) => {
          const el = placed[c.n];
          el.style.opacity = "1";
          el.animate(
            [
              { opacity: 0, transform: `scale(${(c.ring <= 1 ? ARRIVE_FROM.near : ARRIVE_FROM.far) * size})` },
              { opacity: 1, transform: `scale(${size})` },
            ],
            { duration: length, delay, easing: soon, fill: size === 1 ? "backwards" : "both" },
          );
        };
        if (how === "snap") {
          // B: the first icon, a quick snap a little smaller, and it stays so
          const was = plan[0].big ? SNAP.from : 1;
          placed[0].animate([{ transform: `scale(${was})` }, { transform: `scale(${SNAP.to})` }], {
            duration: SNAP.ms,
            easing: soon,
            fill: "forwards",
          });
        } else if (how === "round") {
          // B: the ring, together, each at its own moment, in no set order, quickly
          const order = ringOrder(fresh[s].map((c) => c.n));
          fresh[s].forEach((c) => arrive(c, ringDelay(order.indexOf(c.n), order.length), quick));
        } else if (how === "together") {
          // everything else, stacked: each at its own moment, mostly together
          fresh[s].forEach((c) => arrive(c, stackDelay(c.n), quick));
        } else {
          // round each ring from the top
          const firstRing = Math.min(...fresh[s].map((c) => c.ring));
          fresh[s].forEach((c) => arrive(c, arrivalDelay(c, firstRing), dur, big && c.n === 0 ? SNAP.from : 1));
        }
      }

      // 2. A hard cut to the name, still, in the middle, with a click of its own; held a moment, then the fade
      await until(nameAt);
      if (!going()) return;
      hide(...placed);
      nameEl.style.opacity = "1";
      timer = window.setTimeout(open, BEATS.name);
    };

    play();
    return () => {
      window.clearTimeout(timer);
      quiet();
      unwait();
      running.current = false;
      removeEventListener("keydown", skip);
      removeEventListener("wheel", skip);
      coverEl.removeEventListener("pointerdown", skip);
    };
  }, [grid]);

  return (
    // data-veil: it covers the page as the site opens, like the loader; the lab waits for it to go (LabD.tsx)
    <div ref={cover} data-intro-cover data-veil aria-hidden="true">
      <div ref={field} data-intro-field style={{ "--icon-scale": grid?.scale ?? 1 } as CSSProperties}>
        {grid?.cells.map((c) => {
          const p = PIECES.find((x) => x.id === c.id)!;
          return (
            <span
              key={c.id}
              data-intro-cell
              data-piece-shown={p.id}
              style={{ left: `calc(50% + ${c.x}px)`, top: `calc(50% + ${c.y}px)` }}
            >
              <PieceArt piece={p} />
            </span>
          );
        })}
      </div>
      <span ref={name} data-intro-word>
        Noah Oh
      </span>
      <span ref={hint} data-intro-word data-intro-hint />
    </div>
  );
}
