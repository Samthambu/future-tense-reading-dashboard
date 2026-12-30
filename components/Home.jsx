import { useState, useEffect, useRef, useCallback } from "react";
import { PUBLISHER, TAGLINE, SITE_URL, CATEGORIES, BOOKS, ALL_IDEAS, ideaById, bookById, AVAILABLE } from "../data/books";
import { DAILY, SETTINGS, PAGES, NEWEST, POSTS, assetUrl } from "../data/books";
import { fmtDate, readMins } from "./site/Blog";
import { postPath } from "../lib/links";
import { href } from "../lib/links";
import { todayKey } from "../lib/content";
import { InstallCard } from "./Pwa";
import { TodayCarousel } from "./TodayCarousel";
import { Markdown, Rich, plainText } from "./site/Markdown";
import { ScriptureRef, VersePopup } from "./VersePopup";

const firstSentence = t => { const p = plainText(t); return (p.match(/^.*?[.!?](?=\s+[A-Z“"]|$)/) || [p])[0]; };
import { Icon, Brand, BookCover, ProgressBar, Sheet, bookStats, VIEWS } from "./ui";

/* "From the blog" (posts from Admin → Blog). Off while Blog links to WordPress. */
const SHOW_HOME_BLOG = false;

export function Home({ state, go, openIdea, openBook }) {
  const book = bookById(state.lastBook) || AVAILABLE[0];
  const s = bookStats(book, state);
  const pos = state.position[book.id] || 0;
  const hour = new Date().getHours();
  const greet = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
  const day = Math.floor((Date.now() - new Date(new Date().getFullYear(), 0, 0)) / 864e5);
  const now = new Date();
  const plan = BOOKS.find(b => b.calendar && now.getMonth() + 1 === b.calendar.month &&
    now.getDate() >= b.calendar.firstDay && now.getDate() - b.calendar.firstDay < b.ideas.length);
  /* Today's idea: a date scheduled in Admin → Today's idea wins; otherwise a
     book's dated reading plan (e.g. Advent); otherwise one idea per day in rotation. */
  const sched = DAILY[todayKey(now)];
  const custom = sched && sched.type === "custom" && sched.title ? sched : null;
  const picked = sched && sched.type === "idea" ? ideaById(sched.ideaId) : null;
  const daily = custom || picked || (plan ? plan.ideas[now.getDate() - plan.calendar.firstDay] : ALL_IDEAS[Math.floor(day / 2) % ALL_IDEAS.length]);
  const dailyTag = custom || picked ? "Today’s idea" : plan ? (plan.unitLabel || "Idea") + " " + daily.n + " of " + plan.title : "Today’s idea";
  const [showDaily, setShowDaily] = useState(false);
  const [verse, setVerse] = useState(null);
  const totalDone = Object.keys(state.completed).length;
  const reflections = Object.values(state.journal).filter(j => (j.thought || j.response || "").trim()).length;

  const H = PAGES.home || {};
  /* "What are you thinking about?": book questions (headlines ending in "?"),
     4 picked at random on each visit. The first render is fixed so the static
     page and the app agree; the shuffle happens straight after. */
  const asked = BOOKS.filter(b => b.status !== "draft" && /\?\s*$/.test(String(b.headline || "").trim()));
  const [qs, setQs] = useState(asked.slice(0, 4));
  useEffect(() => { setQs([...asked].sort(() => Math.random() - .5).slice(0, 4)); }, []);

  /* Admin → Today’s idea → “Show on the home page” (settings.showDaily, default on). */
  const showCarousel = !SETTINGS || SETTINGS.showDaily !== false;
  return <div className="fade">
    <section className="hero brandhero">
      <div>
        <p className="greet">{H.eyebrow || "Future Tense · Everyday Theology"}</p>
        <h1>{H.title || "Big ideas. Bite-sized reads."}</h1>
        <p>{H.text || "Ten minutes a day."}</p>
        <a className="btn btn-light" href={href("/books/")}>{H.button || "Start reading"}<Icon name="arrow" /></a>
      </div>
      <div className="hero-fan" aria-hidden="true">
        {NEWEST.slice(0, 3).map((b, i) => <div key={b.id} className={"fan f" + i}>{b.cover ? <img src={assetUrl(b.cover)} alt="" /> : <BookCover book={b} />}</div>)}
      </div>
    </section>

    <div className={"home-grid" + (showCarousel ? "" : " solo")}>
      <div className="home-left">
      <InstallCard />
      <div className="card">
        <h3 style={{ fontSize: 18 }}>Continue reading</h3>
        <p className="muted small" style={{ margin: "4px 0 14px" }}>
          {book.unitLabel || "Idea"} {pos + 1} of {s.total}: {book.ideas[pos].title}
        </p>
        <ProgressBar value={s.pct} />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12 }}>
          <span className="small muted">{s.done} of {s.total} ideas complete</span>
          <button className="linkbtn" onClick={() => openIdea(book.id, pos)}>Resume</button>
        </div>
        <div className="stats">
          <div className="stat"><b>{totalDone}</b><span>Ideas read</span></div>
          <div className="stat"><b>{Object.keys(state.saved).length}</b><span>Saved</span></div>
          <div className="stat"><b>{reflections}</b><span>Reflections</span></div>
        </div>
      </div>
      </div>
      {showCarousel && <TodayCarousel state={state} openIdea={openIdea} openCustom={c => setShowDaily(c)} />}
    </div>

    {showDaily && <Sheet onClose={() => setShowDaily(false)} label={showDaily.title}>
      <div className="sheet-head">
        <div><span className="small muted">Today’s idea{showDaily.ref ? " · " + showDaily.ref : ""}</span><h2 style={{ fontSize: 26 }}>{showDaily.title}</h2></div>
        <button className="iconbtn" onClick={() => setShowDaily(false)} aria-label="Close"><Icon name="x" /></button>
      </div>
      <Markdown source={showDaily.text} />
      <ScriptureRef refText={showDaily.ref} onOpen={setVerse} />
      {showDaily.question && <div className="question"><div className="q-l">Reflect</div><Rich source={showDaily.question} /></div>}
    </Sheet>}
    {verse && <VersePopup refText={verse} onClose={() => setVerse(null)} />}

    {qs.length > 0 && <section className="hsec">
      <h2>What are you thinking about?</h2><p className="muted">Pick a question. Each one opens a short book.</p>
      <div className="qgrid">{qs.map(b => <button key={b.id} className="qcard" onClick={() => openBook(b)}>
        <span className="qi"><Icon name="question" /></span>
        <span className="qt"><b>{b.headline.trim()}</b><span className="muted small">{b.title}</span></span>
        <span className="qa"><Icon name="arrow" /></span>
      </button>)}</div>
    </section>}

    <section className="hsec">
      <div className="hsec-h"><div><h2>Discover your next read</h2><p className="muted">Our newest books.</p></div><a className="morelink" href={href("/books/")}>All books<Icon name="arrow" /></a></div>
      <div className="newest">{NEWEST.slice(0, 3).map(b => <button key={b.id} className="nb" onClick={() => openBook(b)}>
        <span className="nb-cover">{b.cover ? <img src={assetUrl(b.cover)} alt="" /> : <BookCover book={b} />}</span>
        <span className="nb-body"><span className="newtag">New</span><b>{b.title}</b>{b.headline && <span className="muted small">{b.headline}</span>}<span className="nb-go">Start Reading<Icon name="arrow" /></span></span>
      </button>)}</div>
    </section>


    <section className="hsec">
    <div className="hsec-h lib-h"><h2>From the library</h2><a className="morelink" href={href("/books/")}>Browse all<Icon name="arrow" /></a></div>
    <div className="shelf">
      {BOOKS.map(b => <div key={b.id} className="bookitem">
        <BookCover book={b} onClick={() => openBook(b)} />
        <div className="meta"><b>{b.title}</b></div>
      </div>)}
    </div>
    </section>

    <section className="hsec">
      <h2>Your Reading Journey</h2><p className="muted">Explore each idea in four easy steps.</p>
      <div className="howgrid">{[["book", "Read", "One short idea, about ten minutes."], ["idea", "Reflect", "A question to think it through."], ["feet", "Apply", "One small step for today."], ["heart", "Pray", "A short prayer to close."]].map(([i, t, d]) =>
        <div key={t} className="how"><span className="how-i"><Icon name={i} /></span><b>{t}</b><span className="muted small">{d}</span></div>)}</div>
    </section>


    {SHOW_HOME_BLOG && POSTS.length > 0 && <section className="hsec">
      <div className="hsec-h lib-h"><h2>From the blog</h2><a className="morelink" href={href("/blog/")}>All posts<Icon name="arrow" /></a></div>
      <div className="homeposts">{POSTS.slice(0, 3).map(p => <a key={p.slug} className="hpost" href={href(postPath(p.slug))}>
        <span className="hpost-body">
          <span className="small muted">{fmtDate(p.date)} · {readMins(p.body)} min read</span>
          <b>{p.title}</b>
          {p.excerpt && <span className="muted small">{p.excerpt}</span>}
          <span className="nb-go">Read post<Icon name="arrow" /></span>
        </span>
      </a>)}</div>
    </section>}
  </div>;
}

