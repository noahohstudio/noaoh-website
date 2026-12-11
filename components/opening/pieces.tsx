/*
  The work the opening flickers through, small, on white, with a slight shadow (Noah, Dec 8: "a phone with a Kino screen
  on it, a MacBook with Palettes dashboard open on it, you know, some of the mockups I built or some of the icons I'm
  building like the Whisper Flow X Stem dictation bar that's purple with like, you know, an equation on top of it ...
  Let's decide on a couple key elements, and they should be completely, you know, on white, like no background, but with
  a very slight shadow"). Each is a cut-out mockup the case studies already use, or, for Wispr × STEM, its two pills
  drawn here in Wispr's own colors, so they're sharp at any size.

  Since Dec 10 the opening grows a grid of all of them (grid.ts, POOL, Palit's Spectrum first: Dec 9, "I think the
  first click could be the palette spectrum view"). Before that it cut through four, in order: the three Noah named, and Palit on two iPhones (Noah, Dec 8: "Include Palit on
  screens too, and for the palit on mac, could we have it on the spectrum view?"). Palit's MacBook shows Spectrum now:
  the deck's shot of it (newer projects/palette/design/deck/shots/app-spectrum.jpg, Palit's window at 2x) put in the
  window of the MacBook picture the case study uses (found-macbook), its traffic lights kept. Kino's laptop is a
  candidate, shown in the sound workshop (/workshop/sound).

  More candidates, gathered for Noah to pick from (Noah, Dec 9: "could we gather more and more little icons of
  projects I've done? ... let's just think of all the icons we can come up with from my work, and then from there we
  can go on forwards"), each cut from the real work, into public/workshop/icons/ (local, the workshop's only):
  - Sonic Eden ("Sonic Eden's wordmark or his button ... or even the VSTs. Those could be icons of their own"), from the
    Dec 8 X post's frames of imsoniceden.com (x-posts/posts/003-sonic-eden/frames-browse): the play button on a tile of
    the site's own gray plastic; the two effects with no tile, the panel and its light alone ("the VSTs could have no
    border, whereas the play button could have one ... just have it be the shape with the lighting still ... blend it
    into the white background of our website"), so the site's gray is lifted to the page's white and the shade kept as
    it fell; the wordmark in the opening's pink, lifted off that gray (frames-opening); the profile picture, the sonic
    coin, round as the platforms show it.
  - Gouache ("the ink splotch or like groups of ink splotches with a pencil line around it"): from the case study's
    stills, lifted off their white or paper: a wash dry in its pencil ring (v2-s6), an agent's group and one family of
    helpers in their rings (v2-s9, the dashboard), two agents' washes crossing (v2-s7).
  - BoomLoom: the interactive zine, a full spread ("it would just be a screenshot of that interactive page ... it shows
    the shadow, it shows the 3-dimensionality, it shows kind of the fold, and it would be a full spread"), four taken
    from the case study's own book (components/boomloom/zine-book.js), straight from its canvas, shadow and all; at rest,
    not turning (Dec 9: "The zine, the page flipping isn't as pretty as I thought it would be ... let's just keep
    everything normal for now"; the turning ones are in case-studies/icons-archive/); and
    abc in BoomLoom Display as its outlines and nodes ("I just want the SVGs that create it, you know, with the nodes
    ... a little bit larger ... a little bit more spaced out too. No fill, absolutely no fill, just the lines ...
    lighter, maybe a little thinner"), drawn from the font file as the glyph viewer models a letter. Only abc: the
    face's capitals are empty in the file.
  - Kino ("the Kino explore screen with an exploded shelf view ... The web view of Kino just being at full screen and
    having the exploration page open with ... an exploded pile out of the 3"): Explore on the web at 1440 by 900, the
    middle pile burst, from the published prototype (noahohstudio.github.io/kino-prototype), with no cursor; on a
    MacBook since Dec 9.

  Then more screens, and fewer of the zine and the paint (Noah, Dec 10: "we need more mockups and we need more screens
  from actual things that I've built, or, you know, little pieces of things that I've built that looked more kind of
  rounded ... mostly focus on coming up with recommendations that are iPhone screens, Mac screens, side-by-side screens,
  things such as that, or even interesting UI we've built ... Currently we have too many [zine] covers, I think, and too
  many gouache-related things"). Each from a case study's own finished visuals, cut from its poster or still:
  - Kino: the four flow phones (taste, rank, match, profile) and the vote, already clear round the phone; the laptop and
    phone side by side; the five finished screens from the lineup (realapp-atoms-r4), bare, at their own corners.
  - Palit: Found moved into the notchless M5 as Spectrum was; the four specimen cards, square as the site shows them;
    Days and the table, each window cut where its shadow ends; Palit in Figma, the deck's screenshot (s063).
  - Wispr × STEM: three MacBooks (the lab report, three apps, Flow's home), their white and shade made clear.
  - Gouache: the terminal card it turns on with. BoomLoom: its mark. RFC: its editor's mark.
  Not Palit's idea video: its two windows are Sip and ColorSlurp, the tools Palit was set against. Three paint pieces
  and three zine spreads are in case-studies/icons-archive/.
  - Sonic Eden ("I think we should bring the background back to the VSTs, just like the button, but give ample
    spacing. Sonic Eden could be slightly bigger and possibly maybe a different color or in between 2 colors a little"):
    each effect on a tile of the site's plastic (its gray, 236), about a quarter of the panel's size of room round it;
    the wordmark solid, from Sonic Eden's own hot pink (--glow, 255 61 143) to the coin's coral (its hue, 10°, at the
    glow's strength). The tileless effects and the one-pink wordmark are archived.
*/

export type Piece = { id: string; work: string; what: string; src?: string };
const ICONS = "/opening/icons"; // public/opening/icons, shipped since Dec 11 (public/workshop/icons until then)

export const PIECES: Piece[] = [
  { id: "kino-phone", work: "Kino", what: "Home on an iPhone", src: "/work/kino/home-iphone-front-1600.webp" },
  // On the notchless 14-inch M5 since Dec 9 (Noah: "it seems to be using the wrong island because that's an outdated one.
  // Like our guidelines say, I want to use the recent M5 14-inch one without an island"): the same screen moved into
  // case-studies/SYSTEM.md's M5 (frame-m5-14.png), the menu bar where the notch was drawn across from the bar either side
  // (only its own blur is there). The menu bar keeps the height it was drawn at. Was spectrum-macbook-1600.webp.
  { id: "palit-mac", work: "Palit", what: "Spectrum on a MacBook", src: "/work/palette/spectrum-macbook-m5-1600.webp" },
  { id: "wispr-bar", work: "Wispr × STEM", what: "The equation over the dictation pill" },
  { id: "palit-phones", work: "Palit", what: "Catching a color, two iPhones", src: "/work/palette/horizon-iphones-1600.webp" },
  { id: "kino-laptop", work: "Kino", what: "Home on a laptop", src: "/work/kino/home-laptop-m5-1600.webp" },
  // On the notchless M5 (Noah, Dec 9: "Kino exploring on the web, that should be on a MacBook"): captured full screen
  // at the 14-inch's own 1512 by 982, so it fills the screen as it is
  { id: "kino-explore", work: "Kino", what: "Explore on a MacBook, a pile burst", src: `${ICONS}/kino-explore-m5.webp` },
  { id: "sonic-eden-button", work: "Sonic Eden", what: "The play button", src: `${ICONS}/sonic-eden-button.webp` },
  { id: "sonic-eden-vst-1", work: "Sonic Eden", what: "An effect, the smaller, on its tile", src: `${ICONS}/sonic-eden-vst-1.webp` },
  { id: "sonic-eden-vst-2", work: "Sonic Eden", what: "An effect, the larger, on its tile", src: `${ICONS}/sonic-eden-vst-2.webp` },
  { id: "sonic-eden-wordmark", work: "Sonic Eden", what: "The wordmark, hot pink to coral", src: `${ICONS}/sonic-eden-wordmark.webp` },
  { id: "sonic-eden-coin", work: "Sonic Eden", what: "The profile picture, the sonic coin", src: `${ICONS}/sonic-eden-coin.webp` },
  { id: "gouache-dry", work: "Gouache", what: "A wash, dry, in its pencil ring", src: `${ICONS}/gouache-dry.webp` },
  { id: "gouache-terminal", work: "Gouache", what: "Turning it on, in the terminal", src: `${ICONS}/gouache-terminal.webp` },
  { id: "boomloom-abc", work: "BoomLoom", what: "abc in BoomLoom Display, its outlines and nodes", src: `${ICONS}/boomloom-abc.svg` },
  // The loom side-on in place of the contents (Noah, Dec 11: "could we have the side view of the loom for the spread
  // instead?"): the zine's "The loom" spread, from the book at rest as the others were, in the contents' place in the
  // order. The contents spread is in case-studies/icons-archive/
  { id: "boomloom-zine-loom", work: "BoomLoom", what: "The zine, The loom, side-on and from above", src: `${ICONS}/boomloom-zine-loom.webp` },
  { id: "boomloom-mark", work: "BoomLoom", what: "The mark", src: `${ICONS}/boomloom-mark.webp` },
  { id: "kino-pair", work: "Kino", what: "Home on a laptop and a phone, side by side", src: `${ICONS}/kino-pair.webp` },
  { id: "kino-taste", work: "Kino", what: "Your taste is starting to show, on an iPhone", src: `${ICONS}/kino-taste.webp` },
  { id: "kino-rank", work: "Kino", what: "Ranking a film, on an iPhone", src: `${ICONS}/kino-rank.webp` },
  { id: "kino-match", work: "Kino", what: "86%, you and Maya, on an iPhone", src: `${ICONS}/kino-match.webp` },
  { id: "kino-profile", work: "Kino", what: "Your top 3, on an iPhone", src: `${ICONS}/kino-profile.webp` },
  { id: "kino-vote", work: "Kino", what: "What are we watching Friday?, on an iPhone", src: `${ICONS}/kino-vote.webp` },
  { id: "kino-whats-next", work: "Kino", what: "What's next, Maya?, the screen", src: `${ICONS}/kino-whats-next.webp` },
  { id: "kino-groups", work: "Kino", what: "Start your first group, the screen", src: `${ICONS}/kino-groups.webp` },
  { id: "kino-film", work: "Kino", what: "A film and your score, the screen", src: `${ICONS}/kino-film.webp` },
  { id: "kino-my-films", work: "Kino", what: "My films, the screen", src: `${ICONS}/kino-my-films.webp` },
  { id: "kino-people", work: "Kino", what: "People, the screen", src: `${ICONS}/kino-people.webp` },
  { id: "palit-found-mac", work: "Palit", what: "Every color is one you found, on a MacBook", src: `${ICONS}/palit-found-mac.webp` },
  { id: "palit-card-hyacinth", work: "Palit", what: "Hyacinth red, its specimen card", src: `${ICONS}/palit-card-hyacinth.webp` },
  { id: "palit-card-prussian", work: "Palit", what: "Prussian blue, its specimen card", src: `${ICONS}/palit-card-prussian.webp` },
  { id: "palit-card-teal", work: "Palit", what: "Teal from Preview, its specimen card", src: `${ICONS}/palit-card-teal.webp` },
  { id: "palit-card-yellow", work: "Palit", what: "Light yellow from Preview, its specimen card", src: `${ICONS}/palit-card-yellow.webp` },
  { id: "palit-days", work: "Palit", what: "Days, the window", src: `${ICONS}/palit-days.webp` },
  { id: "palit-table", work: "Palit", what: "The table, swatches set out by hand", src: `${ICONS}/palit-table.webp` },
  { id: "palit-figma", work: "Palit", what: "In Figma, a palette as variables", src: `${ICONS}/palit-desktop.webp` },
  { id: "wispr-docs", work: "Wispr × STEM", what: "A lab report in Docs, on a MacBook", src: `${ICONS}/wispr-docs.webp` },
  { id: "wispr-apps", work: "Wispr × STEM", what: "Docs, Overleaf and Slack, on a MacBook", src: `${ICONS}/wispr-apps.webp` },
  { id: "wispr-home", work: "Wispr × STEM", what: "Flow's home, on a MacBook", src: `${ICONS}/wispr-home.webp` },
  { id: "rfc-mark", work: "RFC", what: "The editor's mark", src: `${ICONS}/rfc-mark.webp` },
];

// Wispr × STEM as two pieces, one over the other (Noah, Dec 8: "the icon for wispr should be the two separate pills -
// the dictation on the bottom, and the equation bar on the top"; then "consistent with how the equation bar is actually
// shaped ... the equation bar bigger than the dictation bar, make the dictation bar the purple color and slightly
// smaller"): the case study's formula card, and under it Flow's bar, its wave lavender (opening.css). The formula is the
// case study's own, a Carnot engine's efficiency
export function FlowBar() {
  return (
    <span data-flow-pills>
      <span data-equation>
        <span data-formula>
          <i>η</i> = 1 − <span data-frac><span><i>T</i><sub>c</sub></span><span><i>T</i><sub>h</sub></span></span>
        </span>
      </span>
      <span data-wave>
        {Array.from({ length: 11 }, (_, i) => (
          <i key={i} />
        ))}
      </span>
    </span>
  );
}

export function PieceArt({ piece }: { piece: Piece }) {
  if (!piece.src) return <FlowBar />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={piece.src} alt="" draggable={false} decoding="async" />;
}
