"use client";

import { useState } from "react";
import styles from "./Placeholder.module.css";

// A line still to write, marked on the page in pastel red on the local server only (Noah, Nov 28: "mark placeholders, for
// me to edit them"; the same red as the drafts in the Google Docs). Click it to write the line: it saves as a desk note on
// that placeholder, for a session to put on the page, and shows what you wrote, still marked, until then.
export function Placeholder({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    if (!value.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const slug = location.pathname.split("/").filter(Boolean).pop() ?? "site";
      const res = await fetch("/api/desk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          collection: "feedback",
          entry: { kind: "Polish", text: value.trim(), line: `${slug} · Placeholder · ${text}`, priority: 4.5 },
        }),
      });
      if (!res.ok) throw new Error("It didn't save.");
      setSaved(value.trim());
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "It didn't save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className={styles.wrap}>
      <mark
        className={styles.mark}
        data-saved={saved ? "" : undefined}
        role="button"
        tabIndex={0}
        title={saved ? `Yours, waiting to go on the page. It was: ${text}` : "A line still to write: click to write it"}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setOpen((o) => !o);
          }
        }}
      >
        {saved ?? text}
      </mark>
      {open && (
        <span className={styles.pop} data-text="small">
          <span className={styles.was}>{text}</span>
          <textarea
            autoFocus
            rows={2}
            value={value}
            placeholder="Your line"
            onChange={(event) => setValue(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                save();
              }
              if (event.key === "Escape") setOpen(false);
            }}
          />
          <span className={styles.foot}>
            <button type="button" onClick={() => setOpen(false)}>
              Cancel
            </button>
            <button type="button" className={styles.save} disabled={!value.trim() || busy} onClick={save}>
              {busy ? "Saving" : "Save"}
            </button>
          </span>
          {error && <span className={styles.was}>{error}</span>}
        </span>
      )}
    </span>
  );
}
