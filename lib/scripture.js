/* Bible references → passages, for the verse pop-up on each idea.
   The verse text (King James Version, public domain) is looked up at build time
   by scripts/build-content.mjs from the "kjv" package and saved to
   data/verses.generated.json, so it also works offline. */

export const BIBLE_VERSION = { short: "KJV", name: "King James Version", note: "Public domain" };

const BOOKS = ["Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Solomon's Song", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", "Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"];
const SINGLE_CHAPTER = ["Obadiah", "Philemon", "2 John", "3 John", "Jude"];
const ALIASES = { psalm: "Psalms", ps: "Psalms", "song of songs": "Solomon's Song", "song of solomon": "Solomon's Song", songs: "Solomon's Song", revelations: "Revelation" };
const key = s => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

/* "1 Thess." → "1 Thessalonians", "Psalm" → "Psalms", "Jn" → "John" … */
export function bookName(raw) {
  const k = key(raw);
  if (!k) return null;
  if (ALIASES[k]) return ALIASES[k];
  const exact = BOOKS.find(b => key(b) === k);
  if (exact) return exact;
  const m = /^([123]) ?(.*)$/.exec(k);
  const num = m ? m[1] + " " : "", rest = m ? m[2] : k;
  const hits = BOOKS.filter(b => b.startsWith(num) && key(b.slice(num.length)).startsWith(rest) && rest.length >= 2);
  return hits.length === 1 ? hits[0] : null;
}

/* "Luke 2:8–14; John 1:14" → [{ book, chapter, from, to, label }] (empty if not understood). */
export function parseRef(ref) {
  const out = [];
  let lastBook = null;
  for (let part of String(ref || "").replace(/^[\s:]+/, "").split(/;/)) {
    part = part.trim().replace(/[–—]/g, "-");
    if (!part) continue;
    let m = /^((?:[123]\s*)?[A-Za-z][A-Za-z.' ]*?)\s*(\d+)(?::(\d+)(?:\s*-\s*(\d+))?)?$/.exec(part);
    let book, ch, from, to;
    if (m) { book = bookName(m[1]); ch = +m[2]; from = m[3] ? +m[3] : null; to = m[4] ? +m[4] : from; }
    else if ((m = /^(\d+):(\d+)(?:\s*-\s*(\d+))?$/.exec(part)) && lastBook) { book = lastBook; ch = +m[1]; from = +m[2]; to = m[3] ? +m[3] : from; }
    if (!book) continue;
    if (from === null) {
      if (SINGLE_CHAPTER.includes(book)) { from = to = ch; ch = 1; }   // "2 John 12"
      else continue;                                                    // whole chapters are too long for a pop-up
    }
    if (to < from || to - from > 40) continue;
    lastBook = book;
    const shown = book === "Psalms" ? "Psalm" : book === "Solomon's Song" ? "Song of Solomon" : book;
    out.push({ book, chapter: ch, from, to, label: shown + " " + (SINGLE_CHAPTER.includes(book) ? "" : ch + ":") + from + (to > from ? "–" + to : "") });
  }
  return out;
}

export const refKey = ref => String(ref || "").replace(/^[\s:]+/, "").trim();

/* Link to read the passage in full online (same version). */
export const onlineUrl = p => "https://www.biblegateway.com/passage/?version=KJV&search=" + encodeURIComponent((p.book === "Solomon's Song" ? "Song of Solomon" : p.book) + " " + p.chapter + ":" + p.from + (p.to > p.from ? "-" + p.to : ""));
