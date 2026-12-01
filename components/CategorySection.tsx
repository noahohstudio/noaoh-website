import type { Category, Project } from "@/content/projects";
import { piecesOf } from "@/content/projects";
import { StorySection, type Notes, type Tone, type Words } from "./StorySection";

// One core category (Noah, Nov 28; content/projects.ts, Category): a group in the rail, never a cut on the page. Every
// piece in it shows in full, as it always has: its chapter header, its visuals, its headline, paragraph and Read more
// (Noah, Nov 29: "I want to minimize how many sections there are in the left rail, yes, but i want to keep all the pretty
// visuals and powerful reasoning in the writing and read more"). The first piece carries the category's id, so the rail
// lands on the category's start and stays on it while its other pieces go by. A day's version showed the pieces one at a
// time on a stage and folded their writing into Read more (PieceStage.tsx, kept, unused).
// words and the piece's number (its place among every category's pieces, as the page draws them) are for trying other
// ways to block out the words (StorySection.tsx)
export function CategorySection({ project, category, words, tone, notes }: { project: Project; category: Category; words?: Words; tone?: Tone; notes?: Notes }) {
  const pieces = piecesOf(project, category);
  const order = (project.categories ?? []).flatMap((c) => c.pieces);
  return (
    <>
      {pieces.map((piece, i) => (
        <StorySection key={piece.id} section={i === 0 ? { ...piece, id: category.id } : piece} words={words} n={order.indexOf(piece.id) + 1} tone={tone} notes={notes} />
      ))}
    </>
  );
}
