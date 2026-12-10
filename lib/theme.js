/* Light/dark choice, shared by every page. The reader's choice is kept in the
   reading app's saved data (localStorage "ft-reader-v1" → theme: "light" |
   "dark" | "system"). THEME_JS runs in <head> before the page draws, so the
   Books, Blog, Donate, About and Buy pages open in the same mode as the app. */
export const THEME_KEY = "ft-reader-v1";
export const THEME_JS = 'try{var t=(JSON.parse(localStorage.getItem("ft-reader-v1")||"{}")||{}).theme;if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}';

export function readTheme() {
  try { const t = (JSON.parse(localStorage.getItem(THEME_KEY) || "{}") || {}).theme; return ["light", "dark"].includes(t) ? t : "system"; }
  catch (e) { return "system"; }
}
export function applyTheme(t) {
  const el = document.documentElement;
  if (t === "light" || t === "dark") el.setAttribute("data-theme", t); else el.removeAttribute("data-theme");
}
/* Save just the theme, keeping the rest of the reader's data as it is. */
export function writeTheme(t) {
  try {
    const raw = JSON.parse(localStorage.getItem(THEME_KEY) || "{}") || {};
    localStorage.setItem(THEME_KEY, JSON.stringify({ ...raw, theme: t }));
  } catch (e) {}
  applyTheme(t);
}
export const isDarkNow = t => t === "dark" || (t !== "light" && typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
