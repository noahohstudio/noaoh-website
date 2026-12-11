import { readFileSync } from "node:fs";
import path from "node:path";
import type { Call, Order } from "./grid";
import saved from "./composition.json";

// Noah's calls and order from the icons workshop's checklist (/workshop/icons, saved by /api/icons into
// composition.json), read on the server and handed to the opening (NameIntro.tsx). Never imported into the browser's
// code. The built site carries the file as it was at the push; locally it's read fresh on every page, so a call saved
// in the workshop is in the next page loaded (shipped since Dec 11, Noah: "Yes, bring them to the live site")
export type Saved = { calls: Record<string, Call | undefined>; order: Order };
const shape = (data: { calls?: Record<string, Call | undefined>; order?: unknown }): Saved => ({
  calls: data.calls ?? {},
  order: Array.isArray(data.order) ? (data.order as string[]) : null,
});
export function readComposition(): Saved {
  if (process.env.NODE_ENV !== "production") {
    try {
      return shape(JSON.parse(readFileSync(path.join(process.cwd(), "components/opening/composition.json"), "utf8")));
    } catch {}
  }
  return shape(saved as Parameters<typeof shape>[0]);
}
