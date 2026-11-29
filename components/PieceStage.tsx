"use client";

import { Children, useState, type ReactNode } from "react";
import { marked } from "./marked";
import { InteractiveMark } from "./InteractiveMark";
import styles from "./CaseStudy.module.css";

type Piece = { name: string; line?: string; how?: string };

// A category's pieces on one stage (Noah, Nov 28: "just show multiple things within the core categories"): their names in
// a row, plain text, the one showing in ink; under them that piece's visual at the stage's full width, and its one line.
// Only the piece showing is drawn, so its loops and interactives start fresh each time it's chosen, and the others don't
// play out of sight. A category of one piece shows it with no names.
export function PieceStage({ pieces, children }: { pieces: Piece[]; children: ReactNode }) {
  const [at, setAt] = useState(0);
  const visuals = Children.toArray(children);
  const piece = pieces[at];
  const many = pieces.length > 1;

  return (
    <div className={styles.pieceStage}>
      {many && (
        <div className={styles.pieceNames} role="tablist" aria-label="Pieces">
          {pieces.map((p, i) => (
            <button
              key={p.name}
              type="button"
              role="tab"
              aria-selected={i === at}
              onClick={() => setAt(i)}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") setAt((at + 1) % pieces.length);
                if (event.key === "ArrowLeft") setAt((at - 1 + pieces.length) % pieces.length);
              }}
            >
              {p.name}
            </button>
          ))}
        </div>
      )}
      <div key={at} className={styles.piecePanel} role={many ? "tabpanel" : undefined}>
        {visuals[at]}
      </div>
      {(piece.line || piece.how) && (
        <p className={styles.pieceLine} data-text="small">
          {marked(piece.line)}
          {piece.how && <InteractiveMark how={piece.how} />}
        </p>
      )}
    </div>
  );
}
