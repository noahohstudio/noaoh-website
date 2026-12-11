/*
  The home page's view, casual (one card to a row) or library (the cards side by side, two or three to a row), for the
  view toggle (ViewToggle.tsx). Kept on <html> as data-view, set before the page is drawn (World.tsx), and in this
  tab's session storage, so a reload keeps it; changing it tells everyone listening.
*/

export type View = "casual" | "library";
export const VIEW_KEY = "noaoh:view";
const EVENT = "noaoh:view";

export const readView = (): View => {
  const view = document.documentElement.dataset.view;
  return view === "library" || view === "table" ? "library" : "casual"; // Table became Library (Dec 8)
};

export function subscribeView(changed: () => void) {
  window.addEventListener(EVENT, changed);
  return () => window.removeEventListener(EVENT, changed);
}

export function setView(view: View) {
  document.documentElement.dataset.view = view;
  try {
    sessionStorage.setItem(VIEW_KEY, view);
  } catch {
    // Storage can be off; the change still holds for this page
  }
  window.dispatchEvent(new Event(EVENT));
}
