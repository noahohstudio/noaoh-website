"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import styles from "./Loader.module.css";

const DONE_MS = 1800; // the loader's whole run (Loader.module.css), then it's gone from the page

// A quick loader as the site opens, in place of the home page's opening (Noah, Oct 29: "can we come up with a quick
// loader that replaces our opening animations? I think that'll just be cleaner. Lets make sure that it only plays when
// first opening the website"): the glass's three circles pop in, one after another, in their triangle, and the screen
// clears to the page, already in place. It's drawn with the page and runs on CSS alone, so there's no flash before it,
// and it plays once per load of the site, never on moving between pages (the layout it lives in stays put). Not on the
// desk, and not with reduced motion.
export function Loader() {
  const pathname = usePathname();
  const [gone, setGone] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setGone(true), DONE_MS);
    return () => window.clearTimeout(timer);
  }, []);

  // Not on the desk, nor on the lander renditions, which open with their own animation of the name (Noah, Dec 7: "a much
  // more astounding opening animation of my name"; /workshop/lander)
  if (gone || pathname.startsWith("/desk") || pathname.startsWith("/workshop/lander") || pathname.startsWith("/workshop/opener") || pathname.startsWith("/workshop/home")) return null;
  return (
    // data-veil: it covers the page as the site opens; the lab waits for it to go before its pieces click in (LabD.tsx)
    <div className={styles.loader} aria-hidden="true" data-veil>
      <span className={styles.mark}>
        <i />
        <i />
        <i />
      </span>
    </div>
  );
}
