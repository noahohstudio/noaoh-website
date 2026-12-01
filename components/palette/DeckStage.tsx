"use client";

import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { TURN } from "../StepStage";
import styles from "./DeckStage.module.css";

// Palit's finals deck as a piece you click through (Palit 9, F "on stage", Noah, Nov 18: "Lets make it interactive, its
// ready to ship"). It keeps the approved loop's language: the slides on one still stage with a soft shadow and a
// hairline, each change a fade-through (the old slide out in 120 ms, then the new one in over 220 ms with a small lift,
// never both at once), and a light-gray line under the stage that fills as you go (Noah, Nov 18, on its length: "a little
// bigger or longer, same width").
// Click or tap the right of the stage (65%) for the next slide and the left (35%) for the one before; swipe; or, with
// the stage focused, use the arrow keys. The keys listen on the stage only, so nothing else on the page is taken over.
// Over each side the pointer is the system's own left or right arrow (Noah, Nov 30: "when you hover, i want the cursor
// to become the default left or right indicator"; then "lets redo the split to 35/65"; Nov 19: "lets keep the default
// cursor for left or right, instead of the custom arrow with the circle. It's quite large"). It was a pointing hand over
// all of it, with the left third going back.
// It moves on by itself while it's in view, a slide every 2 seconds (Noah, Nov 30: "lets make it automatically sift
// through as well", then "every 2 seconds"; it was 3, BoomLoom's journey's pace). A click, swipe or key holds it for 6
// seconds, then it carries on from there ("when a user interacts, pause the sifting for a few seconds until it resumes
// sifting on its own"). With reduced
// motion it stays where you leave it. Only a move you made is read aloud.
// A slide's `src` is its smallest file (`/work/palette/deck/s010-1600.webp`), so the case-study check can find it; the
// rest of its set (each width in `widths`, AVIF and WebP) sits beside it under the same name.
export type DeckSlide = { src: string; n: number; alt: string };
const stem = (src: string) => src.replace(/-\d+\.(?:webp|avif|jpg|png)$/, "");

const BACK = 0.35; // the left share of the stage that goes back (a third until Nov 30, then half, then 35%)
const EVERY = 2000; // ms between slides while it moves on by itself
const HOLD = 2 * TURN; // how long a click, swipe or key holds the deck before it moves on by itself: 6s, two of the journey's turns

export function DeckStage({ slides, widths, label }: { slides: DeckSlide[]; widths: number[]; label?: string }) {
  const [at, setAt] = useState(0);
  const [seen, setSeen] = useState(false);
  const [still, setStill] = useState(false); // reduced motion: no moving on by itself
  const [byHand, setByHand] = useState(0); // counts the moves you make, so each restarts the wait
  const [heard, setHeard] = useState(false); // the last move was yours, so it's read aloud
  const touched = useRef(0); // when you last moved it
  const root = useRef<HTMLDivElement>(null);
  const down = useRef<{ x: number; y: number } | null>(null);
  const count = slides.length;

  // A move you make: it counts, and holds the deck before it moves on by itself again
  const go = useCallback(
    (step: number) => {
      touched.current = Date.now();
      setByHand((n) => n + 1);
      setHeard(true);
      setAt((i) => (i + step + count) % count);
    },
    [count],
  );
  const jump = (i: number) => {
    touched.current = Date.now();
    setByHand((n) => n + 1);
    setHeard(true);
    setAt(i);
  };

  useEffect(() => {
    setStill(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Moving on by itself: a slide every EVERY, or after a move of yours, once HOLD has passed since it
  useEffect(() => {
    if (still || !seen) return;
    const wait = Math.max(EVERY, touched.current + HOLD - Date.now());
    const id = window.setTimeout(() => {
      setHeard(false);
      setAt((i) => (i + 1) % count);
    }, wait);
    return () => window.clearTimeout(id);
  }, [at, byHand, seen, still, count]);

  // the next slide is fetched ahead, so a click never waits on the network
  useEffect(() => {
    const next = slides[(at + 1) % count];
    const img = new Image();
    img.src = `${stem(next.src)}-${widths[0]}.webp`;
  }, [at, count, slides, widths]);

  const onKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (["ArrowRight", "ArrowDown", "PageDown", " "].includes(event.key)) {
      event.preventDefault();
      go(1);
    } else if (["ArrowLeft", "ArrowUp", "PageUp"].includes(event.key)) {
      event.preventDefault();
      go(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      jump(0);
    } else if (event.key === "End") {
      event.preventDefault();
      jump(count - 1);
    }
  };

  const onDown = (event: PointerEvent<HTMLDivElement>) => {
    down.current = { x: event.clientX, y: event.clientY };
  };
  const onUp = (event: PointerEvent<HTMLDivElement>) => {
    const start = down.current;
    down.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
      go(dx < 0 ? 1 : -1); // a swipe: to the left moves on, as a page turns
      return;
    }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return; // a drag that wasn't a swipe does nothing
    const box = event.currentTarget.getBoundingClientRect();
    go(event.clientX - box.left < box.width * BACK ? -1 : 1); // the left 35% goes back, the rest goes on
  };

  // how far through these slides you are (the appendix's slides are numbered past the talk's 67, so not the talk's place)
  const fill = (at + 1) / count;
  const set = (src: string, type: string) => widths.map((w) => `${stem(src)}-${w}.${type} ${w}w`).join(", ");

  return (
    <div ref={root} className={styles.deck}>
      <div
        className={styles.stage}
        role="group"
        aria-roledescription="slides"
        aria-label={label ?? "Slides"}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onDown}
        onPointerUp={onUp}
        onPointerCancel={() => (down.current = null)}
      >
        {/* The two sides, only for the pointer's look: the left one shows the system's left arrow, the right one its
            right arrow. Clicks pass up to the stage, which reads the side from where they land */}
        <span className={styles.half} data-side="back" aria-hidden="true" />
        <span className={styles.half} data-side="next" aria-hidden="true" />
        {slides.map((slide, i) => (
          <picture key={slide.src} className={styles.slide} data-on={i === at || undefined} aria-hidden={i !== at}>
            <source type="image/avif" srcSet={set(slide.src, "avif")} sizes="86vw" />
            <img
              src={`${stem(slide.src)}-${widths[0]}.webp`}
              srcSet={set(slide.src, "webp")}
              sizes="86vw"
              alt={i === at ? slide.alt : ""}
              loading={i === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable={false}
            />
          </picture>
        ))}
      </div>
      <div className={styles.line} aria-hidden="true">
        <span style={{ transform: `scaleX(${fill})` }} />
      </div>
      <p className={styles.status} aria-live={heard ? "polite" : "off"}>
        {`Slide ${at + 1} of ${count}`}
      </p>
    </div>
  );
}
