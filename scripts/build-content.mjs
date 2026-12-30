/* Runs before every build. Collects content/*.json into data/content.generated.json
   and writes public/sitemap.xml and public/robots.txt for search engines. */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { assemble } from "../lib/content.js";
import { parseRef, refKey } from "../lib/scripture.js";

const files = {};
function walk(dir) {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p);
    else if (e.name.endsWith(".json")) {
      try { files[p.split("\\").join("/")] = JSON.parse(readFileSync(p, "utf8")); }
      catch (err) { console.error("Invalid JSON in " + p + ": " + err.message); process.exit(1); }
    }
  }
}
walk("content");
writeFileSync("data/content.generated.json", JSON.stringify({ files }));

/* Verse text for the scripture pop-up: every reference used in the books and
   Today's idea, looked up in the World English Bible (public domain).
   vendor/bible-webbe.json is the WEB British Edition ("the LORD"), from
   github.com/seven1m/open-bibles (eng-gb-webbe.usfx.xml), one entry per verse. */
{
  let bible = null;
  try { bible = JSON.parse(readFileSync("vendor/bible-webbe.json", "utf8")); } catch (e) { console.warn("Bible text missing (vendor/bible-webbe.json): verse pop-ups will link online only."); }
  const refs = new Set();
  for (const [p, d] of Object.entries(files)) {
    if (/^content\/books\//.test(p)) for (const i of d.ideas || []) if (i.ref) refs.add(refKey(i.ref));
    if (p === "content/daily.json") for (const e of Object.values(d || {})) if (e && e.ref) refs.add(refKey(e.ref));
  }
  const clean = t => String(t).replace(/\s+/g, " ").trim();
  const verses = {};
  let missing = 0;
  for (const r of refs) {
    const passages = parseRef(r).map(ps => {
      const list = [];
      for (let v = ps.from; v <= ps.to; v++) { const t = bible && bible[ps.book + " " + ps.chapter + ":" + v]; if (t) list.push([v, clean(t)]); }
      return { ...ps, verses: list };
    }).filter(ps => ps.verses.length);
    if (passages.length) verses[r] = passages; else missing++;
  }
  writeFileSync("data/verses.generated.json", JSON.stringify(verses));
  console.log("Verses: " + Object.keys(verses).length + " references" + (missing ? ", " + missing + " not understood" : ""));
}

const C = assemble(files);
const base = C.settings.siteUrl.replace(/\/+$/, "");
const urls = [
  ["/", null], ["/books/", null], ["/blog/", null], ["/about/", null], ["/donate/", null], ["/buy/", null],
  ...C.books.filter(b => b.status !== "draft").map(b => ["/books/" + b.id + "/", null]),
  ...C.posts.filter(p => p.status === "published").map(p => ["/blog/" + p.slug + "/", p.updated || p.date])
];
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
writeFileSync("public/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([u, d]) => "  <url><loc>" + esc(base + u) + "</loc>" + (d ? "<lastmod>" + esc(String(d).slice(0, 10)) + "</lastmod>" : "") + "</url>").join("\n") +
  "\n</urlset>\n");
writeFileSync("public/robots.txt", "User-agent: *\nDisallow: /admin/\n\nSitemap: " + base + "/sitemap.xml\n");
/* Installable app (PWA): manifest named from Settings, and a service worker
   whose version changes on every build so readers get updates. */
writeFileSync("public/manifest.webmanifest", JSON.stringify({
  name: C.settings.siteName + " Reading",
  short_name: C.settings.siteName,
  description: C.settings.seo.description || C.settings.tagline,
  id: "/", start_url: "/", scope: "/", display: "standalone", orientation: "portrait-primary",
  background_color: "#FFFFFF", theme_color: "#4A120B", lang: "en", categories: ["books", "education", "lifestyle"],
  icons: [
    { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
  ],
  shortcuts: [
    { name: "Today’s idea", url: "/#home" },
    { name: "My journal", url: "/#journal" },
    { name: "Books", url: "/books/" }
  ]
}, null, 2));
writeFileSync("public/sw.js", readFileSync("scripts/sw.template.js", "utf8").replace("__VERSION__", Date.now().toString(36)));
console.log("content: " + C.books.length + " books, " + C.posts.length + " posts");

/* Share pages: small pages that social apps read for the link preview
   (title, text and picture), which then send the visitor on into the app.
   /share/<book>/<n>/   an idea      (picture: idea image, else book cover)
   /share/day/<date>/   a Today's idea day (day image, else idea image, else cover)
   /share/ad/<book>/<i>/ an ad in a book (its image; goes to its link)       */
import { mkdirSync, rmSync } from "node:fs";
{
  rmSync("public/share", { recursive: true, force: true });
  const H = s => String(s || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const abs = p => !p ? "" : /^https?:/i.test(p) ? p : base + encodeURI(p);
  const plainText = src => String(src || "").replace(/!\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[#>*_`]/g, "").replace(/^\s*[-\d.)]+\s+/gm, "").replace(/\s+/g, " ").trim();
  const first = t => { const p = plainText(t); return (p.match(/^.*?[.!?](?=\s|$)/) || [p])[0].slice(0, 200); };
  const site = C.settings.siteName || "Future Tense";
  const fallbackImg = (C.settings.seo && C.settings.seo.image) || "/icons/icon-512.png";
  let n = 0;
  const page = (path, { title, text, image, to }) => {
    const url = base + path, img = abs(image || fallbackImg), dest = /^https?:/i.test(to) ? to : base + to;
    mkdirSync("public" + path, { recursive: true });
    writeFileSync("public" + path + "index.html", `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>${H(title)} | ${H(site)}</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="${H(text)}">
<meta property="og:type" content="article"><meta property="og:site_name" content="${H(site)}">
<meta property="og:title" content="${H(title)}"><meta property="og:description" content="${H(text)}">
<meta property="og:url" content="${H(url)}"><meta property="og:image" content="${H(img)}"><meta property="og:image:alt" content="${H(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${H(title)}"><meta name="twitter:description" content="${H(text)}"><meta name="twitter:image" content="${H(img)}">
<meta name="robots" content="noindex,follow"><link rel="canonical" href="${H(dest)}">
<meta http-equiv="refresh" content="0;url=${H(dest)}">
</head><body style="font-family:system-ui,sans-serif;padding:40px;text-align:center"><p><a href="${H(dest)}">Open ${H(title)} on ${H(site)}</a></p></body></html>`);
    n++;
  };
  const books = C.books.filter(b => b.status !== "draft");
  for (const b of books) {
    b.ideas.forEach(i => page(`/share/${b.id}/${i.n}/`, { title: i.title, text: first(i.text) || b.title, image: i.image || b.cover, to: `/#read-${b.id}/${i.n}` }));
    (b.ads || []).forEach((a, k) => a && a.image && page(`/share/ad/${b.id}/${k + 1}/`, { title: a.title || b.title, text: C.settings.tagline || site, image: a.image, to: a.url || `/#read-${b.id}` }));
  }
  for (const [date, e] of Object.entries(C.daily || {})) {
    if (!e) continue;
    if (e.type === "custom" && e.title) page(`/share/day/${date}/`, { title: e.title, text: first(e.text), image: e.image, to: "/" });
    else if (e.type === "idea") {
      const [bid, num] = String(e.ideaId || "").split(":"); const b = books.find(x => x.id === bid); const i = b && b.ideas[+num - 1];
      if (i) page(`/share/day/${date}/`, { title: i.title, text: first(i.text) || b.title, image: e.image || i.image || b.cover, to: `/#read-${b.id}/${i.n}` });
    }
  }
  console.log("Share pages: " + n);
}
