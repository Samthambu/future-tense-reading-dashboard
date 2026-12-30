import { useState, useRef } from "react";
import { bookById, assetUrl, SETTINGS, SITE_URL } from "../data/books";
import { ShareSheet, share } from "./ShareSheet";
import { recentIdeas, runLabel } from "../lib/daily";
import { todayKey } from "../lib/content";
import { plainText } from "./site/Markdown";
import { Icon } from "./ui";


/* Today's idea as a 3D card carousel: today's idea in front, the last ideas
   posted (up to 10) fanned out behind it. Swipe, use the arrows, tap a side
   card, or use the arrow keys when it has focus. */
const firstSentence = t => { const p = plainText(t); return (p.match(/^.*?[.!?](?=\s+[A-Z“"]|$)/) || [p])[0]; };
const OFFSET = [0, 0.64, 1.1, 1.44, 1.7];   // card widths from the centre, by distance
const SCALE = [1, 0.84, 0.72, 0.62, 0.54];

/* How many cards the carousel shows, set in Admin → Today’s idea (1–10). */
export const cardCount = s => Math.max(1, Math.min(10, Number(s && s.dailyCards) || 10));

export function TodayCarousel({ state, openIdea, openCustom }) {
  const items = recentIdeas(cardCount(SETTINGS));
  const [a, setA] = useState(0);
  const [sharing, setSharing] = useState(null);
  const touch = useRef(null);
  if (!items.length) return null;
  const n = items.length;
  const go = i => setA(Math.max(0, Math.min(n - 1, i)));
  const open = it => it.kind === "custom" ? openCustom(it.idea) : openIdea(it.idea.bookId, it.idea.n - 1);
  const cur = items[a];
  /* What a share sends: the idea's title, reference and first sentence, and a
     link that opens this idea in the app (or the home page for your own posts). */
  const shareData = it => {
    const base = (SITE_URL || location.origin).replace(/\/$/, "");
    /* Share pages carry the preview picture: the day's own page when that day was
       set in Today's idea, otherwise the idea's page. */
    const url = it.source === "scheduled" ? base + "/share/day/" + todayKey(it.end) + "/" : it.kind === "idea" ? base + "/share/" + it.idea.bookId + "/" + it.idea.n + "/" : base + "/";
    const line = firstSentence(it.idea.text || "");
    return { title: it.idea.title, url, text: it.idea.title + (it.idea.ref ? " (" + it.idea.ref + ")" : "") + (line ? " — " + line : "") };
  };

  return <section className="card daily tcar" aria-roledescription="carousel" aria-label="Today’s idea and recent ideas"
    onKeyDown={e => { if (e.key === "ArrowRight") { e.preventDefault(); go(a + 1); } if (e.key === "ArrowLeft") { e.preventDefault(); go(a - 1); } }}>
    <div className="tc-head">
      <span className="tag">{a === 0 ? "Today’s idea" : "Earlier idea"}</span>
      {n > 1 && <div className="tc-arrows">
        <button className="iconbtn sm" onClick={() => go(a - 1)} disabled={a === 0} aria-label="Newer idea"><Icon name="left" /></button>
        <button className="iconbtn sm" onClick={() => go(a + 1)} disabled={a === n - 1} aria-label="Older idea"><Icon name="right" /></button>
      </div>}
    </div>

    <div className="tc-stage" onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; touch.current = null; if (Math.abs(dx) > 40) go(a + (dx < 0 ? 1 : -1)); }}>
      {items.map((it, i) => {
        const d = i - a, ad = Math.min(Math.abs(d), 4), s = Math.sign(d);
        const book = it.idea.bookId ? bookById(it.idea.bookId) : null;
        const p = (book && book.palette) || { bg: "#4A120B", fg: "#F5A536", sun: "#DA7028", sun2: "#FBE9C9" };
        const done = it.kind === "idea" && state.completed[it.idea.id];
        const pic = it.image || (it.kind === "idea" && it.idea.image) || "";
        return <div key={it.key + i} className={"tc-card" + (d === 0 ? " on" : "")} aria-hidden={d !== 0 ? "true" : undefined}
          style={{ "--x": s * OFFSET[ad], "--r": -s * Math.min(ad, 3) * 9 + "deg", "--s": SCALE[ad], zIndex: 20 - ad, opacity: Math.abs(d) > 4 ? 0 : 1, background: p.bg }}>
          {/* Picture: the day's own image, else the idea's image (Books), else the book cover. */}
          <div className={"tc-media" + (!pic && book && book.cover ? " is-cover" : "")}>
            {pic ? <img src={assetUrl(pic)} alt="" />
              : book && book.cover ? <><img className="tc-blur" src={assetUrl(book.cover)} alt="" /><img className="tc-cov" src={assetUrl(book.cover)} alt="" /></>
              : <><span className="tc-sun" style={{ background: p.sun }} /><span className="tc-sun2" style={{ background: p.sun2 }} /></>}
            <span className="tc-date">{runLabel(it)}</span>
            {done && <span className="tc-done" title="Read"><Icon name="check" /></span>}
            {d === 0 && <button className="tc-share" onClick={() => { const sd = shareData(it); share(sd, () => setSharing(sd)); }} aria-label={"Share " + it.idea.title}><Icon name="share" /></button>}
          </div>
          <div className="tc-body">
            <span className="tc-book">{it.plan ? (it.plan.unitLabel || "Idea") + " " + it.idea.n + " · " + it.plan.title : book ? book.title : "Future Tense"}</span>
            <b className="tc-title">{it.idea.title}</b>
            {it.idea.ref && <span className="tc-ref">{it.idea.ref}</span>}
            <p className="tc-text">{firstSentence(plainText(it.idea.text || ""))}</p>
            {d === 0 && <button className="tc-read" onClick={() => open(it)}>{done ? "Read again" : a === 0 ? "Read today’s idea" : "Read this idea"}<Icon name="right" /></button>}
          </div>
          {d !== 0 && Math.abs(d) <= 4 && <button className="tc-hit" tabIndex={-1} onClick={() => go(i)} aria-label={"Show " + it.idea.title} />}
        </div>;
      })}
    </div>

    <div className="tc-dots" role="tablist" aria-label="Choose a day">
      {items.map((it, i) => <button key={i} role="tab" aria-selected={i === a} className={"tc-dot" + (i === a ? " on" : "")}
        onClick={() => go(i)} aria-label={runLabel(it) + ": " + it.idea.title} />)}
    </div>
    <span className="sr-only" aria-live="polite">{runLabel(cur)}: {cur.idea.title}</span>
    {sharing && <ShareSheet {...sharing} onClose={() => setSharing(null)} />}
  </section>;
}
