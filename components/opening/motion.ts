/*
  The opening's timing, shared: the opening (the workshop's intro folder, local only) and the lab, which ships, play the
  same beats, the same snap and the same ring (Noah, Dec 11: "fix the lab so that it reflects our intro animation").
  Moved here from intro/grid.ts and intro/NameIntro.tsx on Dec 11; those re-export them, and the sound workshop's
  sliders still move these same objects.
*/

// The timing, for the workshop's sliders too: a click every 400ms, the hard cuts' pace (Dec 8); the full screen held
// 1000ms, two and a half beats (Dec 10: "a little bit of a longer pause"); the name held 900ms on its own, long enough
// to read two words, now nothing moves (it showed 1560ms while it glided and held); its fade and the site's coming in
// 1120ms, the flip token's 700 by 1.6 (Dec 10: "it fades away a little slow"). Proposals for Noah, not tokens
export const BEATS = { beat: 400, full: 1000, name: 900, fade: 1120 };

// B's snap: the first icon to 88% in 90ms, on the site's quick ease, so it reads as a snap, not a fade. The rest, and
// B's ring, come in the site's quick way (in from a touch smaller, ARRIVE_FROM) in the fast duration, --dur-fast,
// 150ms: the ring one after another round from the top, ROUND ms apart; the rest stacked, each at its own moment within
// SPREAD ms, most near the start (Noah, Dec 10, evening: "I like when the 4th click is multiple stacked, with the icons
// appearing at slightly differing moments, but mostly at the same time"). Proposals, not tokens; the sound workshop's
// "Last click, spread" slider moves SPREAD
// B's first icon comes in a little bigger, SNAP.from, and snaps to SNAP.to (Noah, Dec 10, evening: "can we make the
// initial icon on B a little bigger"; it was 100%). Its ring comes in together, each piece at its own moment, evenly
// within ROUND.over ms, in no set order, round or otherwise, and inside the beat, so the clicks keep their pace (Noah:
// "The circle forming shouldn't be clockwise or in a single direction. It should just be collective and a little
// quicker so that the beats keep on playing at the same rate until the final one"; it went round from the top, 45ms
// apart, then 70 with the next click held back for it). The sound workshop's sliders move them
// Dec 11 (Noah: "I think the scale shift could be a little bit bigger. So we start with a bigger computer and then we go
// into the size that it goes into"; and of the ring, "could appear a little bit faster in relation to one another. I
// think right now they're a little too scattered. They could be, you know, appearing a little bit closer than the
// rest"): the first icon in at 120% (was 112%), to the same 88%; the ring within 80ms (was 200), closer than the rest
export const SNAP = { from: 1.2, to: 0.88, ms: 90 };
export const ROUND = { over: 80 };
export const SPREAD = { ms: 150 };

// The same every time, so a piece comes in at the same moment on each play
const noise = (n: number) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};
// A piece's moment within the last click: squared, so most come in early and a few trail
export const stackDelay = (n: number) => Math.round(noise(n) ** 2 * SPREAD.ms);
// B's ring: the pieces (by n) in the order they come, the same every play and not round the ring; and when each comes
export const ringOrder = (ns: number[]) => [...ns].sort((a, b) => noise(a + 57) - noise(b + 57));
export const ringDelay = (i: number, count: number) => (count > 1 ? Math.round((i / (count - 1)) * ROUND.over) : 0);

// Where a new one comes in from, a touch smaller (Noah, Dec 10: "when elements appear, they have a slight zoom in.
// Could we make that subtler? Only for the first hexagon appearing; the rest can be dampened just a little"): the first
// hexagon from 96%, the rest from 98% (both were 92%). The workshop's CSS has the same (IconsLab.module.css). Proposals
export const ARRIVE_FROM = { near: 0.96, far: 0.98 };
