"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { site } from "@/content/site";
import { FlipText, Letters } from "@/components/Flip";
import flip from "@/components/Flip.module.css";
import { mirrorAxis } from "@/lib/mirror";
import { arrive, type Visits } from "@/lib/visits";
import { Jar, glassSprite, noise, type Sprite } from "./Footer-jar";
import styles from "./Footer.module.css";

/*
  Closes every page: the ball pit (Noah, Dec 7: "Yes, add it"), across the page's whole width, then the links in a row
  at the very bottom (Noah, Dec 8: "let's revamp the footer, taking away the squircles for the buttons to all my links,
  instead just putting them at the very bottom and having the 203 number be the main thing or the main width.
  Everything at the bottom should just be, you know, say hi, my email, my LinkedIn, my X").

  The pit: the count, and a circle of glass for every visit, resting in a pile, yours dropping in last. Drag through the
  pile to stir it, flick a circle to throw it, click one to pop it (Footer-jar.ts). Nothing says which one is yours or
  which visit you were (Noah, Dec 8: "remove the labeling on your number in the ball pit"; "remove the identification
  on the amount of people who have stopped by, like your number").

  The Konami code is only an egg now, typed (EasterEggs.tsx), with nothing on the page asking for it (Noah, Dec 8: "the
  Konami code should just entirely be hidden... It's just an Easter egg if you want"). The © that turned into days
  live and Back to top went with the tiles. The bento they were in is kept at /workshop/footer/a (FooterBento.tsx).

  A browser's first visit is counted here, as the old footer did (lib/visits.ts); every other visit only reads
  the count.
*/

// The balls' colors, the one place to change them: put any list of CSS colors here and the pit repaints, each visit
// keeping one of them, the same every time, at the glass's 62%. In grays since Dec 8 (Noah: "could we make the ball pit
// on the greyscale? no color."), then closer together (Noah, Dec 8: "the ballpit varies a little too much in contrast -
// make them a little mroe alike"; then "maybe slightly less contrast on balls? Just a little less"): the gray halfway
// between the page's --muted and --placeholder, and a step either side of it, the ends pulled in from those two tokens
// to 45% of the way (proposals, not tokens). The lander's trio (content/site.ts) was the palette before.
const PALETTE: readonly string[] = ["#8c8c8c", "#a1a1a1", "#b6b6b6"];

const CAP = 800; // circles drawn at most, so the pit stays quick; past it the caption says so
const COPIED = 1600; // ms "Copied" stays before the address turns back
// Yours says this once it lands, the first time a browser sees the pit, and not again (Noah, Dec 8: "have a one time
// quiet caption that a ball says, saying "throw me!""); gone the moment anything in the pit is grabbed
const THROW_ME = "throw me!";
const THROW_KEY = "noaoh:throw-me";
// Yours falls in from out of the frame, already falling as it comes through the pit's top edge, and seen only inside
// the pit (Noah, Dec 8: "could we have a ball fall in from out of the frame, then the throw me appears?"; "it should be
// windowed by the square, we only see it fall in, inside the window, not outside of it"): it starts this many of the
// pit's biggest radii over the top, out of sight
const FALL = 4;

// A visit's color, the same every time
const tint = (visit: number) => Math.floor(noise(visit) * PALETTE.length);

export function Footer() {
  const [count, setCount] = useState<Visits | null | "failed">(null);

  useEffect(() => {
    let live = true;
    arrive().then((visits) => live && setCount(visits ?? "failed"));
    return () => {
      live = false;
    };
  }, []);

  return (
    <footer className={styles.footer}>
      {count !== "failed" && <JarPanel count={count} />}
      <div className={styles.links} data-text="small">
        <SayHi />
        <ul className={styles.out}>
          <li>
            <a className={styles.link} href={site.links.linkedin} target="_blank" rel="noreferrer">
              <FlipText text="LinkedIn" />
              <span className="visually-hidden"> (opens in a new tab)</span>
            </a>
          </li>
          {site.links.x && (
            <li>
              <a className={styles.link} href={site.links.x} target="_blank" rel="noreferrer">
                <FlipText text="X" />
                <span className="visually-hidden"> (opens in a new tab)</span>
              </a>
            </li>
          )}
        </ul>
      </div>
    </footer>
  );
}

// The pit: the count, and a circle for every visit
function JarPanel({ count }: { count: Visits | null }) {
  const panelRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const numberRef = useRef<HTMLParagraphElement>(null);
  const roomRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLSpanElement>(null);
  const [still, setStill] = useState(false); // reduced motion: the pile rests, yours already on top
  const total = count?.total ?? null;
  const mine = count?.mine ?? null;
  const capped = total !== null && total > CAP;
  const digits = total === null ? "000" : String(total);

  useEffect(() => {
    const query = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setStill(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const panel = panelRef.current;
    const cv = canvasRef.current;
    const room = roomRef.current;
    const number = numberRef.current;
    const hintEl = hintRef.current;
    const ctx = cv?.getContext("2d");
    if (total === null || !panel || !cv || !room || !number || !ctx) return;

    // Who's in the jar: the latest visits, oldest at the bottom, and yours dropping in last. If the count doesn't know
    // you, yours is the nav's clear glass, as you aren't among them.
    const shown = Math.min(total, CAP);
    const visits: number[] = [];
    for (let v = total; v >= 1 && visits.length < (mine === null ? shown : shown - 1); v--) if (v !== mine) visits.push(v);
    const others = visits.reverse().map((v) => ({ color: tint(v), seed: v }));
    const yours = mine === null ? PALETTE.length : tint(mine);

    let jar: Jar | null = null;
    let sprites: Sprite[] = [];
    let grain: HTMLCanvasElement | null = null;
    let dpr = 1;
    let dropX = 0;
    let frame = 0;
    let timer = 0;
    let last = 0;
    let visible = false;
    let dropped = false;
    let dropTimer = 0;
    let rebuildTimer = 0;
    let size = { w: 0, h: 0 };
    let holding: "" | "circle" | "stir" = "";
    // "throw me!": owed until it's said once on this browser
    let hint = false;
    try {
      hint = !still && localStorage.getItem(THROW_KEY) !== "said";
    } catch {
      hint = false;
    }
    const hush = () => {
      hint = false;
      hintEl?.removeAttribute("data-on");
    };

    const paintSprites = () => {
      if (!jar) return;
      sprites = [...PALETTE.map((c) => glassSprite(c, jar!.maxR, dpr, grain)), glassSprite(null, jar.maxR, dpr, grain)];
    };

    const draw = (now: number) => {
      if (!jar) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      jar.draw(ctx, sprites, now);
      // Yours, landed, says it, just over itself, and follows it while the pile moves
      const spot = hint && hintEl ? jar.youSpot() : null;
      if (spot?.on && hintEl) {
        hintEl.style.translate = `${spot.x}px ${spot.y - spot.r}px`;
        if (!hintEl.hasAttribute("data-on")) {
          hintEl.setAttribute("data-on", "");
          try {
            localStorage.setItem(THROW_KEY, "said");
          } catch {
            // Said again next time, then
          }
        }
      }
    };

    // Next frame on whichever comes first: an animation frame, or a short timer for when the browser holds animation
    // frames back (as GlassField does)
    const tick = (now: number) => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      frame = 0;
      timer = 0;
      if (!jar) return;
      const dt = Math.min(1 / 30, Math.max(1 / 240, (now - last) / 1000));
      last = now;
      const moving = jar.step(dt, now);
      draw(now);
      if (moving && visible) schedule();
    };
    const schedule = () => {
      frame = requestAnimationFrame(tick);
      timer = window.setTimeout(() => tick(performance.now()), 34);
    };
    const wake = () => {
      if (frame || timer || still || !jar) return;
      last = performance.now();
      schedule();
    };

    const build = () => {
      const w = panel.clientWidth;
      const h = panel.clientHeight;
      if (w < 40 || h < 40) return;
      const style = getComputedStyle(panel);
      const corner = Math.max(0, parseFloat(style.borderTopLeftRadius) - parseFloat(style.borderTopWidth));
      const pad = parseFloat(style.paddingTop) || 0;
      const box = panel.getBoundingClientRect();
      const numberStart = number.getBoundingClientRect().left - box.left - panel.clientLeft;
      const pile = Math.max(room.offsetHeight - pad, room.offsetHeight / 2);
      size = { w, h };
      dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
      jar = new Jar(w, h, corner);
      jar.fill(others, yours, pile);
      // Yours drops into the open room beside the number, at its left since the number sits right
      dropX = Math.max(Math.min(numberStart / 2, w * 0.45), jar.maxR);
      paintSprites();
      if (still || dropped) jar.placeYou(dropX);
      draw(performance.now());
      panel.setAttribute("data-ready", "");
    };

    // The glass's grain (tokens.css, --glass-grain), drawn at the screen's resolution as the browser would
    const raw = getComputedStyle(document.documentElement).getPropertyValue("--glass-grain").trim();
    const src = raw.match(/^url\(\s*["']?([\s\S]*?)["']?\s*\)$/)?.[1];
    if (src) {
      const image = new Image();
      image.onload = () => {
        const tile = document.createElement("canvas");
        const scale = Math.min(2, window.devicePixelRatio || 1);
        tile.width = Math.round((image.naturalWidth || 160) * scale);
        tile.height = Math.round((image.naturalHeight || 160) * scale);
        tile.getContext("2d")?.drawImage(image, 0, 0, tile.width, tile.height);
        grain = tile;
        paintSprites();
        draw(performance.now());
      };
      image.src = src;
    }

    const point = (event: PointerEvent) => {
      const b = cv.getBoundingClientRect();
      return { x: ((event.clientX - b.left) / b.width) * size.w, y: ((event.clientY - b.top) / b.height) * size.h };
    };
    const down = (event: PointerEvent) => {
      if (still || !jar || event.button !== 0) return;
      const p = point(event);
      const now = performance.now();
      const c = jar.hit(p.x, p.y);
      hush();
      if (c) {
        jar.take(c, p.x, p.y, now);
        holding = "circle";
        panel.setAttribute("data-holding", "");
      } else {
        jar.stirFrom(p.x, p.y, now);
        holding = "stir";
      }
      try {
        panel.setPointerCapture(event.pointerId);
      } catch {
        // Capture is a nicety; dragging still works without it
      }
      if (event.pointerType === "mouse") event.preventDefault();
      wake();
    };
    const move = (event: PointerEvent) => {
      if (!jar || still) return;
      const p = point(event);
      const now = performance.now();
      if (holding === "circle") jar.drag(p.x, p.y, now);
      else if (holding === "stir") jar.stirTo(p.x, p.y, now);
      else if (event.pointerType === "mouse") panel.toggleAttribute("data-over", Boolean(jar.hit(p.x, p.y)));
      if (holding) wake();
    };
    const up = (mayPop: boolean) => (event: PointerEvent) => {
      if (!jar || !holding) return;
      const p = point(event);
      if (holding === "circle") jar.letGo(p.x, p.y, performance.now(), mayPop);
      else jar.stirEnd();
      holding = "";
      panel.removeAttribute("data-holding");
      wake();
    };
    const release = up(true);
    const cancel = up(false);
    const leave = () => panel.removeAttribute("data-over");
    // From the keyboard, Enter or Space shakes the jar
    const key = (event: KeyboardEvent) => {
      if (still || !jar || (event.key !== "Enter" && event.key !== " ")) return;
      event.preventDefault();
      jar.shake();
      hush();
      wake();
    };
    panel.addEventListener("pointerdown", down);
    panel.addEventListener("pointermove", move);
    panel.addEventListener("pointerup", release);
    panel.addEventListener("pointercancel", cancel);
    panel.addEventListener("pointerleave", leave);
    cv.addEventListener("keydown", key);

    // Once most of the jar is in view (or most of the screen is jar, on a short one), a beat, then yours drops in
    const seen = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) wake();
        const room = Math.min(entry.boundingClientRect.height, entry.rootBounds?.height ?? window.innerHeight);
        if (visible && entry.intersectionRect.height >= room * 0.7 && !dropped && jar && !still) {
          dropped = true;
          dropTimer = window.setTimeout(() => {
            if (!jar) return;
            jar.dropYou(dropX, jar.maxR * FALL);
            wake();
          }, 240);
        }
      },
      { threshold: [0, 0.25, 0.5, 0.7, 0.85, 1] },
    );

    // Laid out again at a new size: the pile is filled again for the new room
    let seenW = panel.clientWidth;
    let seenH = panel.clientHeight;
    const resized = new ResizeObserver(() => {
      const w = panel.clientWidth;
      const h = panel.clientHeight;
      if (w === seenW && h === seenH) return;
      seenW = w;
      seenH = h;
      window.clearTimeout(rebuildTimer);
      rebuildTimer = window.setTimeout(build, 120);
    });
    build();
    resized.observe(panel);
    seen.observe(panel);

    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
      window.clearTimeout(dropTimer);
      window.clearTimeout(rebuildTimer);
      seen.disconnect();
      resized.disconnect();
      panel.removeEventListener("pointerdown", down);
      panel.removeEventListener("pointermove", move);
      panel.removeEventListener("pointerup", release);
      panel.removeEventListener("pointercancel", cancel);
      panel.removeEventListener("pointerleave", leave);
      cv.removeEventListener("keydown", key);
      panel.removeAttribute("data-ready");
      jar = null;
    };
  }, [total, mine, still]);

  return (
    <div ref={panelRef} className={styles.jar}>
      <div className={styles.count}>
        <p
          ref={numberRef}
          className={styles.number}
          aria-hidden="true"
          data-exact
          data-turn={total !== null || undefined}
          data-ready={total !== null || undefined}
          style={{ "--places": digits.length } as CSSProperties}
        >
          <Letters text={digits} />
        </p>
        <p className={styles.caption} data-text="small" data-ready={total !== null || undefined}>
          {total !== null && <span className="visually-hidden">{total.toLocaleString("en-US")} </span>}
          people have stopped by.
          {capped && <span className={styles.muted}> The pit holds {CAP.toLocaleString("en-US")} of them.</span>}
        </p>
      </div>
      <div ref={roomRef} className={styles.room} />
      <span ref={hintRef} className={styles.hint} data-text="small" aria-hidden="true">
        {THROW_ME}
      </span>
      {still ? (
        <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
      ) : (
        <canvas ref={canvasRef} className={styles.canvas} role="button" tabIndex={0} aria-label="Shake the ball pit" />
      )}
    </div>
  );
}

// Letters, as Flip.tsx sets them (each mirrors under the pointer, through its own ink), each also knowing its place in
// the line, so inside [data-flipping] a letter that appears or changes turns over a beat after the one before it
function Turn({ text }: { text: string }) {
  let n = 0;
  return text.split(/(\s+)/).map((chunk, i) =>
    /^\s*$/.test(chunk) ? (
      chunk
    ) : (
      <span key={i} className={flip.word} data-word>
        {Array.from(chunk).map((char, j) => (
          <span key={`${j}-${char}`} className={flip.char}>
            <span
              ref={mirrorAxis}
              className={`${flip.glyph} ${styles.glyph}`}
              data-glyph
              style={{ "--n": n++ } as CSSProperties}
            >
              {char}
            </span>
          </span>
        ))}
      </span>
    ),
  );
}

// The clipboard, or, where a browser doesn't allow that, the older way through a hidden field
async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const was = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const field = document.createElement("textarea");
    field.value = text;
    field.setAttribute("readonly", "");
    field.setAttribute("aria-hidden", "true");
    field.style.cssText = "position:fixed;top:0;left:0;opacity:0;pointer-events:none";
    document.body.append(field);
    field.select();
    let done = false;
    try {
      done = document.execCommand("copy");
    } catch {
      done = false;
    }
    field.remove();
    was?.focus({ preventScroll: true });
    return done;
  }
}

// Say hi, then the address: click it and it's copied, its letters turning over into "Copied" and back. Where the
// clipboard says no, it opens the mail app instead, as About's Copy does.
function SayHi() {
  const [copied, setCopied] = useState(false);
  const [flipping, setFlipping] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    if (!(await copyText(site.email))) {
      window.location.href = `mailto:${site.email}`;
      return;
    }
    setFlipping(true);
    setCopied(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopied(false), COPIED);
  };

  return (
    <p className={styles.hi} data-flipping={flipping || undefined}>
      <span className={styles.muted}>Say hi</span>
      <button type="button" className={styles.copy} onClick={copy}>
        <span className="visually-hidden">Copy {site.email}</span>
        <span className={styles.address} aria-hidden="true">
          {/* Holds the address's width, so "Copied" never moves anything after it */}
          <span className={styles.hold}>{site.email}</span>
          <span>
            <Turn text={copied ? "Copied" : site.email} />
          </span>
        </span>
      </button>
      <span className="visually-hidden" aria-live="polite">
        {copied ? "Email address copied to clipboard" : ""}
      </span>
    </p>
  );
}
