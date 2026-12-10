/* Runs before every build. Collects content/*.json into data/content.generated.json
   and writes public/sitemap.xml and public/robots.txt for search engines. */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { assemble } from "../lib/content.js";
import { parseRef, refKey } from "../lib/scripture.js";
import { createRequire } from "node:module";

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
   Today's idea, looked up in the King James Version (public domain). */
{
  let kjv = null;
  try { kjv = createRequire(import.meta.url)("kjv/json/verses-1769.json"); } catch (e) { console.warn("Bible text not installed (npm i): verse pop-ups will link online only."); }
  const refs = new Set();
  for (const [p, d] of Object.entries(files)) {
    if (/^content\/books\//.test(p)) for (const i of d.ideas || []) if (i.ref) refs.add(refKey(i.ref));
    if (p === "content/daily.json") for (const e of Object.values(d || {})) if (e && e.ref) refs.add(refKey(e.ref));
  }
  const clean = t => String(t).replace(/#\s*/g, "").replace(/\s+/g, " ").trim();
  const verses = {};
  let missing = 0;
  for (const r of refs) {
    const passages = parseRef(r).map(ps => {
      const list = [];
      for (let v = ps.from; v <= ps.to; v++) { const t = kjv && kjv[ps.book + " " + ps.chapter + ":" + v]; if (t) list.push([v, clean(t)]); }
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
