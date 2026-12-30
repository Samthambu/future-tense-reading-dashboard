import { useState, useEffect, useRef, useCallback } from "react";
import { PUBLISHER, TAGLINE, SITE_URL, CATEGORIES, BOOKS, ALL_IDEAS, ideaById, bookById, AVAILABLE } from "../data/books";
import { Icon, Brand, BookCover, ProgressBar, Sheet, bookStats, VIEWS } from "./ui";
import { useReaderState } from "../lib/storage";
import { Home } from "./Home";
import { Library, BookSheet } from "./Library";
import { Explorer } from "./Explorer";
import { Stash } from "./Stash";
import { Journal, JournalEditor } from "./Journal";
import { Progress } from "./Progress";
import { Search } from "./Search";
import { href, BLOG_URL } from "../lib/links";
import { WhatsAppButton } from "./WhatsAppButton";
import { FootLinks } from "./site/SiteLayout";

export default function App() {
  const [state, update] = useReaderState();
  const initial = (location.hash || "").replace("#", "");
  /* "#read-<book>" opens a book; "#read-<book>/<n>" opens its idea n (used by shared links). */
  const [rBook, rN] = initial.startsWith("read-") ? initial.slice(5).split("/") : [];
  const readId = rBook && bookById(rBook) && bookById(rBook).ideas.length ? rBook : null;
  const readIdx = readId && rN ? Math.max(0, Math.min(bookById(readId).ideas.length - 1, (parseInt(rN, 10) || 1) - 1)) : null;
  const [view, setView] = useState(readId ? "explore" : VIEWS.some(v => v.id === initial) ? initial : "home");
  const [exBook, setExBook] = useState(readId || state.lastBook || AVAILABLE[0].id);
  const [exIndex, setExIndex] = useState(readIdx ?? state.position[readId || state.lastBook] ?? 0);
  const [bookSheet, setBookSheet] = useState(null);
  const [journalId, setJournalId] = useState(null);
  const [searching, setSearching] = useState(false);
  const [menu, setMenu] = useState(false);
  const [msg, setMsg] = useState(null);
  const tTimer = useRef(null);

  const toast = useCallback(m => { setMsg(m); clearTimeout(tTimer.current); tTimer.current = setTimeout(() => setMsg(null), 2400); }, []);

  useEffect(() => {
    const h = () => {
      const v = location.hash.replace("#", "");
      const [bid, num] = v.startsWith("read-") ? v.slice(5).split("/") : [];
      const b = bid && bookById(bid);
      if (b && b.ideas.length) { setExBook(b.id); setExIndex(num ? Math.max(0, Math.min(b.ideas.length - 1, (parseInt(num, 10) || 1) - 1)) : 0); setView("explore"); }
      else if (VIEWS.some(x => x.id === v)) setView(v); else if (!v) setView("home");
    };
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);

  // theme
  useEffect(() => {
    const el = document.documentElement;
    if (state.theme === "system") el.removeAttribute("data-theme"); else el.setAttribute("data-theme", state.theme);
  }, [state.theme]);
  const sysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  const isDark = state.theme === "dark" || (state.theme === "system" && sysDark);
  const toggleTheme = () => update(s => ({ ...s, theme: isDark ? "light" : "dark" }));

  const go = v => { setView(v); if (location.hash !== "#" + v) location.hash = v; window.scrollTo({ top: 0 }); };
  const openIdea = (bookId, idx) => { setExBook(bookId); setExIndex(idx); go("explore"); };
  const openBook = b => setBookSheet(b);

  /* Website pages: in the sidebar on desktop, and in the ☰ menu on phones. */
  const siteLinks = <>
    <a href={href("/books/")}><Icon name="book" />Library</a>
    <a href={BLOG_URL} target="_blank" rel="noopener noreferrer"><Icon name="blog" />Blog</a>
    <a href={href("/about/")}><Icon name="user" />About Me</a>
    <a href={href("/donate/")}><Icon name="heart" />Donate</a>
    <a href={href("/buy/")}><Icon name="cart" />Buy</a>
  </>;
  const nav = (cls) => VIEWS.map(v => <button key={v.id} className={cls + (view === v.id ? " on" : "")} onClick={() => go(v.id)} aria-current={view === v.id ? "page" : undefined}>
    <Icon name={v.icon} /><span>{cls === "sidebtn" ? (v.full || v.label) : v.label}</span>
  </button>);

  return <div className="shell">
    <aside className="side" aria-label="Main navigation">
      <Brand />
      {nav("sidebtn")}
      <div className="side-links">{siteLinks}{process.env.FT_PREVIEW && <a href="#admin"><Icon name="settings" />Admin</a>}</div>
      <div className="side-foot">{PUBLISHER}<br />{TAGLINE}</div>
    </aside>

    <main className="main">
      <header className="topbar">
        <Brand />
        <div style={{ flex: 1 }} />
        {process.env.FT_PREVIEW && <a className="admin-pill" href="#admin"><Icon name="settings" />Admin</a>}
        <button className="iconbtn" onClick={() => setSearching(true)} aria-label="Search"><Icon name="search" /></button>
        <button className="iconbtn" onClick={toggleTheme} aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}><Icon name={isDark ? "sun" : "moon"} /></button>
        <button className="iconbtn menu-btn" onClick={() => setMenu(true)} aria-label="Menu" aria-haspopup="dialog"><Icon name="menu" /></button>
      </header>

      {view === "home" && <Home state={state} go={go} openIdea={openIdea} openBook={openBook} />}
      {view === "library" && <Library state={state} openBook={openBook} />}
      {view === "explore" && <Explorer state={state} update={update} bookId={exBook} index={exIndex} setIndex={i => { setExIndex(i); window.scrollTo({ top: 0, behavior: "smooth" }); }} toast={toast} openJournal={setJournalId} />}
      {view === "stash" && <Stash state={state} update={update} openIdea={openIdea} toast={toast} />}
      {view === "journal" && <Journal state={state} openJournal={setJournalId} />}
      {view === "progress" && <Progress state={state} update={update} toast={toast} openIdea={openIdea} />}

      <footer className="foot">
        <span>© {new Date().getFullYear()} {PUBLISHER} | Digital Partner: ValamAI</span>
        <FootLinks />
      </footer>
    </main>

    <WhatsAppButton hidden={view === "explore"} />
    <nav className="bottomnav" aria-label="Main navigation">{nav("navbtn")}</nav>

    {bookSheet && <BookSheet book={bookSheet} state={state} onClose={() => setBookSheet(null)} openIdea={openIdea} />}
    {journalId && <JournalEditor ideaId={journalId} state={state} update={update} onClose={() => setJournalId(null)} toast={toast} />}
    {searching && <Search onClose={() => setSearching(false)} openIdea={openIdea} openBook={openBook} />}
    {menu && <Sheet onClose={() => setMenu(false)} label="Menu">
      <div className="sheet-head"><h2 style={{ fontSize: 22 }}>Menu</h2><button className="iconbtn" onClick={() => setMenu(false)} aria-label="Close"><Icon name="x" /></button></div>
      <nav className="menu-links" aria-label="Site">{siteLinks}</nav>
    </Sheet>}
    {msg && <div className="toast" role="status">{msg}</div>}
  </div>;
}

