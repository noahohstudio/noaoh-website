import type { CSSProperties } from "react";
import { editable } from "./editLine";
import type { Section } from "@/content/projects";
import { Media } from "./Media";
import { ReadMore } from "./ReadMore";
import { InteractiveMark } from "./InteractiveMark";
import { ZineBook } from "./boomloom/ZineBook";
import { GlyphViewer } from "./boomloom/GlyphViewer";
import { BeforeBoard } from "./boomloom/BeforeBoard";
import { DeckStage } from "./palette/DeckStage";
import { SpecimenCards } from "./palette/SpecimenCards";
import { TurnDot } from "./TurnDot";
import { RowControls } from "./RowControls";
import { StepStage } from "./StepStage";
import styles from "./CaseStudy.module.css";

// A caption's role ("Before:", "After:") is set in black, the rest in gray.
function Caption({ text }: { text: string }) {
  const [, role, rest] = text.match(/^([^:\s][^:]*:)\s*(.*)$/) ?? [];
  return (
    <figcaption>
      {role ? (
        <>
          <span className={styles.role}>{role}</span> {rest}
        </>
      ) : (
        text
      )}
    </figcaption>
  );
}

// Each point the page makes is one piece, in one order (Noah, Oct 26): its visual first (a loop, an interactive, the
// mockups), then its small header and the headline under it, then its paragraph, then Read more. Nothing stands
// alone: no Read more, picture or header without the rest of its piece. A grouping of mockups is one visual, with the
// text that goes with each underneath it. A change of topic opens with a chapter header, above the visual.
// The paragraph tells the piece from the start, as Rachel's do; Read more keeps the specifics, as Roy's do.
const ratio = (media: { ratio?: string }) => {
  const [w, h] = (media.ratio ?? "4 / 3").split("/").map(Number);
  return w / h;
};

// A piece's visuals alone: its interactive, its pictures, its tile with notes, its options, its flow. A section shows them
// above its words; a category (CategorySection.tsx) shows each of its pieces' visuals in turn on one stage.
export function SectionVisuals({ section }: { section: Section }) {
  const { media = [], explorations = [], steps = [], interactive, beside } = section;
  // An odd number of pictures leads with a wide one, and any picture can ask for a whole row
  const wide = (i: number) => !section.row && (Boolean(media[i].wide) || (i === 0 && media.length % 2 === 1));
  // A row of loops that take turns plays as one, so it has one pause and replay for the row
  const together = Boolean(section.turns) && steps.every((step) => step.media.video || step.media.mov);
  return (
    <>
      {interactive && (
        <figure className={`${styles.figure} ${styles.interactive}`}>
          {interactive.kind === "zine" ? (
            <ZineBook spreads={interactive.spreads} />
          ) : interactive.kind === "glyphs" ? (
            <GlyphViewer font={interactive.font} construction={interactive.construction} />
          ) : interactive.kind === "deck" ? (
            <DeckStage slides={interactive.slides} widths={interactive.widths} label={interactive.label} />
          ) : interactive.kind === "specimens" ? (
            <SpecimenCards cards={interactive.cards} widths={interactive.widths} />
          ) : interactive.kind === "board" ? (
            <BeforeBoard pieces={interactive.pieces} />
          ) : null}
        </figure>
      )}

      {media.length > 0 && (
        <div className={styles.grid} data-row={section.row || undefined}>
          {media.map((item, i) => (
            <figure
              key={i}
              className={styles.figure}
              data-wide={wide(i) || undefined}
              style={section.row ? ({ "--share": ratio(item) } as CSSProperties) : undefined}
            >
              <Media media={item} sizes={wide(i) ? "100vw" : "50vw"} />
              {item.caption && <Caption text={item.caption} />}
            </figure>
          ))}
        </div>
      )}

      {beside && (
        <figure className={`${styles.figure} ${styles.beside}`}>
          <Media media={beside.media} sizes="50vw" />
          <figcaption>
            <dl>
              {beside.notes.map((note) => (
                <div key={note.label}>
                  <dt className={styles.role}>{note.label}</dt>
                  <dd>{editable(`${section.label} · Beside · ${note.label}`, note.text)}</dd>
                </div>
              ))}
            </dl>
          </figcaption>
        </figure>
      )}

      {explorations.length > 0 && (
        <div className={styles.options}>
          {explorations.map((option) => (
            <figure key={option.title} className={styles.figure}>
              <Media media={option.media} sizes={`${Math.ceil(100 / explorations.length)}vw`} />
              {/* Only its name; what it says is in Read more (captionNotes, below) */}
              <figcaption>
                <span className={styles.role}>{option.title}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {steps.length > 0 && section.stepsAs === "stage" && <StepStage steps={steps} dot={section.dot} />}

      {steps.length > 0 && section.stepsAs !== "stage" && (
        <ol
          className={section.stepsAs === "grid" ? `${styles.steps} ${styles.stepsGrid}` : styles.steps}
          data-portrait={ratio(steps[0].media) < 1 || undefined}
          style={{ "--count": steps.length, "--tall": 1 / ratio(steps[0].media) } as CSSProperties}
        >
          {steps.map((step) => (
            <li key={step.title}>
              <figure className={styles.figure}>
                <Media media={step.media} sizes={section.stepsAs === "grid" ? "50vw" : `${Math.ceil(100 / steps.length)}vw`} controls={!together} />
                {/* Only its name; what it says is in Read more (captionNotes, below) */}
                <figcaption>
                  <span className={styles.role}>{step.title}</span>
                </figcaption>
              </figure>
            </li>
          ))}
          {section.turns && <TurnDot {...section.turns} />}
          {together && <RowControls />}
        </ol>
      )}

    </>
  );
}

// Under a row of screens or options only their names show, and what each says goes into the section's Read more, first,
// in the row's order (Noah, Nov 30: "every caption underneathe multi screen views should just be nested in read more,
// with the simple header caption being the only thing present, making it less text-heavy for casual viewers"). The words
// stay where they're written (a step's body, an option's verdict), so the Copy page still finds them under the same
// names. A note of the same name already in Read more takes the caption's words first.
type Note = { label: string; text: string; line: string };
export function captionNotes(section: Section): Note[] {
  const caps: Note[] = [
    ...(section.steps ?? []).flatMap((s) => (s.body ? [{ label: s.title, text: s.body, line: `${section.label} · ${s.title}` }] : [])),
    ...(section.explorations ?? []).flatMap((o) => (o.verdict ? [{ label: o.title, text: o.verdict, line: `${section.label} · ${o.title}` }] : [])),
  ];
  const notes: Note[] = (section.more ?? []).map((n) => ({ ...n, line: `${section.label} · Read more · ${n.label}` }));
  const merged = notes.map((n) => {
    const cap = caps.find((c) => c.label === n.label);
    return cap ? { ...n, text: `${cap.text} ${n.text}` } : n;
  });
  return [...caps.filter((c) => !notes.some((n) => n.label === c.label)), ...merged];
}

export const hasVisuals = (section: Section) =>
  Boolean(section.interactive || section.media?.length || section.beside || section.explorations?.length || section.steps?.length);

// Ways to block out a section's words, tried on the desk before any goes on the pages (Noah, Nov 29: "It resembles
// rachel's format so closely, so much so that it doesn't feel completely mine. can we navigate this?"): A, split, the
// headline left and the paragraph right, across the visual's width; B, margin, a numbered label hung in the margin level
// with the headline; C, ruled, flush with the visual's left edge under a numbered rule. Without one, today's stack.
// Round 2 (Noah, Nov 30: "not loving any. Split maybe less dislike ... Maybe the category for the read more stays on the
// left"): D, E and F are Split with Read more's notes in its two columns too, each category on the left, its words on the
// right; D keeps today's toggle over the paragraph, E rules the whole width, F is quiet, with no rules at all.
// Round 3 (Noah, Nov 30: "for now, liking E. But can we explore different formats entirely too? A few more"): G,
// columns, the label, headline and paragraph side by side in three; H, axis, the words hung either side of the page's
// middle, where the chapter headers center; I, beside, the words in a column beside the visual, staying in view while it
// goes by; J, run-in, the label leading the headline in gray, on its line.
export type Words = "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j";
export const WORDS: Words[] = ["a", "b", "c", "d", "e", "f", "g", "h", "i", "j"];
// J's next pass (Noah, Nov 30: "I really like J with the run-in. I think there has to be a little bit more distinction
// with the color though for the section ... Maybe a little, you know, lighter"): the run-in label in one of the lighter
// grays the site already sets text in, A, B or C (CaseStudy.module.css, "J's run-in, lighter"). Without one, --muted.
// B, 30%, was picked the same day ("30% looks good"), so it's J's own now; A and C stay to compare.
export type Tone = "a" | "b" | "c";
export const TONES: Tone[] = ["a", "b", "c"];
// J's Read more with each note's category set as the run-in label is, at the headline's size and in its gray (Noah, Nov
// 30: "it might be really cool if the left section of, say, First Idea, The Test, My Call are all the same text size and
// text style as, you know, the vote or whatever section title the topmost is"), or at the paragraph's size ("body").
export type Notes = "title" | "body";

// J is how every case study's words sit, its categories set as the label (Noah, Nov 30, of the two: "As the label").
// The other letters stay for the record, on the local server only (?words=a to i).
export const DEFAULT_WORDS: Words = "j";

// The section's name run into its headline, in the lighter gray, with a pause between them read aloud and only the color
// between them seen (DESIGN.md: within a line, only color tells one part from another). Impact's too (page.tsx)
export function RunIn({ label }: { label: string }) {
  return (
    <>
      <span className={styles.runIn}>{label}</span>
      <span className="visually-hidden">: </span>{" "}
    </>
  );
}

export function StorySection({
  section,
  words = DEFAULT_WORDS,
  n,
  tone,
  notes = "title",
}: {
  section: Section;
  words?: Words;
  n?: number;
  tone?: Tone;
  notes?: Notes;
}) {
  const { interactive } = section;
  const more = captionNotes(section);
  const visual = hasVisuals(section);
  const number = (words === "b" || words === "c") && n !== undefined ? String(n) : null; // no leading zeros, as the rules have it (Noah, Oct 26)
  const runIn = words === "j";
  const lead = runIn ? <RunIn label={section.label} /> : null;

  return (
    <section id={section.id} data-chapter={section.chapter ? "" : undefined} data-words={words} data-tone={tone} data-notes={runIn ? notes : undefined}>
      {section.chapter && <p className={styles.chapter} data-text="statement">{editable(`${section.label} · Chapter header`, section.chapter)}</p>}

      {/* I: the visuals in one column, so the words can stand beside all of them */}
      {words === "i" && visual ? (
        <div className={styles.besideVisuals}>
          <SectionVisuals section={section} />
        </div>
      ) : (
        <SectionVisuals section={section} />
      )}

      <div className={styles.words} data-after={visual || undefined}>
        {/* J: the label runs into the headline, in gray, so it isn't a line of its own */}
        {!runIn && (
          <p className={styles.label} data-text="small">
            {number && <span className={styles.labelNumber}>{number}</span>}
            {section.label}
          </p>
        )}
        {interactive ? (
          <div className={styles.headRow}>
            <h2 className={styles.headline} data-text="title">{lead}{editable(`${section.label} · Headline`, section.headline)}</h2>
            <InteractiveMark how={interactive.how} />
          </div>
        ) : (
          <h2 className={styles.headline} data-text="title">{lead}{editable(`${section.label} · Headline`, section.headline)}</h2>
        )}

        {section.body && <p className={styles.text} data-text="body">{editable(`${section.label} · Paragraph`, section.body)}</p>}

        {more && more.length > 0 && (
          <ReadMore>
            <dl>
              {more.map((note) => (
                <div key={note.label}>
                  <dt data-text={runIn && notes === "title" ? "title" : undefined}>{note.label}</dt>
                  <dd>{editable(note.line, note.text)}</dd>
                </div>
              ))}
            </dl>
          </ReadMore>
        )}
      </div>
    </section>
  );
}
