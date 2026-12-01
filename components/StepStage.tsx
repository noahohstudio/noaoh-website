"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Section } from "@/content/projects";
import { Media } from "./Media";
import { LoopControls } from "./Loop";
import styles from "./CaseStudy.module.css";

type Step = NonNullable<Section["steps"]>[number];

// ms each step holds while the loop plays: 3s, as each of Kino's vote tiles takes its turn (Noah, Nov 30, of BoomLoom's
// user journey: "this can sift through a quicker"; it was 4s)
export const TURN = 3000; // Palit's deck (DeckStage.tsx) holds two of these after a touch

// A flow as one loop (Noah, Nov 29, of BoomLoom's user journey: "a looping video of each visual, with the titles (read,
// unfold, etc) at the bottom, with a dot symbolizing which one is shown. Similar to what happens in kino"): one picture
// at a time, at the text column's width, the steps' names in a row under it and the case study's signature dot sliding
// under the one showing, as Kino's dot does under its tiles. Each step's words live in Read more. It plays while it's on
// screen; a name shows that step and the loop carries on from there; pause and replay sit at its top right, as every
// loop's do. With reduced motion it rests until a name or play is chosen. The pictures only fade into each other, never
// move or change. Before (Nov 28) it was one picture with every step and its line listed beside it.
export function StepStage({ steps, dot }: { steps: Step[]; dot?: string }) {
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) setPlaying(false);
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing || !seen) return;
    const id = window.setTimeout(() => setAt((i) => (i + 1) % steps.length), TURN);
    return () => window.clearTimeout(id);
  }, [at, playing, seen, steps.length]);

  return (
    <div ref={root} className={styles.stepStage} style={{ "--count": steps.length, "--i": at, "--dot": dot ?? "var(--ink)" } as CSSProperties}>
      <div className={styles.stagePicture}>
        {steps.map((step, i) => (
          <div key={step.title} className={styles.stageSlide} data-on={i === at || undefined} aria-hidden={i !== at}>
            <Media media={step.media} sizes="(min-width: 1100px) 1000px, 100vw" />
          </div>
        ))}
        <LoopControls
          playing={playing}
          onToggle={() => setPlaying((p) => !p)}
          onReplay={() => {
            setAt(0);
            setPlaying(true);
          }}
        />
      </div>
      <div className={styles.stageNames}>
        <ol data-text="small">
          {steps.map((step, i) => (
            <li key={step.title}>
              <button type="button" aria-pressed={i === at} onClick={() => setAt(i)}>
                {step.title}
              </button>
            </li>
          ))}
        </ol>
        <span className={styles.stageDot} aria-hidden="true" />
      </div>
    </div>
  );
}
