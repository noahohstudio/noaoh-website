import type { CSSProperties, ReactNode } from "react";
import type { Project } from "@/content/projects";
import { editable } from "./editLine";
import { ReadMore } from "./ReadMore";
import { FlipText } from "./Flip";
import { RunIn } from "./StorySection";
import styles from "./CaseStudy.module.css";

// A case study's close: Lessons learned, what I owned and contributed to, the brief-to-launch steps, and the last line of
// credit. Today's is one panel (Noah, Oct 25): a small label, the lessons as numbered rules side by side, Owned and
// Contributed a line each, the reasoning and the steps behind Read more, then the credit line in the column.
// Three ways to set it as the sections now are (J; Noah, Nov 30: "we need to problem solve the footer, as its different
// still. How do we reimagine them"), each on J's line, with no small label, Read more's categories set as names are, and
// the steps named in the open with what each says behind Read more, as captions now are ("every caption underneathe
// multi screen views should just be nested in read more"):
//   A, a sheet: each part's name on the left in the lighter gray, at title size, and the part on the right: the rules
//      one under another, numbered, then Owned, Contributed and Brief to launch.
//   B, run in: the close as one more section. "Lessons learned" runs into the rules as its headline; Owned,
//      Contributed and Brief to launch are its paragraph, each name in ink as a caption's role is.
//   C, side by side: today's rules side by side, each with "Lesson 1" run into it; then the rows of A.
// A was picked (Noah, Nov 30: "liking A, lets make the numbering cleaner, lose the dots, and make sure they are aligned
// left/centre for the numbers a little before the captions"), so it's every case study's close; today's panel, B and C
// stay on the local server as ?close=today, b or c.
export type CloseWay = "today" | "a" | "b" | "c";
export const CLOSE_WAYS: CloseWay[] = ["today", "a", "b", "c"];

export function Close({ project, way = "a" }: { project: Project; way?: CloseWay }) {
  const { lessons, credits, footnote } = project;
  const steps = credits?.process ?? [];

  const credit = footnote && (
    <p className={styles.footnote} data-text="small">
      {footnote.map((part, i) =>
        typeof part === "string" ? (
          part
        ) : (
          <a key={i} href={part.href}>
            <FlipText text={part.text} />
          </a>
        ),
      )}
    </p>
  );

  if (way === "today") {
    return (
      <>
        {/* The close, in one panel (Noah, Oct 25): the lessons as short numbered rules, then what I
            owned and contributed to, a line each. The reasoning and the brief-to-launch steps wait
            behind Read more, after Roy's. Its name everywhere (Noah, Nov 29): "reword "what i learned" into
            "Lessons learned" everywhere". */}
        <section id="looking-back">
          <h2 className={styles.label} data-text="small">
            Lessons learned
          </h2>
          <ol className={styles.rules} data-text="title" style={{ "--count": lessons.length } as CSSProperties}>
            {lessons.map((lesson, i) => (
              <li key={lesson.rule}>
                <span className={styles.count}>{i + 1}.</span>
                {editable(`Lessons learned · Rule ${i + 1}`, lesson.rule)}
              </li>
            ))}
          </ol>
          {credits && (
            <dl className={styles.roles}>
              <div>
                <dt>Owned</dt>
                <dd>{editable("Lessons learned · Owned", credits.owned.join(", "))}</dd>
              </div>
              {credits.contributed.length > 0 && (
                <div>
                  <dt>Contributed</dt>
                  <dd>{editable("Lessons learned · Contributed", credits.contributed.join(", "))}</dd>
                </div>
              )}
            </dl>
          )}
          <ReadMore>
            <dl>
              {lessons.map((lesson, i) => (
                <div key={lesson.rule}>
                  <dt>{i + 1}.</dt>
                  <dd>{editable(`Lessons learned · Read more · ${i + 1}.`, lesson.body)}</dd>
                </div>
              ))}
            </dl>
            {steps.length > 0 && (
              <>
                <p className={styles.moreHead}>Brief to launch</p>
                <dl>
                  {steps.map((item) => (
                    <div key={item.step}>
                      <dt>{item.step}</dt>
                      <dd>{item.body}</dd>
                    </div>
                  ))}
                </dl>
              </>
            )}
          </ReadMore>
        </section>
        {credit && <div>{credit}</div>}
      </>
    );
  }

  const owned = credits ? editable("Lessons learned · Owned", credits.owned.join(", ")) : null;
  const contributed = credits?.contributed.length ? editable("Lessons learned · Contributed", credits.contributed.join(", ")) : null;
  const stepNames = steps.map((s) => s.step).join(", ");

  // A row on J's line: its name on the left, as Read more's categories are, and the part on the right
  const row = (name: string, part: ReactNode, text: "title" | "body" = "body") => (
    <div className={styles.closeRow}>
      <p className={styles.closeName} data-text="title">
        {name}
      </p>
      <div data-text={text}>{part}</div>
    </div>
  );

  // What each lesson came from, then what each step was, behind one Read more, set as every section's notes are
  const more = (
    <ReadMore>
      <dl>
        {lessons.map((lesson, i) => (
          <div key={lesson.rule}>
            <dt data-text="title">{way === "c" ? `Lesson ${i + 1}` : lesson.rule}</dt>
            <dd>{editable(`Lessons learned · Read more · ${i + 1}.`, lesson.body)}</dd>
          </div>
        ))}
        {steps.map((item) => (
          <div key={item.step}>
            <dt data-text="title">{item.step}</dt>
            <dd>{item.body}</dd>
          </div>
        ))}
      </dl>
    </ReadMore>
  );

  return (
    <section id="looking-back" data-words="j" data-notes="title" data-close={way}>
      <div className={styles.words}>
        {way === "a" && (
          <>
            {row(
              "Lessons learned",
              <ol className={styles.closeRules}>
                {lessons.map((lesson, i) => (
                  <li key={lesson.rule}>
                    <span className={styles.closeNumber}>{i + 1}</span>
                    <span>{editable(`Lessons learned · Rule ${i + 1}`, lesson.rule)}</span>
                  </li>
                ))}
              </ol>,
              "title",
            )}
            {owned && row("Owned", <p>{owned}</p>)}
            {contributed && row("Contributed", <p>{contributed}</p>)}
            {stepNames && row("Brief to launch", <p>{stepNames}</p>)}
          </>
        )}

        {way === "b" && (
          <>
            <h2 className={styles.headline} data-text="title">
              <RunIn label="Lessons learned" />
              {lessons.map((lesson, i) => (
                <span key={lesson.rule}>
                  <span className={styles.runIn}>{i + 1}.</span> {editable(`Lessons learned · Rule ${i + 1}`, lesson.rule)}{" "}
                </span>
              ))}
            </h2>
            <div className={styles.text} data-text="body">
              {owned && (
                <p>
                  <span className={styles.role}>Owned:</span> {owned}
                </p>
              )}
              {contributed && (
                <p>
                  <span className={styles.role}>Contributed:</span> {contributed}
                </p>
              )}
              {stepNames && (
                <p>
                  <span className={styles.role}>Brief to launch:</span> {stepNames}
                </p>
              )}
            </div>
          </>
        )}

        {way === "c" && (
          <>
            <ol className={styles.closeSide} data-text="title" style={{ "--count": lessons.length } as CSSProperties}>
              {lessons.map((lesson, i) => (
                <li key={lesson.rule}>
                  <RunIn label={`Lesson ${i + 1}`} />
                  {editable(`Lessons learned · Rule ${i + 1}`, lesson.rule)}
                </li>
              ))}
            </ol>
            {owned && row("Owned", <p>{owned}</p>)}
            {contributed && row("Contributed", <p>{contributed}</p>)}
            {stepNames && row("Brief to launch", <p>{stepNames}</p>)}
          </>
        )}

        {more}
        {credit && <div className={styles.closeCredit}>{credit}</div>}
      </div>
    </section>
  );
}
