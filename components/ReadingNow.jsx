import { useState } from "react";
import { BOOKS, AVAILABLE, bookById, assetUrl } from "../data/books";
import { Icon, BookCover, bookStats } from "./ui";

/* Every book the reader has started, newest first (by their latest read). */
export function booksInProgress(state) {
  const last = {};
  for (const [id, t] of Object.entries(state.completed)) {
    const b = id.split(":")[0];
    last[b] = Math.max(last[b] || 0, Number(t) || 1);
  }
  for (const b of Object.keys(state.position)) if (state.position[b] > 0 && !last[b]) last[b] = 1;
  if (state.lastBook && last[state.lastBook]) last[state.lastBook] = Infinity;
  return Object.keys(last).map(bookById).filter(b => b && b.ideas.length)
    .sort((x, y) => last[y.id] - last[x.id]);
}

/* Small cover inside a ring that fills as the book is read. */
function Ring({ book, pct, on, onClick }) {
  const r = 27, c = 2 * Math.PI * r;
  const p = book.palette || {};
  return <button className={"rr" + (on ? " on" : "")} onClick={onClick} aria-pressed={on} aria-label={book.title + ", " + pct + "% read"}>
    <span className="rr-art">
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <circle cx="32" cy="32" r={r} className="rr-track" />
        <circle cx="32" cy="32" r={r} className="rr-fill" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="rr-cover" style={{ background: p.bg }}>
        {book.cover ? <img src={assetUrl(book.cover)} alt="" /> : <><i style={{ background: p.sun }} /><b style={{ color: p.fg }}>{book.title.charAt(0)}</b></>}
      </span>
      {pct === 100 && <span className="rr-done"><Icon name="check" /></span>}
    </span>
    <span className="rr-pct">{pct}%</span>
  </button>;
}

/* The banner at the top of Home: the book being read, with a progress bar of
   one segment per idea, and rings to switch between every book in progress. */
export function ReadingNow({ state, openIdea, openBook, go }) {
  const list = booksInProgress(state);
  const fallback = bookById(state.lastBook) || AVAILABLE[0];
  const [sel, setSel] = useState(null);
  const book = (sel && list.find(b => b.id === sel)) || list[0] || fallback;
  if (!book) return null;
  const s = bookStats(book, state);
  const pos = state.position[book.id] || 0;
  const started = list.some(b => b.id === book.id);
  const unit = book.unitLabel || "Idea";
  const left = s.total - s.done;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const unread = AVAILABLE.filter(b => !list.some(x => x.id === b.id));

  return <section className="hero reading">
    <div className="rn-main">
      <p className="greet">{greet}, reader{list.length > 1 ? " · reading " + list.length + " books" : ""}</p>
      <h1>{book.title}</h1>
      {started ? <>
        <div className="segbar" role="img" aria-label={s.done + " of " + s.total + " ideas read"}>
          {book.ideas.map((i, k) => <span key={i.id} className={(state.completed[i.id] ? "done" : "") + (k === pos ? " here" : "")} />)}
        </div>
        <p className="rn-stat"><b>{s.pct}%</b> read · {unit} {pos + 1} of {s.total}{left > 0 ? " · " + left + " to go" : " · finished"}</p>
        <p className="rn-next">{left > 0 ? <>Up next: <b>{book.ideas[pos].title}</b></> : "You’ve read every idea. Revisit your favourites anytime."}</p>
      </> : <p>{book.blurb}</p>}
      <div className="rn-actions">
        <button className="btn btn-primary" onClick={() => openIdea(book.id, pos)}><Icon name="book" />{started ? (left > 0 ? "Continue reading" : "Read again") : "Start reading"}</button>
        <button className="btn btn-ghost on-dark" onClick={() => openBook(book)}>About this book</button>
      </div>
      {list.length > 0 && <div className="rrs" aria-label="Books you’re reading">
        {list.map(b => <Ring key={b.id} book={b} pct={bookStats(b, state).pct} on={b.id === book.id} onClick={() => setSel(b.id)} />)}
        {unread.length > 0 && <button className="rr add" onClick={() => go("library")} aria-label="Start another book">
          <span className="rr-art"><span className="rr-plus"><Icon name="plus" /></span></span><span className="rr-pct">New</span>
        </button>}
      </div>}
    </div>
    <div className="rn-cover">
      <BookCover book={book} large />
      {started && <span className="rn-badge">{s.pct}%</span>}
    </div>
  </section>;
}
