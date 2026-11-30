import { useState, useEffect, useRef, useCallback } from "react";
import { PUBLISHER, TAGLINE, SITE_URL, CATEGORIES, BOOKS, ALL_IDEAS, ideaById, bookById, AVAILABLE } from "../data/books";
import { DAILY } from "../data/books";
import { InstallCard } from "./Pwa";
import { ReadingNow, booksInProgress } from "./ReadingNow";
import { BookCarousel } from "./Carousel";
import { todayKey } from "../lib/content";
import { Markdown, plainText } from "./site/Markdown";

const firstSentence = t => { const p = plainText(t); return (p.match(/^.*?[.!?](?=\s+[A-Z“"]|$)/) || [p])[0]; };
import { Icon, Brand, BookCover, ProgressBar, Sheet, bookStats, VIEWS } from "./ui";

export function Home({ state, go, openIdea, openBook }) {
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
  const totalDone = Object.keys(state.completed).length;
  const inProgress = booksInProgress(state);
  const reflections = Object.values(state.journal).filter(j => (j.thought || j.response || "").trim()).length;

  return <div className="fade">
    <ReadingNow state={state} openIdea={openIdea} openBook={openBook} go={go} />

    <InstallCard />
    <div className="grid2" style={{ marginTop: 16 }}>
      <div className="card">
        <h3 style={{ fontSize: 18 }}>Your reading</h3>
        <p className="muted small" style={{ margin: "4px 0 12px" }}>{inProgress.length ? inProgress.length + (inProgress.length === 1 ? " book" : " books") + " in progress" : "Pick a book to begin"}</p>
        {inProgress.slice(0, 3).map(b => { const st = bookStats(b, state); const p = state.position[b.id] || 0; return <button key={b.id} className="mini-row" onClick={() => openIdea(b.id, p)}>
          <span className="mini-t"><b>{b.title}</b><span className="small muted">{st.done} of {st.total} · {st.pct}%</span></span>
          <ProgressBar value={st.pct} />
        </button>; })}
        <div className="stats">
          <div className="stat"><b>{totalDone}</b><span>Ideas read</span></div>
          <div className="stat"><b>{Object.keys(state.saved).length}</b><span>Saved</span></div>
          <div className="stat"><b>{reflections}</b><span>Reflections</span></div>
        </div>
      </div>
      <div className="card daily">
        <span className="tag">{dailyTag}</span>
        <h3>{daily.title}</h3>
        <p style={{ margin: "0 0 10px", fontFamily: "var(--serif)" }}>{firstSentence(daily.text)}</p>
        <p className="small muted" style={{ margin: "0 0 14px" }}>{daily.ref}</p>
        <button className="btn btn-dark" onClick={() => custom ? setShowDaily(true) : openIdea(daily.bookId, daily.n - 1)}>Read today’s idea</button>
      </div>
    </div>

    {showDaily && <Sheet onClose={() => setShowDaily(false)} label={custom.title}>
      <div className="sheet-head">
        <div><span className="small muted">Today’s idea{custom.ref ? " · " + custom.ref : ""}</span><h2 style={{ fontSize: 26 }}>{custom.title}</h2></div>
        <button className="iconbtn" onClick={() => setShowDaily(false)} aria-label="Close"><Icon name="x" /></button>
      </div>
      <Markdown source={custom.text} />
      {custom.question && <div className="question"><div className="q-l">Reflect</div><p>{custom.question}</p></div>}
    </Sheet>}

    <BookCarousel state={state} openIdea={openIdea} openBook={openBook} />
  </div>;
}

