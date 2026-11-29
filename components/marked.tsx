import { Fragment, type ReactNode } from "react";
import { Placeholder } from "./Placeholder";

// A line of copy with its [placeholders] marked, on the local server only (Noah, Nov 28: "mark placeholders, for me to
// edit them"). A production build gets the text as it is, so nothing marked can ever reach the live site.
export function marked(text: string | undefined): ReactNode {
  if (!text || process.env.NODE_ENV === "production" || !text.includes("[")) return text;
  return text.split(/(\[[^\]]+\])/).map((part, i) =>
    /^\[[^\]]+\]$/.test(part) ? <Placeholder key={i} text={part} /> : <Fragment key={i}>{part}</Fragment>,
  );
}
