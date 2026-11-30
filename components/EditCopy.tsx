"use client";

import { useEffect, useState } from "react";
import styles from "./Placeholder.module.css";

// Edit copy, on a case study on the local server only (Noah, Nov 29): a small glass switch at the bottom left. On, every
// line takes a click to rewrite it (Editable.tsx), with a faint outline under the pointer. ?edit opens the page with it
// on. A production build never draws it.
export function EditCopy() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (new URLSearchParams(location.search).has("edit")) setOn(true);
  }, []);
  useEffect(() => {
    document.documentElement.toggleAttribute("data-edit-copy", on);
    return () => document.documentElement.removeAttribute("data-edit-copy");
  }, [on]);
  return (
    <button type="button" className={styles.toggle} aria-pressed={on} onClick={() => setOn((v) => !v)}>
      {on ? "Editing copy" : "Edit copy"}
    </button>
  );
}
