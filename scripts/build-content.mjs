/* Runs before every build. Collects content/*.json into data/content.generated.json
   and writes public/sitemap.xml and public/robots.txt for search engines. */
import { readdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { assemble } from "../lib/content.js";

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

const C = assemble(files);
const base = C.settings.siteUrl.replace(/\/+$/, "");
const urls = [
  ["/", null], ["/books/", null], ["/blog/", null],
  ...C.books.filter(b => b.status !== "draft").map(b => ["/books/" + b.id + "/", null]),
  ...C.posts.filter(p => p.status === "published").map(p => ["/blog/" + p.slug + "/", p.updated || p.date])
];
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
writeFileSync("public/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([u, d]) => "  <url><loc>" + esc(base + u) + "</loc>" + (d ? "<lastmod>" + esc(String(d).slice(0, 10)) + "</lastmod>" : "") + "</url>").join("\n") +
  "\n</urlset>\n");
writeFileSync("public/robots.txt", "User-agent: *\nDisallow: /admin/\n\nSitemap: " + base + "/sitemap.xml\n");
console.log("content: " + C.books.length + " books, " + C.posts.length + " posts");
