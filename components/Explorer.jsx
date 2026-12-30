import { useState, useEffect, useRef, useCallback } from "react";
import { PUBLISHER, TAGLINE, SITE_URL, CATEGORIES, BOOKS, ALL_IDEAS, ideaById, bookById, AVAILABLE } from "../data/books";
import { BookNow, BUY_BUTTONS_ON } from "./site/BookNow";
import { track } from "../lib/track";
import { BUY_NOW_URL } from "../lib/links";
import { Icon, Brand, BookCover, ProgressBar, Sheet, bookStats, VIEWS } from "./ui";
import { ScriptureRef, VersePopup } from "./VersePopup";
import { Rich, plainText } from "./site/Markdown";
import { ShareSheet, share as shareTo, shareUrl } from "./ShareSheet";
import { assetUrl } from "../data/books";

export function Explorer({ state, update, bookId, index, setIndex, toast, openJournal }) {
  const [verse, setVerse] = useState(null);
  const [ad, setAd] = useState(null);           // the ad shown between ideas, or null
  const [sharing, setSharing] = useState(null);
  const book = bookById(bookId) || AVAILABLE[0];
  const idea = book.ideas[index];
  const saved = !!state.saved[idea.id];
  const done = !!state.completed[idea.id];
  const touch = useRef(null);
  const total = book.ideas.length;
  /* Ads (Admin → Books → Ads): after ideas 5, 10, 15…, Ad 1, Ad 2… then repeating. */
  const ads = (book.ads || []).filter(a => a && a.image);
  useEffect(() => { setAd(null); }, [book.id]);
  useEffect(() => { if (ad) track("ad_view", { book_id: book.id, ad: ad.k + 1 }); }, [ad]);

  useEffect(() => {
    update(s => ({ ...s, position: { ...s.position, [book.id]: index }, lastBook: book.id }));
  }, [book.id, index]);

  const markDone = (v = true) => { if (v && !done) track("idea_read", { book_title: book.title, book_id: book.id, idea_title: idea.title }); return markDoneRaw(v); };
  const markDoneRaw = (v = true) => update(s => {
    const c = { ...s.completed };
    if (v) c[idea.id] = Date.now(); else delete c[idea.id];
    return { ...s, completed: c };
  });
  const next = () => {
    if (ad) { setAd(null); setIndex(index + 1); return; }
    if (!done) markDone(true);
    if (index < total - 1) {
      if (ads.length && (index + 1) % 5 === 0) { const k = ((index + 1) / 5 - 1) % ads.length; setAd({ k, ...ads[k] }); window.scrollTo({ top: 0, behavior: "smooth" }); }
      else setIndex(index + 1);
    }
    else toast("You’ve reached the last idea. Well done!");
  };
  const prev = () => { if (ad) { setAd(null); return; } if (index > 0) setIndex(index - 1); };
  const toggleSave = () => {
    update(s => {
      const sv = { ...s.saved };
      if (sv[idea.id]) delete sv[idea.id]; else sv[idea.id] = { collection: "Favourites", at: Date.now() };
      return { ...s, saved: sv };
    });
    toast(saved ? "Removed from your stash" : "Saved to your stash");
  };
  /* Shares link to a small page whose preview shows the idea's image (or the
     ad's image), then opens the idea (or the ad's link). */
  const share = () => {
    const first = (plainText(idea.text).match(/^.*?[.!?](?=\s|$)/) || [""])[0];
    const sd = { title: idea.title, text: idea.title + (idea.ref ? " (" + idea.ref + ")" : "") + (first ? " — " + first : "") + "\nFrom “" + book.title + "”", url: shareUrl("/share/" + book.id + "/" + idea.n + "/") };
    shareTo(sd, () => setSharing(sd));
  };
  const shareAd = () => {
    const sd = { title: book.title, text: "From “" + book.title + "”, " + PUBLISHER, url: shareUrl("/share/ad/" + book.id + "/" + (book.ads.indexOf(book.ads.find(x => x.image === ad.image)) + 1) + "/") };
    shareTo(sd, () => setSharing(sd));
  };

  useEffect(() => {
    const k = e => {
      if (["INPUT", "TEXTAREA"].includes(document.activeElement.tagName) || document.querySelector(".overlay")) return;
      if (e.key === "ArrowRight") next();
      if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const hasNote = state.journal[idea.id] && (state.journal[idea.id].thought || state.journal[idea.id].response);

  return <div>
    <div className="ex-head">
      <div>
        <h1 className="h-page" style={{ fontSize: 24 }}>{book.title}</h1>
        <p className="sub small">{ad ? "A word from our sponsors" : idea.part || "Idea " + (index + 1) + " of " + total}</p>
      </div>
      {book.sample && <span className="sample">Sample content</span>}
    </div>

    {ad ? <article key={"ad" + ad.k} className="ideacard adcard fade">
      <div className="ad-label">Advertisement</div>
      <div className="ad-media">
        {ad.url
          ? <a href={ad.url} target="_blank" rel="noopener noreferrer sponsored" onClick={() => track("ad_click", { book_id: book.id, ad: ad.k + 1 })}><img src={assetUrl(ad.image)} alt="Advertisement" /></a>
          : <img src={assetUrl(ad.image)} alt="Advertisement" />}
        <button className="tc-share ad-share" onClick={shareAd} aria-label="Share this ad"><Icon name="share" /></button>
      </div>
      <div className="ad-actions">
        {ad.url && <a className="btn btn-ghost" href={ad.url} target="_blank" rel="noopener noreferrer sponsored" onClick={() => track("ad_click", { book_id: book.id, ad: ad.k + 1 })}>Learn more<Icon name="ext" /></a>}
        <button className="btn btn-primary" onClick={next}>Continue reading<Icon name="right" /></button>
      </div>
    </article> : <>
    <article key={idea.id} className="ideacard fade"
      onTouchStart={e => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (touch.current == null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (dx < -60) next(); else if (dx > 60) prev();
        touch.current = null;
      }}>
      <div className="band">
        <div className="num">{book.unitLabel || "Idea"} {idea.n} of {total}</div>
        <h2>{idea.title}</h2>
        {idea.greek && <p className="greek">{idea.greek}</p>}
      </div>
      <div className="body">
        <Rich source={idea.text} className="text" />
        <ScriptureRef refText={idea.ref} onOpen={r => { setVerse(r); track("verse_open", { ref: r, book_id: book.id }); }} />
        {verse && <VersePopup refText={verse} onClose={() => setVerse(null)} />}
        {/* Reflect, Apply and Pray open when tapped (closed again on each new idea). */}
        {idea.question && <details className="fold" key={"r" + idea.id}><summary>Reflect</summary><Rich source={idea.question} className="fold-body" /></details>}
        {idea.practice && idea.practice.length > 0 && <details className="fold" key={"a" + idea.id}><summary>Apply</summary>
          <ul className="fold-body">{idea.practice.map((p, k) => <li key={k}>{p}</li>)}</ul>
        </details>}
        {idea.prayer && <details className="fold" key={"p" + idea.id}><summary>Pray</summary><Rich source={idea.prayer} className="prayer-text" /></details>}
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 16, alignItems: "center" }}>
          <button className="btn btn-ghost" onClick={() => openJournal(idea.id)}><Icon name="pen" />{hasNote ? "Edit my reflection" : "Write a reflection"}</button>
          <button className={"btn btn-ghost" + (done ? " saved-on" : "")} onClick={() => { markDone(!done); toast(done ? "Marked as unread" : "Marked as read"); }} aria-pressed={done}>
            <Icon name="check" />{done ? "Read" : "Mark as read"}
          </button>
        </div>
      </div>
    </article>
    </>}

    <div className="ex-controls">
      <button className="btn btn-ghost" onClick={prev} disabled={index === 0}><Icon name="left" />Previous</button>
      <button className={"iconbtn" + (saved ? " saved-on" : "")} onClick={toggleSave} aria-pressed={saved} aria-label={saved ? "Remove from stash" : "Save to stash"} title="Save"><Icon name="stash" fill={saved} /></button>
      <button className="iconbtn" onClick={ad ? shareAd : share} aria-label={ad ? "Share this ad" : "Share this idea"} title="Share"><Icon name="share" /></button>
      <button className="btn btn-primary" onClick={next}>Next<Icon name="right" /></button>
    </div>

    <div className="dots" aria-label="Jump to idea">
      {book.ideas.map((i, k) => <button key={i.id} className={"dot" + (k === index && !ad ? " cur" : state.completed[i.id] ? " done" : "")} onClick={() => { setAd(null); setIndex(k); }} aria-label={"Idea " + (k + 1) + ": " + i.title} />)}
    </div>
    <p className="small muted" style={{ textAlign: "center" }}>Swipe or use arrow keys to move between ideas.</p>

    {BUY_BUTTONS_ON && index === total - 1 && <div className="card daily" style={{ marginTop: 18, textAlign: "center" }}>
      <h3>Want to go deeper?</h3>
      <p className="muted" style={{ margin: "6px 0 14px" }}>These cards are a taste. The full book has the whole story.</p>
      <a className="btn btn-primary" href={BUY_NOW_URL} target="_blank" rel="noopener noreferrer"
        onClick={() => track("buy_now_click", { book_title: book.title, book_id: book.id, page_path: location.pathname + location.hash })}><Icon name="whatsapp" />Buy Now</a>
    </div>}
    {sharing && <ShareSheet {...sharing} onClose={() => setSharing(null)} />}
  </div>;
}

