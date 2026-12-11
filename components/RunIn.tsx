"use client";

import { useLayoutEffect, useRef } from "react";
import styles from "./CaseStudy.module.css";

// The section's name run into its headline, in the lighter gray, with a pause between them read aloud and only the color
// between them seen (DESIGN.md: within a line, only color tells one part from another). Every section's and Impact's.
//
// No orphan after it (Noah, Dec 10: "whenever there are orphans after the section text, lets just move it to the next line
// donw"): when only one word of the headline would sit on the label's line ("The ones who look Juniors"), a line break
// after the label turns on, so the label ends its line and the headline starts whole on the next. Measured in the browser,
// since it depends on the width, and again whenever the headline's width changes or the fonts arrive.
export function RunIn({ label }: { label: string }) {
  const labelRef = useRef<HTMLSpanElement>(null);
  const breakRef = useRef<HTMLBRElement>(null);

  useLayoutEffect(() => {
    const name = labelRef.current;
    const br = breakRef.current;
    const headline = name?.parentElement;
    if (!name || !br || !headline) return;

    const fit = () => {
      br.removeAttribute("data-on");
      const rects = name.getClientRects();
      if (!rects.length) return;
      const line = rects[rects.length - 1];
      // the headline's words, in order, after the label
      const walker = document.createTreeWalker(headline, NodeFilter.SHOW_TEXT);
      let onLine = 0;
      let words = 0;
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!(br.compareDocumentPosition(node) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
        if (node.parentElement?.closest(".visually-hidden")) continue;
        for (const m of (node.textContent ?? "").matchAll(/\S+/g)) {
          words++;
          if (words > onLine + 1) continue; // past the label's line already; only counting now
          const range = document.createRange();
          range.setStart(node, m.index);
          range.setEnd(node, m.index + m[0].length);
          const r = range.getClientRects()[0];
          // on the label's line if its middle is: a glyph's box reaches a little into the next line at this line height
          if (r && (r.top + r.bottom) / 2 > line.top && (r.top + r.bottom) / 2 < line.bottom) onLine++;
        }
      }
      if (onLine === 1 && words > 1) br.setAttribute("data-on", "");
    };

    let width = -1;
    const observer = new ResizeObserver(() => {
      const w = headline.clientWidth;
      if (w === width) return; // the break changes the height, never the width
      width = w;
      fit();
    });
    observer.observe(headline);
    document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [label]);

  return (
    <>
      <span ref={labelRef} className={styles.runIn}>
        {label}
      </span>
      <span className="visually-hidden">: </span>{" "}
      <br ref={breakRef} className={styles.runInBreak} aria-hidden="true" />
    </>
  );
}
