/* Site paths. On the real site these are normal page addresses.
   In the single-file preview there is only one page, so paths become #names. */
export function href(path) {
  if (!process.env.FT_PREVIEW) return path;
  if (!path || path === "/") return "#home";
  if (path.startsWith("/#")) return path.slice(1);
  let m;
  if (/^\/books\/?$/.test(path)) return "#books";
  if ((m = path.match(/^\/books\/([a-z0-9-]+)\/?$/))) return "#book-" + m[1];
  if (/^\/blog\/?$/.test(path)) return "#blog";
  if ((m = path.match(/^\/blog\/([a-z0-9-]+)\/?$/))) return "#post-" + m[1];
  if (/^\/about\/?$/.test(path)) return "#about";
  if (/^\/donate\/?$/.test(path)) return "#donate";
  if (/^\/buy\/?$/.test(path)) return "#buy";
  if (path.startsWith("/admin")) return "#admin";
  return path;
}
export const bookPath = id => "/books/" + id + "/";
export const postPath = slug => "/blog/" + slug + "/";
export const readPath = id => "/#read-" + id;

/* "Blog" in the header, sidebar and footer opens his WordPress blog (Dec 2026).
   The Future Tense blog at /blog/ (Admin → Blog) still works but isn't linked;
   to switch back, point those links to href("/blog/") and turn on
   SHOW_HOME_BLOG in components/Home.jsx. */
export const BLOG_URL = "https://mytheologyscrapbook.wordpress.com/";

/* Footer "Buy": the WhatsApp catalogue. */
export const BUY_URL = "https://wa.me/c/917892289491";

/* "Buy Now" on the "Want to go deeper?" card at the end of each book (WhatsApp catalogue item). */
export const BUY_NOW_URL = "https://wa.me/p/26770055086027824/917892289491";
