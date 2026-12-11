"use client";

import { useEffect, useRef } from "react";
import styles from "./Cursor.module.css";

/*
  The pointer, a small gray dot that answers a click (Noah, Dec 8: "a very simple custom cursor that's the same as the
  Sonic Eden one, the gray dot, a small one, and that it reacts whenever you click"). As Sonic Eden's (newer projects/
  sonic-eden/unmute, Nov 28): exactly where the pointer is, and on a spring, it grows over anything to press and gives
  under a press, a little bounce either way. Over a case study that isn't open yet the word "soon" takes its place
  (SoonCursor.tsx). A mouse only: on a touch screen or with a pen there's nothing drawn and nothing hidden. Not on the
  desk, and not in a frame.

  The arrow only hides once this is running (globals.css, "The pointer"), so the page is never without one. And only
  while the page has the focus (Noah, Dec 11: "the custom cursor doesn't remove your original cursor, so there's 2
  cursors on top of each other"): with the browser behind another app, or the focus in its address bar, the system
  keeps drawing its arrow while the page still hears the pointer, so there the arrow stays and the dot gives way.
*/

// Sonic Eden's own numbers: over something to press 1.6×, pressed 0.7× of that, on a 7 Hz spring damped to 0.62
const OVER = 1.6;
const DOWN = 0.7;
const HZ = 7;
const DAMP = 0.62;
const PRESSABLE = "a[href], button, [role='button'], summary, label, input, select, textarea";

export function Cursor() {
  const dot = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = dot.current;
    if (!el || self !== top || location.pathname.startsWith("/desk")) return;
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const root = document.documentElement;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    // The arrow hidden, the dot drawn, only while the page has the focus
    const arm = () => {
      const on = document.hasFocus();
      root.toggleAttribute("data-dot-cursor", on);
      return on;
    };
    arm();

    let over = false;
    let down = false;
    let size = 1;
    let speed = 0;
    let frame = 0;
    let last = 0;

    // The size, settling on the spring toward where it's aimed; with reduced motion, straight there
    const aim = () => (over ? OVER : 1) * (down ? DOWN : 1);
    const paint = () => (el.style.scale = size.toFixed(3));
    const step = (now: number) => {
      let dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const w = 2 * Math.PI * HZ;
      // In slices of at most 1/240 s, so a slow frame never throws the spring
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240);
        speed += (-w * w * (size - aim()) - 2 * DAMP * w * speed) * h;
        size += speed * h;
        dt -= h;
      }
      if (Math.abs(size - aim()) < 0.001 && Math.abs(speed) < 0.01) {
        size = aim();
        speed = 0;
        frame = 0;
      } else frame = requestAnimationFrame(step);
      paint();
    };
    const settle = () => {
      if (still.matches) {
        size = aim();
        speed = 0;
        return paint();
      }
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(step);
    };

    const show = (on: boolean) => el.toggleAttribute("data-on", on);
    // Over a frame the page stops hearing the pointer, and the frame draws its own arrow
    const hidden = (target: Element | null) => !!target?.closest("[data-soon], iframe");

    const move = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return show(false);
      el.style.translate = `${event.clientX}px ${event.clientY}px`;
      const target = event.target instanceof Element ? event.target : null;
      show(arm() && !hidden(target));
      const now = !!target?.closest(PRESSABLE);
      if (now !== over) {
        over = now;
        settle();
      }
    };
    const press = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      if (!root.hasAttribute("data-dot-cursor")) move(event);
      down = true;
      settle();
    };
    const release = () => {
      if (!down) return;
      down = false;
      settle();
    };
    const out = () => {
      show(false);
      release();
    };
    // Focus gone to another app, the address bar or a frame: the arrow back, the dot away
    const away = () => {
      out();
      arm();
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", press, { passive: true });
    window.addEventListener("pointerup", release, { passive: true });
    window.addEventListener("pointercancel", release, { passive: true });
    root.addEventListener("pointerleave", out);
    window.addEventListener("blur", away);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", press);
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
      root.removeEventListener("pointerleave", out);
      window.removeEventListener("blur", away);
      root.removeAttribute("data-dot-cursor");
    };
  }, []);

  return <span ref={dot} className={styles.dot} aria-hidden="true" />;
}
