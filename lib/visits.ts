/*
  How many people have stopped by, as the footer asks for it (app/api/visits/route.ts). A browser is counted on its
  first visit, and keeps that number; every other visit only reads the count. Moved here from Count.tsx on Dec 7, when
  the ball pit became the site's footer, so the pit counts visits exactly as today's footer did.
*/

export const MINE = "noaoh:visitor"; // this browser's number, from its first visit
export const SEEN = "noaoh:seen"; // the count it saw last time (today's footer catches up from it)

export type Visits = { total: number; mine: number | null };

// Storage can be off, in private windows; then nothing is remembered or counted
export function recall(key: string) {
  try {
    const n = Number(localStorage.getItem(key));
    return n > 0 ? n : null;
  } catch {
    return null;
  }
}

export function remember(key: string, n: number) {
  try {
    localStorage.setItem(key, String(n));
    return true;
  } catch {
    return false;
  }
}

// Once per page load, however many times a footer mounts
let visit: Promise<Visits | null> | null = null;
export function arrive() {
  visit ??= (async () => {
    const known = recall(MINE);
    const fresh = !known && remember(MINE, 0); // only count a browser that can remember it was counted
    const res = await fetch("/api/visits", { method: fresh ? "POST" : "GET", cache: "no-store" });
    if (!res.ok) return null;
    const { visits } = (await res.json()) as { visits?: number };
    if (typeof visits !== "number") return null;
    if (fresh) remember(MINE, visits);
    return { total: visits, mine: known ?? (fresh ? visits : null) };
  })().catch(() => null);
  return visit;
}
