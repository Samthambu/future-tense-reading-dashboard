import { useState, useRef } from "react";
import { BOOKS, assetUrl, bookNowUrl, priceOf } from "../data/books";
import { Icon } from "./ui";
import { track } from "../lib/track";

/* "From the library": a 3D carousel of every book. The chosen book sits in the
   centre; neighbours tilt away. Arrows, tapping a side book, swiping and the
   arrow keys (when the carousel has focus) all move it. */
export function BookCarousel({ openIdea, openBook, state }) {
  const books = BOOKS;
  const n = books.length;
  const start = Math.max(0, books.findIndex(b => b.id === state.lastBook));
  const [a, setA] = useState(start);
  const touch = useRef(null);
  if (!n) return null;
  const go = i => setA((i + n) % n);
  const cur = books[a];
  const live = cur.status === "available" && cur.ideas.length > 0;
  const buy = bookNowUrl(cur);
  const price = priceOf(cur);
  const pad = i => String(i + 1).padStart(2, "0");

  const onKey = e => {
    if (e.key === "ArrowLeft") { e.preventDefault(); go(a - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); go(a + 1); }
  };
  const onTouchStart = e => { touch.current = e.touches[0].clientX; };
  const onTouchEnd = e => {
    if (touch.current === null) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 40) go(a + (dx < 0 ? 1 : -1));
  };

  return <section className="flow" aria-roledescription="carousel" aria-label="From the library" onKeyDown={onKey}>
    <div className="flow-head">
      <div><span className="flow-kicker">The library</span><h2>From the library</h2></div>
    </div>

    <div className="flow-stage" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      {books.map((b, i) => {
        let d = i - a;
        if (d > n / 2) d -= n; else if (d < -n / 2) d += n; // wrap around both ways
        const ad = Math.abs(d);
        const p = b.palette || {};
        return <button key={b.id} className={"flow-card" + (d === 0 ? " on" : "")}
          style={{ "--m": d * (ad > 1 ? 0.9 : 1), "--d": d, "--s": 1 - Math.min(ad, 3) * 0.13, zIndex: 20 - ad, opacity: ad > 2 ? 0 : 1, pointerEvents: ad > 2 ? "none" : "auto", background: p.bg }}
          tabIndex={ad > 2 ? -1 : 0} aria-hidden={ad > 2 ? "true" : undefined}
          aria-label={d === 0 ? b.title + ", selected" : "Show " + b.title}
          onClick={() => d === 0 ? openBook(b) : go(i)}>
          {b.cover
            ? <img src={assetUrl(b.cover)} alt="" />
            : <><span className="fc-sun" style={{ background: p.sun }} /><span className="fc-sun2" style={{ background: p.sun2 }} /><span className="fc-pub" style={{ color: p.fg }}>FUTURE TENSE</span></>}
          <span className="fc-num" style={{ color: b.cover ? "#FFF6E6" : p.fg }}>{pad(i)}</span>
          <span className="fc-shade" />
          <span className="fc-title">{b.title}</span>
          {b.subtitle && b.status === "available" && <span className="fc-sub">{b.subtitle}</span>}
          {b.status === "soon" && <span className="fc-soon">Soon</span>}
        </button>;
      })}
      <div className="flow-cta">
        {live
          ? <button className="flow-pill" onClick={() => openIdea(cur.id, state.position[cur.id] || 0)}><Icon name="book" />Read free ideas</button>
          : <span className="flow-pill muted">Coming soon</span>}
      </div>
    </div>

    <div className="flow-foot">
      <div className="flow-info">
        <span className="flow-kicker">{cur.category}</span>
        <p>{cur.blurb}</p>
        <span className="flow-meta">{live ? cur.ideas.length + " free ideas to read" : "Coming soon"}</span>
      </div>
      <div className="flow-ctrl">
        <button className="flow-arrow" onClick={() => go(a - 1)} aria-label="Previous book"><Icon name="left" /></button>
        <span className="flow-count" aria-live="polite"><b>{pad(a)}</b> / {pad(n - 1)}</span>
        <button className="flow-arrow next" onClick={() => go(a + 1)} aria-label="Next book"><Icon name="right" /></button>
      </div>
      <div className="flow-buy">
        {buy && <a className="btn btn-primary" href={buy} target="_blank" rel="noopener noreferrer" onClick={() => track("book_now_click", { book_title: cur.title, book_id: cur.id, page_path: location.pathname + location.hash })}><Icon name="whatsapp" />{live ? "Book now" + (price ? " · " + price : "") : "Pre-order on WhatsApp"}</a>}
        <button className="flow-about" onClick={() => openBook(cur)}>About this book</button>
      </div>
    </div>
  </section>;
}
