"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/*
  Every picture on the page, loaded ahead (Noah, Dec 11: "I'm also noticing loading issues with certain cards and
  material - can we have everything pre-loaded, or atleast a png card in place until they load?"). Pictures further down
  a page wait to load until the visitor scrolls near them (loading="lazy", Media.tsx and the rest), so one could still be
  on its way when it came into view. Here, once the page has what's on screen and the browser has a quiet moment, the
  rest of its pictures are asked for too; on a fresh load that's while the opening covers the page. A loop's poster, its
  first frame, loads with the page and stands in until the loop plays. On each page of the site, never on the desk or in
  a frame (World.tsx's data-sound marks the site).
*/
export function Preload() {
  const path = usePathname();

  useEffect(() => {
    if (!("sound" in document.documentElement.dataset)) return;
    const load = () =>
      document.querySelectorAll<HTMLImageElement>('img[loading="lazy"]').forEach((img) => {
        img.loading = "eager";
      });
    // Safari has no quiet-moment callback; a second after the page is up stands in for one
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(load, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const id = window.setTimeout(load, 1000);
    return () => window.clearTimeout(id);
  }, [path]);

  return null;
}
