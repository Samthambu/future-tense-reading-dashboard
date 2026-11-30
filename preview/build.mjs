/* Builds preview/dist/index.html: the whole app (code, styles, fonts) in one
   HTML file, for previewing outside GitHub Pages. The Next.js build is unchanged. */
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";

const r = await build({
  entryPoints: ["preview/entry.jsx"],
  bundle: true, minify: true, write: false, outdir: "out-preview",
  jsx: "automatic", format: "iife", target: "es2020",
  define: { "process.env.NODE_ENV": '"production"', "process.env.FT_PREVIEW": '"1"' },
  loader: { ".js": "jsx", ".json": "json", ".woff2": "dataurl", ".woff": "dataurl" }
});
const js = r.outputFiles.find(f => f.path.endsWith(".js")).text;
const css = r.outputFiles.find(f => f.path.endsWith(".css")).text;
const safe = s => s.replace(/<\/(script|style)/gi, "<\\/$1");

const html = `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Future Tense Reading Dashboard</title>
<meta name="theme-color" content="#4A120B">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="32" fill="#4A120B"/><circle cx="52" cy="52" r="16" fill="#F5A536"/></svg>')}">
<style>${safe(css)}</style>
</head><body>
<div id="root"><p style="padding:40px;text-align:center;color:#7D4B3F">Opening your library…</p></div>
<script>${safe(js)}</script>
</body></html>`;
mkdirSync("preview/dist", { recursive: true });
writeFileSync("preview/dist/index.html", html);
console.log("preview/dist/index.html", (html.length / 1024).toFixed(0) + " KB");
