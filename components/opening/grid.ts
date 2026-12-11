import { PIECES } from "./pieces";

/*
  The grid the opening grows on, and its workshop (/workshop/icons) with it. Pieces sit on a hexagonal grid from the
  middle of the screen out (Noah, Dec 9: "grow like in a hexagonal pattern so that at the end, like with the 4th click,
  the entire screen is covered with my icons"): Palit's Spectrum alone, then three round it, every other one, so they
  stand as a triangle, then the other three, closing the hexagon ("the second click a hexagon forming around it, maybe
  like 3 of them or 5 of them just circling around, maybe 3 of them"), then the rest, more with every beat (Dec 10:
  "the beating could go like it's consistently growing").

  No piece shows twice (Dec 10: "I don't like the fact that there are 2 things that are the same on the screen at
  once. We should have a surplus that we can fall back on"): where a screen would need more places than there are
  pieces, the grid opens out, the pieces a little larger with it, until two are left over.
*/

// The order they come in, from the middle out: Palit's Spectrum, the opening's three, the hexagon's other three, then
// the projects taken in turn, so one's pieces don't bunch. Every candidate, whatever Noah's call on it
export const ORDER = [
  "palit-mac",
  "kino-phone",
  "wispr-bar",
  "palit-phones",
  "sonic-eden-button",
  "kino-match",
  "boomloom-zine-loom",
  "kino-pair",
  "palit-card-hyacinth",
  "sonic-eden-vst-2",
  "gouache-terminal",
  "kino-whats-next",
  "wispr-apps",
  "palit-found-mac",
  "boomloom-mark",
  "kino-taste",
  "sonic-eden-wordmark",
  "palit-table",
  "kino-explore",
  "wispr-docs",
  "kino-groups",
  "palit-card-prussian",
  "sonic-eden-vst-1",
  "kino-rank",
  "gouache-dry",
  "palit-figma",
  "kino-film",
  "boomloom-abc",
  "sonic-eden-coin",
  "palit-card-teal",
  "kino-my-films",
  "wispr-home",
  "kino-laptop",
  "rfc-mark",
  "palit-days",
  "kino-vote",
  "palit-card-yellow",
  "kino-people",
  "kino-profile",
].filter((id) => PIECES.some((p) => p.id === id));

// Noah's call on each, from the icons workshop's checklist (Dec 10: "a checklist feature for each icon where I can give
// them a pass or hold them back from the final collection animation"): "pass", "hold", or none yet. Kept in
// composition.json, written by /api/icons on the local server only, and read on the server (composition.ts) and handed to
// the opening and the workshops as data: imported here, saving a call would reload every page that plays the opening
export type Call = "pass" | "hold";

// Where each plays (Noah, Dec 11: "Right now I just want to be able to decide which ones I want to use, like which
// icons, because some of them I like, some of them I don't ... we could get to choose which icons actually are used in
// there, and where"): Noah's own order of the candidates, from the icons workshop (dragged there), kept in composition.json
// beside the calls; ORDER until there is one. The first plays first, the next six are the ring, the rest come in around
export type Order = string[] | null | undefined;
export const arrange = (order: Order) => {
  const known = [...new Set((order ?? []).filter((id) => ORDER.includes(id)))];
  return [...known, ...ORDER.filter((id) => !known.includes(id))];
};
// A place's name, for the lists: its number in the pool, and whether it's the first, the ring, around, or a spare (past
// what this screen shows)
export const placeOf = (i: number, shown: number) =>
  i < 0 ? "out" : i >= shown ? `${i + 1}, spare` : i === 0 ? "1, first" : i <= 6 ? `${i + 1}, the ring` : `${i + 1}, around`;

// What the opening grows from: every candidate not held back, in Noah's order. Passed and not yet checked both play
export const poolOf = (calls: Record<string, Call | undefined>, order?: Order) =>
  arrange(order).filter((id) => calls[id] !== "hold");

export type Cell = { ring: number; at: number; x: number; y: number; id: string; n: number };

// Ring k of the grid, walked from the top round to the right, in axial coordinates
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

// Every place on a w by h screen, a little past its edges (reach, from the pieces' size), in the order they fill: ring
// by ring, every other one first. `wide` is how far apart they stand side to side, `pitch` up and down
function places(w: number, h: number, pitch: number, wide = pitch) {
  const reach = pitch * 0.45;
  const row = (pitch * Math.sqrt(3)) / 2;
  const out: Omit<Cell, "id" | "n">[] = [];
  for (let k = 0; k < 40; k++) {
    const here = ring(k)
      .map(([q, r], at) => ({ ring: k, at, x: wide * (q + r / 2), y: row * r }))
      .filter(({ x, y }) => Math.abs(x) < w / 2 + reach && Math.abs(y) < h / 2 + reach);
    if (!here.length) break;
    out.push(...here);
  }
  return out.sort((a, b) => a.ring - b.ring || (a.at % 2) - (b.at % 2) || a.at - b.at);
}

const SPARE = 2;

// The grid for a w by h screen. `unit` is --space-10 + --space-9 (224): the pitch at three quarters of the workshop's
// sizes, laptops 192 wide; on phones the pieces at 0.45. All the rows a screen holds at that size, always (Noah, Dec 11:
// "I want it to be 5 layers. Like, it's not just 3 layers, I want it to be the full 5 layers, and that should be the
// default": five on a 14-inch MacBook, where with 13 held it had opened out to three). Where that would need more places
// than the pool, less two, they stand further apart side to side, the rows and the pieces' size kept, so none shows
// twice; only past twice as far apart (a pool of a handful) does the grid open out both ways, the pieces larger with it,
// as it did before
export function fit(w: number, h: number, unit: number, pool: string[]) {
  let scale = w < 720 ? 0.45 : 0.75;
  let pitch = (unit * scale) / 0.75;
  let wide = pitch;
  let all = places(w, h, pitch, wide);
  for (let i = 0; i < 18 && all.length > pool.length - SPARE; i++) {
    wide *= 1.04;
    all = places(w, h, pitch, wide);
  }
  for (let i = 0; i < 30 && all.length > pool.length - SPARE; i++) {
    pitch *= 1.04;
    wide *= 1.04;
    scale *= 1.04;
    all = places(w, h, pitch, wide);
  }
  const cells: Cell[] = all.slice(0, pool.length).map((c, n) => ({ ...c, id: pool[n], n }));
  return { cells, scale, pitch };
}

// The opening's clicks, two ways to try (Noah, Dec 10, evening: "let's have 4 clicks in total, the first being the first
// icon, the second being the first half of the ring, the third being the last half of the ring, and then the fourth just
// being a bundle of everything else that appears in a quick flicker. I think we had this direction before but changed
// it to this more linear one. I like the first one more"; and "an iteration where the first click is the first icon,
// the second one is shrinking that icon a little bit, you know, a quick snap, not a fade, and then the third click is
// the first ring appearing around it in a circular fashion, quickly flickering, and then the last click is just again
// everything in the background quickly appearing ... let's just try both and decide on what we like"). Each step is a
// click; `upTo` is how many are on screen after it. The name is a click of its own after these (NameIntro.tsx).
// "Flicker" means quick, not blinking (Noah, Dec 10, evening: "wait no flickering on the icons, i meant flicker as in
// appear together in a quick fashion. Make the changes for both"); for an hour they blinked on and off.
//   A: the first icon, three round it (every other one), the other three, then the rest, stacked, quickly
//   B: the first icon, a little bigger, it snaps a little smaller, the ring together in no set order, then the rest
// Until this, the beats grew 1, 4, 7, 12, 20, 37 (Dec 10, morning: "the beating could go like it's consistently growing")
export type Way = "a" | "b";
export type Step = { upTo: number; how: "in" | "snap" | "round" | "together"; big?: boolean };
export function steps(total: number, way: Way): Step[] {
  const all: Step[] =
    way === "b"
      ? [{ upTo: 1, how: "in", big: true }, { upTo: 1, how: "snap" }, { upTo: 7, how: "round" }, { upTo: total, how: "together" }]
      : [{ upTo: 1, how: "in" }, { upTo: 4, how: "in" }, { upTo: 7, how: "in" }, { upTo: total, how: "together" }];
  const out: Step[] = [];
  for (const step of all) {
    const upTo = Math.min(step.upTo, total);
    const last = out[out.length - 1]?.upTo ?? 0;
    if (step.how === "snap" ? total > 0 : upTo > last) out.push({ ...step, upTo });
  }
  return out;
}

// The way this tab plays (?opening=a or b, kept for the tab; the icons and sound workshops switch it too)
export const OPENING_KEY = "noaoh:opening";
// B is the opening (Noah, Dec 11: "I like the beat opening right now so far with all these sound settings I have currently selected. So let's keep it that way"); A plays only when asked for, ?opening=a
export const wayOf = (value: string | null | undefined): Way => (value === "a" ? "a" : "b");

// B's snap, its ring, the last click's spread and where a piece comes in from live in components/opening/motion.ts, so
// the lab, which ships, plays them too (Noah, Dec 11: "fix the lab so that it reflects our intro animation")
export { SNAP, ROUND, SPREAD, stackDelay, ringOrder, ringDelay, ARRIVE_FROM } from "@/components/opening/motion";

// A cell's wait within its beat: a ring a beat after the one inside it, and round each ring from the top
export const RING_DELAY_MS = 70;
export const SWEEP_MS = 120;
export function arrivalDelay(cell: Cell, firstRing: number) {
  return (cell.ring - firstRing) * RING_DELAY_MS + (cell.at / Math.max(6 * cell.ring, 1)) * SWEEP_MS;
}
