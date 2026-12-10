/* Turns the files in content/ into the data the site and the admin use.
   `files` maps a repo path ("content/books/advent-devotions.json") to its parsed JSON.
   The same function runs at build time, in the browser preview and in the admin,
   so every place reads content the same way. */

export const STATUSES = ["available", "soon", "draft"];

export const slugify = s => String(s || "").toLowerCase()
  .normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);

const DEFAULT_SETTINGS = {
  siteName: "Future Tense", publisher: "Future Tense Publishing", tagline: "Simple. Sincere. Sacred.",
  siteUrl: "https://futuretensebangalore.com", logo: "", currency: "INR",
  whatsappLink: "https://wa.me/910000000000", whatsappMessage: "Hi, I'd like to order \"{title}\".",
  categories: [], seo: { title: "", description: "", image: "" }
};

export function assemble(files) {
  const settings = { ...DEFAULT_SETTINGS, ...(files["content/settings.json"] || {}) };
  settings.seo = { ...DEFAULT_SETTINGS.seo, ...(settings.seo || {}) };

  const books = [];
  const posts = [];
  for (const [path, data] of Object.entries(files)) {
    if (!data || typeof data !== "object") continue;
    let m = path.match(/^content\/books\/([a-z0-9-]+)\.json$/);
    if (m) {
      const id = m[1];
      const ideas = (data.ideas || []).map((idea, i) => ({ ...idea, id: id + ":" + (i + 1), n: i + 1, bookId: id }));
      books.push({ ...data, id, ideas, seo: { ...(data.seo || {}) } });
      continue;
    }
    m = path.match(/^content\/blog\/([a-z0-9-]+)\.json$/);
    if (m) posts.push({ ...data, slug: m[1], seo: { ...(data.seo || {}) } });
  }
  books.sort((a, b) => (a.order ?? 999) - (b.order ?? 999) || a.title.localeCompare(b.title));
  posts.sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));

  /* Home hero, Donate and About Me text (Admin → Pages). */
  const pg = files["content/pages.json"] || {};
  const pages = { home: { ...(pg.home || {}) }, donate: { ...(pg.donate || {}) }, about: { ...(pg.about || {}) } };

  return {
    settings, books, posts, pages,
    buy: files["content/buy.json"] || { books: [], hero: [], steps: [] },   /* Buy page (Admin → Buy page) */
    daily: files["content/daily.json"] || {},
    users: Array.isArray(files["content/users.json"]) ? files["content/users.json"] : []
  };
}

/* Where "Book now" goes.
   - A book's own WhatsApp catalogue product link (wa.me/p/...) opens that exact item.
   - Otherwise the site-wide link from Settings: a catalogue (wa.me/c/...) opens the
     whole catalogue; a chat link (wa.me/<number>) opens a chat with a message
     naming the book. Catalogue and product links can't carry a message. */
export const isWaCatalogue = u => /^https:\/\/wa\.me\/(c|p)\//i.test(String(u || "").trim());
export function whatsappUrl(settings, book) {
  const own = book && String(book.whatsappProduct || "").trim();
  if (/^https:\/\//i.test(own)) return own;
  const base = (settings.whatsappLink || "").trim();
  if (!/^https:\/\//i.test(base)) return "";
  if (isWaCatalogue(base)) return base;
  const msg = (settings.whatsappMessage || "").replace(/\{title\}/g, book ? book.title : "").trim();
  if (!msg) return base;
  return base + (base.includes("?") ? "&" : "?") + "text=" + encodeURIComponent(msg);
}

export function formatPrice(price, currency = "INR") {
  if (price === null || price === undefined || price === "" || isNaN(Number(price))) return "";
  try {
    return new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: Number(price) % 1 ? 2 : 0 }).format(Number(price));
  } catch (e) { return String(price); }
}

export const todayKey = (d = new Date()) =>
  d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
