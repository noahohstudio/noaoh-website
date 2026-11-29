import type { Category, Note, Project } from "@/content/projects";
import { marked } from "./marked";
import { leadOf, piecesOf } from "@/content/projects";
import { ReadMore } from "./ReadMore";
import { PieceStage } from "./PieceStage";
import { SectionVisuals } from "./StorySection";
import styles from "./CaseStudy.module.css";

// One core category (Noah, Nov 28; content/projects.ts, Category): its chapter header, its pieces on one stage, each named
// with its own headline as its one line (the lead's headline is the category's, so the lead goes without), then the
// category's name, the lead's headline and paragraph, and Read more with everything else: each other piece's paragraph
// under its name, then every piece's specifics, named by piece.
export function CategorySection({ project, category }: { project: Project; category: Category }) {
  const pieces = piecesOf(project, category);
  const lead = leadOf(project, category) ?? pieces[0];
  if (!lead) return null;
  const chapter = pieces.find((p) => p.chapter)?.chapter;
  const notes: Note[] = [
    ...(lead.more ?? []),
    ...pieces
      .filter((p) => p.id !== lead.id)
      .flatMap((p) => [
        ...(p.body ? [{ label: p.label, text: p.body }] : []),
        ...(p.more ?? []).map((n) => ({ label: `${p.label} · ${n.label}`, text: n.text })),
      ]),
  ];

  return (
    <section id={category.id} data-chapter={chapter ? "" : undefined}>
      {chapter && <p className={styles.chapter} data-text="statement">{marked(chapter)}</p>}

      <PieceStage
        pieces={pieces.map((p) => ({
          name: p.label,
          line: p.id === lead.id ? undefined : p.headline,
          how: p.interactive?.how,
        }))}
      >
        {pieces.map((p) => (
          <div key={p.id} className={styles.pieceVisual}>
            <SectionVisuals section={p} />
          </div>
        ))}
      </PieceStage>

      <div className={styles.words} data-after="">
        <p className={styles.label} data-text="small">{category.name}</p>
        <h2 className={styles.headline} data-text="title">{marked(lead.headline)}</h2>
        {lead.body && <p className={styles.text} data-text="body">{marked(lead.body)}</p>}
        {notes.length > 0 && (
          <ReadMore>
            <dl>
              {notes.map((note) => (
                <div key={note.label}>
                  <dt>{note.label}</dt>
                  <dd>{marked(note.text)}</dd>
                </div>
              ))}
            </dl>
          </ReadMore>
        )}
      </div>
    </section>
  );
}
