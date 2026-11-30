"use client";

import { useState, type ReactNode } from "react";
import styles from "./Placeholder.module.css";

// A line of a case study, editable where it stands on the local server (Noah, Nov 29: "open the dashboard/edit view for
// the copy within the case study view too"). With Edit copy on (EditCopy.tsx), a click opens the line in a small card of
// the nav's glass, written as it is; Return saves it as a desk note on the same line the Copy page names
// ("kino · The vote · Headline"), so it shows there too, and the page shows what you wrote, tinted, until a session puts
// it in. A placeholder inside keeps its own click (Placeholder.tsx). Drawn through editLine.tsx.
export function Editable({ where, text, children }: { where: string; text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(text);
  const [saved, setSaved] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const save = async () => {
    const next = value.trim();
    if (!next || next === (saved ?? text) || busy) return;
    setBusy(true);
    setError("");
    try {
      const slug = location.pathname.split("/").filter(Boolean).pop() ?? "site";
      const res = await fetch("/api/desk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: "feedback", entry: { kind: "Polish", text: next, line: `${slug} · ${where}`, priority: 4.5 } }),
      });
      if (!res.ok) throw new Error("It didn't save.");
      setSaved(next);
      setOpen(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "It didn't save.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <span
      className={styles.editable}
      data-saved={saved ? "" : undefined}
      title={saved ? `Your edit, waiting to go on the page. It was: ${text}` : undefined}
      onClick={(event) => {
        if (!document.documentElement.hasAttribute("data-edit-copy") || open) return;
        if ((event.target as Element).closest("mark, a, button, textarea, summary")) return;
        event.preventDefault();
        setValue(saved ?? text);
        setOpen(true);
      }}
    >
      {saved ?? children}
      {open && (
        <span className={styles.pop} data-text="small" onClick={(event) => event.stopPropagation()}>
          <span className={styles.was}>{where}</span>
          <textarea
            autoFocus
            rows={Math.min(8, Math.max(2, Math.ceil(text.length / 48)))}
            value={value}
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
            <button type="button" className={styles.save} disabled={busy || !value.trim() || value.trim() === (saved ?? text)} onClick={save}>
              {busy ? "Saving" : "Save"}
            </button>
          </span>
          {error && <span className={styles.was}>{error}</span>}
        </span>
      )}
    </span>
  );
}
