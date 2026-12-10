/* Site content, built from the files in content/ (see scripts/build-content.mjs).
   Edit content in the admin dashboard (/admin) or directly in content/*.json. */
import generated from "./content.generated.json";
import { assemble, whatsappUrl, formatPrice } from "../lib/content";

/* In the single-file preview only, changes made in the demo admin are kept in
   this browser and layered over the built content. The real site never does this. */
export const DEMO_KEY = "ft-admin-demo-v1";
function demoOverlay() {
  if (!process.env.FT_PREVIEW || typeof window === "undefined") return {};
  try { return (JSON.parse(localStorage.getItem(DEMO_KEY)) || {}).files || {}; } catch (e) { return {}; }
}
const overlay = demoOverlay();
export const FILES = { ...generated.files };
for (const [p, v] of Object.entries(overlay)) { if (v === null) delete FILES[p]; else if (p.startsWith("content/")) FILES[p] = v; }

const C = assemble(FILES);
export const CONTENT = C;
export const SETTINGS = C.settings;
export const PUBLISHER = SETTINGS.publisher;
export const TAGLINE = SETTINGS.tagline;
export const SITE_URL = SETTINGS.siteUrl;
export const CATEGORIES = SETTINGS.categories;
export const BOOKS = C.books.filter(b => b.status !== "draft");
export const POSTS = C.posts.filter(p => p.status === "published");
export const DAILY = C.daily;
export const PAGES = C.pages;
export const BUY = C.buy;
/* Newest first, by the date a book was added (Admin sets it when a book is created). */
export const NEWEST = [...C.books.filter(b => b.status !== "draft")].sort((a, b) => String(b.added || "").localeCompare(String(a.added || "")) || (b.order ?? 0) - (a.order ?? 0));
export const ALL_IDEAS = BOOKS.flatMap(b => b.ideas);
export const ideaById = id => ALL_IDEAS.find(i => i.id === id);
export const bookById = id => BOOKS.find(b => b.id === id);
export const AVAILABLE = BOOKS.filter(b => b.status === "available" && b.ideas.length);
export const postBySlug = s => POSTS.find(p => p.slug === s);

/* Uploaded images live in public/uploads/... and are served from /uploads/...
   In the preview they come from the demo overlay instead. */
export function assetUrl(path) {
  if (!path) return "";
  const key = path.startsWith("/") ? "public" + path : path;
  if (typeof window !== "undefined" && window.__ftAssets && window.__ftAssets[key]) return window.__ftAssets[key];
  if (overlay[key]) return overlay[key];
  return path;
}
export const bookNowUrl = book => whatsappUrl(SETTINGS, book);
export const priceOf = book => formatPrice(book && book.price, SETTINGS.currency);
