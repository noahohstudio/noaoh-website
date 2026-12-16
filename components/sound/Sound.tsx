"use client";

import { useEffect, useSyncExternalStore } from "react";
import { cluster, cue, piece, readSound, setSound, subscribeSound, tap, wake, whenSeen } from "./cues";
import "./sound.css";

/*
  Where the site makes a sound (cues.ts has the sounds and the why). After Frances's site: a press on anything you
  can press, a quieter tick as the pointer moves along the navigation, never across the work, where a tick per card
  would rattle (Noah, Dec 8: "most interactions ... we don't want to be too distracting"). Every press is the same
  shuffle, toggles too, and a case study's card or a lab piece a gentle swoosh instead (Noah, Dec 8: "lets have just
  press for now. For case study cards and lab cards, I think we can have a very gentle swoosh instead of the regular
  press"). On a phone, a tap goes with each press.

  And the mute, a glass pill in the page's top right corner (in A1, beside the view toggle), its bars standing up when
  sound is on and lying flat when it's off; on a phone, the bottom right. On the whole local site since Dec 11
  (Noah, Dec 11: "Update so that the sound design is set into my actual site here in the local, and that the loading animation is there"); sound.css shows it wherever data-sound is on the page.

  And the clicks the shipped pages ask for: the lab (components/v2/lab/LabD.tsx) plays the opening's entrance and asks
  for its clicks with a "noaoh:cue" event, `{ name: "piece" }` or `{ name: "cluster", times, count }`; a cluster is
  recorded and played as one sound, once the sound's clock is moving (cues.ts, record; Dec 11).
*/

// What can be pressed
const PRESSABLE = 'a[href], button, [role="button"], summary';
// What ticks under the pointer: the navigation and the footer's ways out, and the corner's toggles
const HOVERABLE = 'nav a[href], footer a[href], footer button, [data-view-toggle] button, [data-sound-toggle] button';

const within = (event: Event, selector: string) =>
  event.target instanceof Element ? event.target.closest<HTMLElement>(selector) : null;

// The cards: a case study's on home and in the work list, and a piece in the lab
const CARD = "[data-card], [data-lab-tile]";

// The mute plays its own; a card, a swoosh; anything else, a press
const sound = (el: HTMLElement) => {
  if (el.closest("[data-sound-toggle]")) return;
  cue(el.closest(CARD) ? "card" : "press");
};

export function Sound() {
  const on = useSyncExternalStore(subscribeSound, readSound, () => true);

  useEffect(() => {
    // Tried as the page loads, so the opening's clicks are heard where the browser allows it (cues.ts, wake), once it's
    // being looked at
    let here = true;
    whenSeen().then(() => {
      if (here && readSound() && "sound" in document.documentElement.dataset) wake();
    });
    return () => {
      here = false;
    };
  }, []);

  useEffect(() => {
    let pointer = "mouse";
    // What was just pressed: it doesn't tick again under the pointer (a view switching redraws under it) until the
    // pointer has moved on to something else
    let pressed: Element | null = null;

    // A mouse sounds as it goes down, the way a key does
    const down = (event: PointerEvent) => {
      pointer = event.pointerType;
      if (!event.isPrimary || event.button !== 0) return;
      wake();
      if (pointer === "touch") return; // a finger sounds on the click, with its tap
      const el = within(event, PRESSABLE);
      if (!el) return;
      pressed = within(event, HOVERABLE);
      sound(el);
    };

    // A finger, or a key, sounds as the press lands; a finger taps with it
    const click = (event: MouseEvent) => {
      wake(); // anywhere on the page: a finger going down isn't a press to a phone's browser, only the tap it becomes is
      const el = within(event, PRESSABLE);
      if (!el) return;
      const key = event.detail === 0;
      if (pointer !== "touch" && !key) return;
      sound(el);
      if (pointer === "touch" && !key) tap();
    };

    const over = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const el = within(event, HOVERABLE);
      if (!el) return;
      // Moving between an element and its own children isn't arriving
      if (event.relatedTarget instanceof Node && el.contains(event.relatedTarget)) return;
      if (el === pressed) return;
      pressed = null;
      cue("hover");
    };

    const asked = (event: Event) => {
      const detail = (event as CustomEvent<{ name?: string; times?: number[]; count?: number }>).detail;
      if (detail?.name === "piece") piece();
      else if (detail?.name === "cluster" && Array.isArray(detail.times))
        cluster(detail.times, detail.count ? { count: detail.count } : {});
    };

    document.addEventListener("pointerdown", down);
    document.addEventListener("click", click);
    document.addEventListener("pointerover", over);
    window.addEventListener("noaoh:cue", asked);
    return () => {
      window.removeEventListener("noaoh:cue", asked);
      document.removeEventListener("pointerdown", down);
      document.removeEventListener("click", click);
      document.removeEventListener("pointerover", over);
    };
  }, []);

  const flip = () => {
    wake();
    if (on) {
      cue("off"); // heard as it goes quiet
      setSound(false);
    } else {
      setSound(true);
      cue("on");
    }
  };

  return (
    <div data-sound-toggle>
      <button type="button" aria-label="Sound" aria-pressed={on} data-note={on ? "Sound on" : "Sound off"} onClick={flip}>
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <rect x="2.5" y="3" width="2.5" height="10" rx="1.25" />
          <rect x="6.75" y="3" width="2.5" height="10" rx="1.25" />
          <rect x="11" y="3" width="2.5" height="10" rx="1.25" />
        </svg>
      </button>
    </div>
  );
}
