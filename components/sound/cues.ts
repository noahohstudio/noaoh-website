/*
  The site's sound, and a tap on phones, made in code: no files (Noah, Dec 8, after their friend Frances's site,
  franceszhao.ca: "does haptics and sound design so so well, and i want to integrate that into my site"; and, asked,
  "just for most interactions, it can be apparent that sound design is a part of it. I also think though, we don't
  want to be too distracting", sound on with a mute, made in code).

  Every cue is a few soft tones built in the browser (Web Audio), pitched on the type scale's own ratio, 1.25, which is
  a major third in music.

  Browsers keep sound off until a visitor's first click or key, so nothing plays before it: the first press wakes the
  sound, and from then on hovers tick too. The intro, which plays as the page loads, is heard on Replay or once the
  visitor has pressed something on the page.

  Phones tap where they can: Android through the vibration the web has; iPhones, which don't take it, through a
  hidden switch, which Safari (iOS 18 and later) ticks the Taptic Engine for when it flips.

  On the whole local site since Dec 11 (Noah, Dec 11: "Update so that the sound design is set into my actual site here in the local, and that the loading animation is there"); until then only in the modules world, A1 (Noah,
  Dec 8: "make my website a little simpler, but in its own world with the module system"). Live since Dec 11 (Noah:
  "Yes, bring them to the live site"; components/world/World.tsx), never on the desk or in a frame. The mute is
  remembered on the visitor's browser.

  The opening's sounds and the sound workshop's (/workshop/sound) play wherever the opening does (Noah, Dec 8: "During
  this animation, I want to include some sound design of clicky sounds, but also very like elegant sounds. And like
  maybe a very subtle whoosh when noah o comes together. I honestly am really inspired by Valorant's sound design during
  UI ... when you, you know, keep moving your cursor between 2 like hoverable things very quickly, like it keeps
  stacking and doesn't cancel each other"). Every sound is its own voice, so a quick run of them stacks: nothing is cut
  off to make room for the next.

  Tuned by Noah in the workshop, Dec 8: the hover as they set it ("i like the hover settings i've just set, but would
  like the rise to span longer in a quick run, and be a tad bit quieter"); the press a shuffle ("more of a quiet
  shuffle, rather than the current thump"); the opening clicks only ("I don't need the opening to have a melody or key,
  they can just be clicks"); the whoosh as they set it, and earlier ("slightly earlier to match when the text come
  together"). Then: "could we make hover quieter, and press louder? Also, i'm not sure what turning on is, lets have
  just press for now. For case study cards and lab cards, I think we can have a very gentle swoosh instead of the
  regular press". So the site's hover is the sheen now, every press the shuffle (toggles too), and a card a swoosh.
  TUNE below is what Noah set in the workshop and asked to keep (Dec 8: "save my sound settings"), with the press a
  step louder than their 0.1 ("The press could be a little louder"); the name meeting has no click ("after my name
  touches, there is another click, we don't need that").
*/

// Proposals for Noah, not tokens yet
const RATIO = 1.25; // the type scale's ratio, a major third: every pitch below is the root times a power of it
const ROOT = 660; // Hz, the press; light, like a key on a wooden board
const HOVER = ROOT * RATIO ** 4; // a tick, four thirds up (about 1.6 kHz), quieter and shorter than a press
const LEVEL = { hover: 0.022 }; // loudness of each, 0–1, kept low ("not too distracting")
const TAP_MS = 8; // a phone's tap where it vibrates, as short as it can be felt

const KEY = "noaoh:sound";
export const SOUND_EVENT = "noaoh:sound";

export type Cue = "hover" | "press" | "card" | "on" | "off";

// The voices' settings, as Noah set them in the sound workshop (/workshop/sound) on Dec 8; its sliders still change
// them live, and a session writes in what Noah keeps (proposals for Noah, not tokens)
export const TUNE = {
  // The hover, after Valorant's: a bright edge, then a short metallic ring (two partials that don't line up, as a
  // struck bit of metal's don't), with a hiss of air on top; a quick run climbs a quarter of a third at a time for
  // `run` hovers. Noah's settings, saved Dec 9 ("save my sound settings"): pitch 1360 to 1210, a little lower. Saved
  // again Dec 11 from the workshop as Noah had them (Noah, Dec 11: "I like the beat opening right now so far with all these sound settings I have currently selected. So let's keep it that way"): pitch 1200, the
  // ring 50ms (was 30), no air (was 0.2), quieter (0.01, was 0.016), no rise in a quick run (its run 2, was 4)
  sheen: { pitch: 1200, ring: 0.05, air: 0, level: 0.01, rise: false, run: 2 },
  // A press: a shuffle, a few grains of paper-like noise a breath apart, no tone under it; the level a step on the
  // ratio over Noah's 0.1; its color 2700 to 2050, a little darker (Noah's settings, saved Dec 9)
  press: { level: 0.125, grains: 2, gap: 0.05, color: 2050 },
  // A case study's card or a lab piece pressed: a gentle swoosh, air rising past, short; a touch quieter (0.037 to
  // 0.033) and rising less far (3360 to 2040Hz), Noah's settings, saved Dec 9
  card: { level: 0.033, low: 860, high: 2040, length: 0.23 },
  // Each piece of work cutting in, in the opening: a click. The last click, a bundle of `count` (Noah, Dec 10, evening:
  // "4th trigger should have more clicks nested together, as the rest appear"; then, of a click for every piece: "now
  // it sounds super cluttered - we had a version where it was just a few clicks for the 4th trigger, but it sold the
  // effect really well. Could we try a bundle of 3-4?"), set where the pieces come in, each after the first `nested` of
  // the click's level. Proposals; the sound workshop's sliders move them
  piece: { click: 0.115, nested: 0.7, count: 4 },
  // The name coming together: air, swelling as the words rush in and gone as they meet
  whoosh: { level: 0.026, low: 330, high: 1060 },
};

// The mute: on unless the visitor turned it off
export const readSound = () => {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
};

export const setSound = (on: boolean) => {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {}
  window.dispatchEvent(new Event(SOUND_EVENT));
};

export const subscribeSound = (callback: () => void) => {
  window.addEventListener(SOUND_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(SOUND_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
};

// The site (World.tsx sets data-sound on each page of it, never on the desk or in a frame)
const inWorld = () => "sound" in document.documentElement.dataset;

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let hiss: AudioBuffer | null = null;
let air: AudioBuffer | null = null; // two seconds of noise, for the clicks and the whoosh

// Where a sound is made: the speakers, or a recording made ahead of time (record, below)
type Into = { ctx: BaseAudioContext; out: AudioNode };
const live = (): Into | null => (ctx && out ? { ctx, out } : null);

// Noise, `seconds` long; made without the sound awake, so a recording can be made before the first press
function noise(seconds: number, rate: number) {
  const buffer = new AudioBuffer({ length: Math.ceil(rate * seconds), sampleRate: rate });
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}
const airOf = (rate: number) => (air ??= noise(2, rate));

// A ceiling on everything the site plays: a sound passes untouched up to `knee`, and anything that stacks past it is
// rounded off before `top` (Noah, Dec 11, of the opening and the lab: "other times it just kind of jumbles together
// into like an ear-splitting snap"). One sound, the loudest a press or a click, peaks well under the knee (proposals)
const CEILING = { knee: 0.3, top: 0.4 };
function ceiling() {
  const { knee, top } = CEILING;
  const room = top - knee;
  const curve = new Float32Array(1025);
  for (let i = 0; i < curve.length; i++) {
    const x = (i / (curve.length - 1)) * 2 - 1;
    const a = Math.abs(x);
    curve[i] = Math.sign(x) * (a <= knee ? a : knee + room * Math.tanh((a - knee) / room));
  }
  return curve;
}

// Wakes the sound. Browsers let it start from a click or a key; as a page loads it's tried too, which a browser allows
// once the visitor has pressed something on the site in that tab (Chrome and Dia carry it across a reload), so the
// opening is heard then. Otherwise it waits, quiet, for the first press.
export function wake() {
  if (!ctx) {
    const Context =
      window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return;
    ctx = new Context();
    out = ctx.createGain();
    const cap = ctx.createWaveShaper();
    cap.curve = ceiling();
    out.connect(cap).connect(ctx.destination);
    // A short stretch of noise, for the edge of a press
    hiss = noise(0.02, ctx.sampleRate);
    airOf(ctx.sampleRate);
  }
  if (ctx.state !== "running") ctx.resume().catch(() => undefined); // held back, or (Safari on a phone) interrupted
}

// The browser is holding the sound back, as it does until a visitor's first press
export const asleep = () => ctx?.state !== "running";

// Resolves once a recording would be heard from its very first moment: the speakers going (ticking, below). They can take
// a while to wake, longest on Bluetooth, and the opening started without them, its first clicks lost
// (Noah, Dec 15: "let's make sure it works the entire time through"). Where the browser holds the sound back there's
// nothing to wait for, which shows within HELD_MS; and never longer than `most`
const HELD_MS = 150; // a proposal: --dur-fast; where sound is allowed it's running well within it
export function whenAwake(most: number) {
  return new Promise<void>((resolve) => {
    const from = performance.now();
    const look = () => {
      const t = performance.now() - from;
      if (ticking() || t >= most || (t >= HELD_MS && asleep())) resolve();
      else requestAnimationFrame(look);
    };
    look();
  });
}

// Resolves once the page is being looked at. A tab opened in the background, or a page the browser readies before it's
// asked for, would otherwise play its opening to no one
export function whenSeen() {
  return new Promise<void>((resolve) => {
    const look = () => {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", look);
      resolve();
    };
    document.addEventListener("visibilitychange", look);
    look();
  });
}

// Whether the sound's clock is moving. A browser can call its sound running before its clock has started: Chromium
// (Dia, Chrome) says "running" at once, and the clock waits on the speakers, longer when they're asleep or on
// Bluetooth. Whatever is asked for meanwhile is set for that one stopped moment, and it all plays at once when the
// clock starts: the opening's clicks, a beat apart, as one snap (Dec 11). So the clicks wait for the clock to move:
// the speakers have played something within the last moment (the browser says when; before they start, never)
function ticking() {
  if (!ctx || ctx.state !== "running" || ctx.currentTime <= 0) return false;
  if (typeof ctx.getOutputTimestamp !== "function") return true;
  const { performanceTime = 0 } = ctx.getOutputTimestamp();
  return performanceTime > 0 && Math.abs(performance.now() - performanceTime) < 200;
}

// One tone: a quick rise, then a fall to nothing; the pitch can bend on the way
function tone(freq: number, gain: number, attack: number, decay: number, { at = 0, bend = 0, overtone = 0 } = {}) {
  if (!ctx || !out) return;
  const t = ctx.currentTime + at;
  const end = t + attack + decay;
  const voices: [number, number][] = [[freq, gain]];
  if (overtone) voices.push([freq * 2, gain * overtone]);
  voices.forEach(([f, g], i) => {
    const osc = ctx!.createOscillator();
    const env = ctx!.createGain();
    osc.frequency.setValueAtTime(f, t);
    if (bend) osc.frequency.exponentialRampToValueAtTime(f * bend, t + Math.min(decay, 0.05));
    env.gain.value = 0; // silent until it starts (breath, below, says why)
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(g, t + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, i ? t + attack + decay / 3 : end); // the overtone fades first
    osc.connect(env).connect(out!);
    osc.start(t);
    osc.stop(end + 0.02);
  });
}

// A hair of difference each time, so a run of ticks sounds touched, not printed
const near = (f: number) => f * (1 + (Math.random() - 0.5) * 0.03);

// A press's shuffle: grains of noise, each a little different in color and a little quieter, a breath apart
function shuffle(options: Partial<typeof TUNE.press> = {}) {
  const { level, grains, gap, color } = { ...TUNE.press, ...options };
  for (let i = 0; i < grains; i++) {
    const at = i * gap * (0.8 + Math.random() * 0.4);
    breath(level * (1 - i * 0.18), 0.012, { at, from: near(color * (1 - i * 0.12)), q: 1.4, peak: 0.15, buffer: air });
  }
}

export function cue(name: Cue) {
  if (!ctx || !inWorld() || !readSound()) return;
  if (name === "hover" && !ticking()) return; // hovers don't wake it, or queue up behind it
  switch (name) {
    case "hover":
      return sheen();
    case "press":
    case "on": // just the press, for now
    case "off":
      return shuffle();
    case "card":
      return swoosh();
  }
}

// The opening's and the workshop's sounds play wherever they're asked for, once the sound is awake, its clock moving,
// and on
const ready = () => !!ctx && !!out && ticking() && readSound();

// Noise through a filter, shaped by an envelope; the filter can sweep. Into the speakers, or into a recording
type Breath = { at?: number; type?: BiquadFilterType; from?: number; to?: number; q?: number; peak?: number; buffer?: AudioBuffer | null };
function breath(gain: number, length: number, options: Breath = {}, into: Into | null = live()) {
  const { at = 0, type = "bandpass", from = 1000, q = 1, peak = 0.5, buffer = hiss } = options;
  const to = options.to ?? from;
  if (!into || !buffer) return;
  const { ctx, out } = into;
  const t = ctx.currentTime + at;
  const src = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const env = ctx.createGain();
  src.buffer = buffer;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(from, t);
  if (to !== from) filter.frequency.exponentialRampToValueAtTime(to, t + length * peak);
  // Silent until it starts. A gain is full (1) until told otherwise, and the noise could start a sample or two before
  // the envelope took hold: about one click in thirteen came through at nearly full volume, a sharp snap, in Chromium
  // and WebKit alike (measured Dec 11; Noah, Dec 11: "other times it just kind of jumbles together into like an
  // ear-splitting snap"). Starting at 0, the loudest of 400 was a sixth of that
  env.gain.value = 0;
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(gain, t + Math.max(0.001, length * peak));
  env.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filter).connect(env).connect(out);
  src.start(t, Math.random() * Math.max(0, buffer.duration - length));
  src.stop(t + length + 0.02);
}

// A quick run of hovers climbs, a step at a time, and settles back after a pause (TUNE.sheen.rise)
let run = 0;
let runAt = 0;

// The hover's sheen. Every one is its own voice, so moving fast between things stacks them
export function sheen(options: Partial<typeof TUNE.sheen> = {}) {
  if (!ready()) return;
  const { pitch, ring, air: hush, level, rise, run: steps } = { ...TUNE.sheen, ...options };
  const now = performance.now();
  run = now - runAt < 260 ? Math.min(run + 1, steps) : 0;
  runAt = now;
  const f = near(pitch * (rise ? RATIO ** (run / 4) : 1)); // a third over four steps
  breath(level * 0.6, 0.006, { type: "highpass", from: 3000 }); // the edge
  tone(f, level, 0.001, ring, { bend: 0.985 }); // the ring, settling a hair flat
  tone(f * 2.76, level * 0.35, 0.001, ring * 0.5); // its metal: a partial off the harmonics
  if (hush) breath(level * hush * 0.5, ring * 0.7, { from: 9000, q: 6, peak: 0.05 }); // the air
}

// A click: a few milliseconds of noise, high-passed, a hair different each time; `at` seconds from now
function click(level: number, at = 0, into: Into | null = live()) {
  breath(level, 0.004, { type: "highpass", from: near(4000), buffer: airOf(into?.ctx.sampleRate ?? 48000), at }, into);
}

// A piece of work cutting in, in the opening: a click
export function piece(options: Partial<typeof TUNE.piece> = {}) {
  if (!ready()) return;
  click({ ...TUNE.piece, ...options }.click);
}

// A click in a recording: when, in seconds from its start, and how loud
export type Click = { at: number; level: number };

// The opening's last click: a bundle of `count` clicks, on the beat and then spread through the moments in `times` (ms
// from the beat) the pieces come in, evenly by how many have come (so they sit where most land); the first at full
// level, the rest quieter, each a hair different. Until Dec 10 evening's second look it was a click for every piece, a
// dozen in 150ms
export function bundle(times: number[], options: Partial<typeof TUNE.piece> = {}): Click[] {
  const { click: level, nested, count } = { ...TUNE.piece, ...options };
  const all = [0, ...times].sort((a, b) => a - b);
  const n = Math.max(1, Math.round(count));
  const at = Array.from({ length: n }, (_, i) => all[Math.round((i / Math.max(n - 1, 1)) * (all.length - 1))]);
  return [...new Set(at)].map((t, i) => ({
    at: t / 1000,
    level: i === 0 ? level : level * nested * (0.85 + Math.random() * 0.3),
  }));
}

// Clicks, recorded ahead of time into one sound, which then plays as one (Noah, Dec 11: "Can we just re-record these
// quick fragmentations into like its own audio file and just play that instead"). Made in the browser as the page
// loads rather than kept as a file: nothing to download, the clicks land where the pieces do on this screen, and the
// sound workshop's sliders still tune it. It needs no press to make, only to hear
export async function record(clicks: Click[]): Promise<AudioBuffer | null> {
  const Offline =
    window.OfflineAudioContext ??
    (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext }).webkitOfflineAudioContext;
  if (!Offline || !clicks.length) return null;
  const rate = ctx?.sampleRate ?? 48000;
  const length = Math.max(...clicks.map((c) => c.at)) + 0.05; // the last click, and a breath after it
  try {
    const tape = new Offline(1, Math.ceil(rate * length), rate);
    clicks.forEach((c) => click(c.level, c.at, { ctx: tape, out: tape.destination }));
    return await tape.startRendering();
  } catch {
    return null;
  }
}

// Plays a recording with what it goes with: `startedAt` is the moment (performance.now()) its start belongs to. It
// starts once the sound is awake, on, and its clock moving (ticking, above). A few hundredths late, it plays from the
// top; later than that, it starts that far in, so what's heard stays with the pictures and what's gone by is left out.
// Returns a stop
export function playRecording(tape: AudioBuffer, startedAt: number) {
  let src: AudioBufferSourceNode | null = null;
  let frame = 0;
  let done = false;
  const go = () => {
    if (done) return;
    const late = (performance.now() - startedAt) / 1000;
    if (late >= tape.duration) return; // over before the sound could start
    if (!ready() || !ctx || !out) {
      frame = requestAnimationFrame(go);
      return;
    }
    src = ctx.createBufferSource();
    src.buffer = tape;
    src.connect(out);
    src.start(ctx.currentTime, late < 0.05 ? 0 : late);
  };
  go();
  return () => {
    done = true;
    cancelAnimationFrame(frame);
    try {
      src?.stop();
    } catch {}
  };
}

// A bundle on its own, as the lab's pieces and the icons workshop ask for it: recorded, then played as one
export function cluster(times: number[], options: Partial<typeof TUNE.piece> = {}) {
  if (!ctx || !readSound()) return;
  const startedAt = performance.now();
  record(bundle(times, options)).then((tape) => tape && playRecording(tape, startedAt));
}

// A card pressed: a very gentle swoosh, air rising past and gone
export function swoosh(options: Partial<typeof TUNE.card> = {}) {
  if (!ctx || !out) return;
  const { level, low, high, length } = { ...TUNE.card, ...options };
  breath(level, length, { from: low, to: high, q: 0.8, peak: 0.35, buffer: air });
}

// The name coming together: air, its color rising as the words close in, loudest at `peak` of the way, gone as they
// meet; `length` in seconds
export function whoosh(length: number, peak = 0.7, options: Partial<typeof TUNE.whoosh> = {}) {
  if (!ready()) return;
  const { level, low, high } = { ...TUNE.whoosh, ...options };
  breath(level, length, { from: low, to: high, q: 0.7, peak, buffer: air });
  breath(level * 0.5, length, { type: "lowpass", from: low * 0.6, to: low * 1.5, q: 0.5, peak, buffer: air }); // its body
}

// The workshop's other sounds, as the site has them, without the modules world
export function play(name: "tick" | "press" | "card") {
  if (!ready()) return;
  if (name === "tick") return tone(near(HOVER), LEVEL.hover, 0.001, 0.03);
  if (name === "card") return swoosh();
  shuffle();
}

let tapper: HTMLLabelElement | null = null;

// A phone's tap, from a click (both ways need one)
export function tap() {
  if (!inWorld() || !readSound()) return;
  if (typeof navigator.vibrate === "function") {
    navigator.vibrate(TAP_MS);
    return;
  }
  if (!tapper) {
    tapper = document.createElement("label");
    tapper.setAttribute("aria-hidden", "true");
    tapper.style.cssText =
      "position:fixed;top:0;left:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none";
    const flip = document.createElement("input");
    flip.type = "checkbox";
    flip.setAttribute("switch", "");
    flip.tabIndex = -1;
    tapper.append(flip);
    // Its click stays here, so nothing else on the page hears it
    tapper.addEventListener("click", (event) => event.stopPropagation());
    document.body.append(tapper);
  }
  tapper.click();
}
