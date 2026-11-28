"use client";

import { useEffect, useRef, useState } from "react";
import type { Section } from "@/content/projects";
import { Media } from "./Media";
import styles from "./CaseStudy.module.css";

type Step = NonNullable<Section["steps"]>[number];

const TURN = 4000; // ms each step holds while the stage runs on its own

// A flow as one stage instead of a row of small tiles (Noah, Nov 28, of BoomLoom's user journey: "we need to make it
// more coherent and less tiny"): one picture at a time, large, with every step listed beside it, the one showing in ink.
// It steps on by itself while it's on screen and the pointer isn't on it, until a step is chosen; with reduced motion it
// waits for a choice. The pictures only fade into each other, never move or change.
export function StepStage({ steps }: { steps: Step[] }) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false); // a step was chosen: the stage stops stepping on its own
  const [resting, setResting] = useState(false); // the pointer or focus is on it
  const [seen, setSeen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setSeen(entry.isIntersecting), { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (held || resting || !seen || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => setAt((i) => (i + 1) % steps.length), TURN);
    return () => window.clearTimeout(id);
  }, [at, held, resting, seen, steps.length]);

  return (
    <div
      ref={root}
      className={styles.stepStage}
      onPointerEnter={() => setResting(true)}
      onPointerLeave={() => setResting(false)}
      onFocus={() => setResting(true)}
      onBlur={() => setResting(false)}
    >
      <div className={styles.stagePicture}>
        {steps.map((step, i) => (
          <div key={step.title} className={styles.stageSlide} data-on={i === at || undefined} aria-hidden={i !== at}>
            <Media media={step.media} sizes="(min-width: 1100px) 700px, 100vw" />
          </div>
        ))}
      </div>
      <ol className={styles.stageList}>
        {steps.map((step, i) => (
          <li key={step.title}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={() => {
                setAt(i);
                setHeld(true);
              }}
            >
              <span className={styles.stageName}>{step.title}</span>
              {step.body && <span className={styles.stageLine}>{step.body}</span>}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
