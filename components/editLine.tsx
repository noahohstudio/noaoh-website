import type { ReactNode } from "react";
import { Editable } from "./Editable";
import { marked } from "./marked";

// A line of a case study, as the page draws it: editable in place and its [placeholders] marked on the local server
// (Editable.tsx, marked.tsx), the plain text in a production build. `where` is the line's name on the Copy page.
export function editable(where: string, text: string | undefined): ReactNode {
  if (!text) return text;
  if (process.env.NODE_ENV === "production") return text;
  return (
    <Editable where={where} text={text}>
      {marked(text)}
    </Editable>
  );
}
