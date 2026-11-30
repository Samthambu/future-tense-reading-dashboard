/* Merges a "future-tense-changes-*.json" export from the preview admin into
   the project: content files are written or deleted, images are saved to public/.
   Usage: node scripts/import-changes.mjs path/to/future-tense-changes.json */
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname } from "node:path";

const data = JSON.parse(readFileSync(process.argv[2], "utf8"));
if (data.format !== "future-tense-changes-v1" || typeof data.files !== "object") throw new Error("Not a Future Tense changes export.");
let n = 0;
for (const [path, value] of Object.entries(data.files)) {
  if (!/^(content\/[a-z0-9/-]+\.json|public\/uploads\/[a-z0-9/._-]+)$/i.test(path) || path.includes("..")) { console.warn("skipped", path); continue; }
  if (value === null) { if (existsSync(path)) rmSync(path); console.log("deleted", path); n++; continue; }
  mkdirSync(dirname(path), { recursive: true });
  if (path.startsWith("content/")) writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
  else {
    const m = String(value).match(/^data:image\/(png|jpeg|webp|gif);base64,(.+)$/);
    if (!m) { console.warn("skipped image", path); continue; }
    writeFileSync(path, Buffer.from(m[2], "base64"));
  }
  console.log("wrote", path); n++;
}
console.log(n + " changes merged");
