"use client";

import { useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { readView, setView, subscribeView, type View } from "./view";
import "./views.css";

/*
  The home page's work two ways (Noah, Dec 8: "Maybe we have a toggle for like a multiple view on the left here. Like
  you can switch between like a casual view versus more of a table view that puts cards side by side"). Casual: one
  card to a row. Library: the cards side by side, two to a row, three on a big screen, the pictures on the row's floor
  and the titles on one line (views.css; Noah, Dec 11: "I know last time we talked about how they should be kind of
  bottom aligned, and I kind of want to keep that").

  The toggle is two icons, the views themselves, in a glass pill top right, just left of the sound's (Noah, Dec 11:
  "beside the sound icon at the top right also add the toggle for the regular view for the work and then a library view
  where it's like kind of stacked into columns of two or three depending on the screen size"); each says its name under
  the pointer. On the home page, from 760px, where the rail is.

  Switching fades (Noah, Dec 11, picking from three filmed side by side: "Fade"): the work and the footer fade out, the
  layout changes unseen, and they fade back in; nothing moves, and the card you were looking at keeps its place. With
  reduced motion it simply changes. Live since Dec 11 (Noah: "Yes, bring them to the live site").
*/

const OPTIONS: { view: View; label: string }[] = [
  { view: "casual", label: "Casual" },
  { view: "library", label: "Library" },
];

// Each view as its own picture: one card to a row, or a grid of them
const ICONS: Record<View, ReactNode> = {
  casual: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="2" width="12" height="5.5" rx="1.25" />
      <rect x="2" y="8.5" width="12" height="5.5" rx="1.25" />
    </svg>
  ),
  library: (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      {[2, 6.25, 10.5].flatMap((y) =>
        [2, 6.25, 10.5].map((x) => <rect key={`${x}-${y}`} x={x} y={y} width="3.5" height="3.5" rx="0.9" />),
      )}
    </svg>
  ),
};

const msOf = (value: string, fallback: number) => {
  const n = parseFloat(value);
  if (Number.isNaN(n)) return fallback;
  return value.trim().endsWith("ms") ? n : n * 1000;
};

let busy = false;

function choose(next: View) {
  if (busy || next === readView()) return;
  const html = document.documentElement;
  // The card nearest the top of the screen, and where it sits now; in the next view, the same card takes its place
  const cards = [...document.querySelectorAll<HTMLElement>("#work > ul > li")];
  let at = cards.findIndex((card) => card.getBoundingClientRect().bottom > window.innerHeight * 0.2);
  if (at < 0) at = 0;
  const before = cards[at]?.getBoundingClientRect().top ?? 0;
  const apply = () => {
    setView(next);
    const card = cards[at];
    if (card) window.scrollTo({ top: window.scrollY + card.getBoundingClientRect().top - before, behavior: "instant" });
  };
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    apply();
    return;
  }

  // Out on the site's fast time, the change unseen, and in again on its mid (tokens.css)
  const style = getComputedStyle(html);
  const out = msOf(style.getPropertyValue("--dur-fast"), 150);
  const back = msOf(style.getPropertyValue("--dur-mid"), 300);
  const parts = [document.querySelector<HTMLElement>("#work > ul"), document.querySelector<HTMLElement>("footer")].filter(
    (el): el is HTMLElement => !!el,
  );
  busy = true;
  const gone = parts.map((el) => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: out, easing: "ease-in", fill: "forwards" }));
  Promise.all(gone.map((a) => a.finished))
    .catch(() => undefined)
    .then(() => {
      apply();
      // In again before the hold lets go, so nothing shows at full for a frame
      parts.forEach((el, i) => {
        el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: back, easing: "ease-out", fill: "backwards" });
        gone[i].cancel();
      });
      busy = false;
    });
}

export function ViewToggle() {
  const pathname = usePathname();
  const view = useSyncExternalStore(subscribeView, readView, () => "casual" as View);
  if (pathname !== "/") return null;
  const at = OPTIONS.findIndex((option) => option.view === view);
  return (
    <div data-view-toggle="corner" role="group" aria-label="View" style={{ "--at": at } as CSSProperties}>
      <span data-view-mark aria-hidden="true" />
      {OPTIONS.map((option) => (
        <button
          key={option.view}
          type="button"
          aria-label={option.label}
          aria-pressed={view === option.view}
          onClick={() => choose(option.view)}
        >
          {ICONS[option.view]}
        </button>
      ))}
    </div>
  );
}
