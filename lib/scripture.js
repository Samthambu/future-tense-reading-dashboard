/* Bible references → passages, for the verse pop-up on each idea.
   The verse text (World English Bible, public domain) is looked up at build time
   by scripts/build-content.mjs from vendor/bible-webbe.json (World English Bible) and saved to
   data/verses.generated.json, so it also works offline. */

export const BIBLE_VERSION = { short: "WEB", name: "World English Bible", note: "Public domain" };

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
  let lastBook = null, lastCh = null;
  const push = (book, ch, from, to) => {
    if (to < from || to - from > 40) return;
    lastBook = book; lastCh = ch;
    const shown = book === "Psalms" ? "Psalm" : book === "Solomon's Song" ? "Song of Solomon" : book;
    out.push({ book, chapter: ch, from, to, label: shown + " " + (SINGLE_CHAPTER.includes(book) ? "" : ch + ":") + from + (to > from ? "–" + to : "") });
  };
  /* Tidy what people type: leading dots/bullets, trailing full stops. */
  for (let part of String(ref || "").replace(/^[\s:·•*\-–—]+/, "").split(/;/)) {
    part = part.trim().replace(/[–—]/g, "-").replace(/[.,\s]+$/, "");
    if (!part) continue;
    const [head, ...more] = part.split(/\s*,\s*/);          // "Ecclesiastes 3:4, 7" → 3:4 and 3:7
    let m = /^((?:[123]\s*)?[A-Za-z][A-Za-z.' ]*?)\s*(\d+)(?::(\d+))?(?:\s*-\s*(\d+))?$/.exec(head);
    if (m) {
      const book = bookName(m[1]);
      if (!book) continue;
      if (m[3]) push(book, +m[2], +m[3], m[4] ? +m[4] : +m[3]);
      else if (SINGLE_CHAPTER.includes(book)) push(book, 1, +m[2], m[4] ? +m[4] : +m[2]);   // "2 John 12", "Philemon 10–16"
      else continue;                                                                          // whole chapters are too long for a pop-up
    } else if ((m = /^(\d+):(\d+)(?:\s*-\s*(\d+))?$/.exec(head)) && lastBook) push(lastBook, +m[1], +m[2], m[3] ? +m[3] : +m[2]);
    else continue;
    for (const x of more) {                                     // more verses in the same chapter, or "4:1"
      let k;
      if ((k = /^(\d+):(\d+)(?:\s*-\s*(\d+))?$/.exec(x))) push(lastBook, +k[1], +k[2], k[3] ? +k[3] : +k[2]);
      else if ((k = /^(\d+)(?:\s*-\s*(\d+))?$/.exec(x)) && lastCh) push(lastBook, lastCh, +k[1], k[2] ? +k[2] : +k[1]);
    }
  }
  return out;
}

export const refKey = ref => String(ref || "").replace(/^[\s:]+/, "").trim();

/* Link to read the passage in full online (same version). */
export const onlineUrl = p => "https://www.biblegateway.com/passage/?version=WEB&search=" + encodeURIComponent((p.book === "Solomon's Song" ? "Song of Solomon" : p.book) + " " + p.chapter + ":" + p.from + (p.to > p.from ? "-" + p.to : ""));
