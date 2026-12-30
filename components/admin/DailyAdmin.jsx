import { useState } from "react";
import { Icon } from "../ui";
import { Field, Text, Area, Select, Section, MarkdownEditor, ImageField, RichText } from "./fields";
import { todayKey } from "../../lib/content";
import { pickForDate } from "../../lib/daily";
import { seasonsFor, seasonLabel } from "../../lib/seasons";
import { SeasonsAdmin } from "./SeasonsAdmin";
import { assetUrl } from "../../data/books";
import { cardCount } from "../TodayCarousel";

/* Calendar for Today's idea. A scheduled date overrides the automatic choice
   (a book's dated plan such as Advent, otherwise a daily rotation). */
export function DailyAdmin({ ctx }) {
  const { content, toast, save } = ctx;
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [sel, setSel] = useState(todayKey());
  const daily = content.daily || {};
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploads, setUploads] = useState({});
  const books = content.books.filter(b => b.status !== "draft" && b.ideas.length);
  const ideaTitle = id => { const [b, n] = String(id).split(":"); const bk = content.books.find(x => x.id === b); const i = bk && bk.ideas[Number(n) - 1]; return i ? i.title + " · " + bk.title : "Missing idea"; };

  const entry = draft;
  const saved = daily[sel] || null;
  const now = todayKey();
  const dayOf = k => new Date(k + "T00:00:00");
  /* Green = already posted (today or earlier). Orange = scheduled for a future date. */
  const status = k => k <= now ? (dayOf(k) >= new Date(Date.now() - 180 * 864e5) ? "posted" : null) : daily[k] ? "scheduled" : null;
  const customS = content.settings.seasons || [];
  const shown = pickForDate(dayOf(sel), books, daily, customS);
  const shownBook = shown && shown.kind === "idea" ? content.books.find(b => b.id === shown.idea.bookId) : null;
  const startEdit = () => setDraft(saved ? { ...saved } : shown && shown.kind === "idea" ? { type: "idea", ideaId: shown.idea.id } : { type: "custom", title: "", text: "", ref: "", question: "" });
  const choose = d => { setSel(d); setDraft(null); };
  const keepImg = () => (draft && draft.image ? { image: draft.image } : {});
  const startCustom = () => setDraft({ type: "custom", title: "", text: "", ref: "", question: "", ...keepImg() });
  const startPick = () => setDraft({ type: "idea", ideaId: books[0] ? books[0].id + ":1" : "", ...keepImg() });
  const setD = (k, v) => setDraft(d => ({ ...(d || daily[sel]), [k]: v }));

  /* Number of cards in the home-page carousel, stored in settings.json. */
  const savedCount = cardCount({ ...content.settings, ...(ctx.files["content/settings.json"] || {}) });
  const [count, setCount] = useState(savedCount);
  const savedShow = ({ ...content.settings, ...(ctx.files["content/settings.json"] || {}) }).showDaily !== false;
  const [show, setShow] = useState(savedShow);
  const saveCount = async () => {
    setBusy(true);
    try {
      const cur = ctx.files["content/settings.json"] || content.settings;
      await save([{ path: "content/settings.json", json: { ...cur, dailyCards: count, showDaily: show } }], show !== savedShow ? "Today’s idea: " + (show ? "show on" : "hide from") + " home page" : "Today’s idea: show " + count + " card" + (count > 1 ? "s" : ""));
      toast(ctx.saveNote);
    } catch (e) { toast(e.message); }
    setBusy(false);
  };

  const persist = async (next, msg) => {
    setBusy(true);
    try {
      const used = JSON.stringify(next);
      await save([{ path: "content/daily.json", json: next },
        ...Object.entries(uploads).filter(([p]) => used.includes(p.replace(/^public/, ""))).map(([path, u]) => ({ path, ...u }))], msg);
      setDraft(null); setUploads({}); toast(ctx.saveNote);
    }
    catch (e) { toast(e.message); }
    setBusy(false);
  };
  const saveDay = () => {
    const d = entry;
    if (d.type === "custom" && (!d.title.trim() || !d.text.trim())) { toast("Add a title and the text."); return; }
    if (d.type === "idea" && !d.ideaId) { toast("Choose an idea."); return; }
    persist({ ...daily, [sel]: d }, "Today’s idea for " + sel);
  };
  const clearDay = () => { const n = { ...daily }; delete n[sel]; persist(n, "Clear Today’s idea for " + sel); };

  const y = month.getFullYear(), m = month.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  const cells = [...Array(first).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const key = d => y + "-" + String(m + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
  const plan = content.books.find(b => b.calendar && b.calendar.month === m + 1 && b.status !== "draft");
  const inS = seasonsFor(dayOf(sel), customS);
  const season = inS.find(x => books.some(b => (b.seasons || []).includes(x.id))) || inS[0] || null;
  const seasonBooks = season ? books.filter(b => (b.seasons || []).includes(season.id)) : [];

  return <div>
    <div className="ahead"><div><h1>Today’s idea</h1><p className="muted">Schedule the idea shown on the reading app’s home page for any date.</p></div></div>
    <div className="card cardsct">
      <label className="acheck showdaily"><input type="checkbox" checked={show} onChange={e => setShow(e.target.checked)} disabled={busy} /> <b>Show Today’s idea on the home page</b>
        <span className="muted small">{show ? "" : "Hidden: Continue reading uses the full width. Scheduling below still works."}</span></label>
      <div style={{ opacity: show ? 1 : .55 }}><b>Cards in the home-page carousel</b><p className="muted small">Today’s idea plus the most recent earlier ones (1–10).</p></div>
      <div className="stepper" role="group" aria-label="Number of cards">
        <button className="abtn" onClick={() => setCount(c => Math.max(1, c - 1))} disabled={count <= 1 || busy} aria-label="Fewer cards">−</button>
        <output aria-live="polite">{count}</output>
        <button className="abtn" onClick={() => setCount(c => Math.min(10, c + 1))} disabled={count >= 10 || busy} aria-label="More cards">+</button>
      </div>
      {(count !== savedCount || show !== savedShow) && <div style={{ display: "flex", gap: 8 }}>
        <button className="abtn primary" onClick={saveCount} disabled={busy}><Icon name="check" />Save</button>
        <button className="abtn ghost" onClick={() => { setCount(savedCount); setShow(savedShow); }} disabled={busy}>Cancel</button>
      </div>}
    </div>
    <div className="daily-wrap">
      <div className="cal">
        <div className="cal-h">
          <button className="iconbtn sm" onClick={() => setMonth(new Date(y, m - 1, 1))} aria-label="Previous month"><Icon name="left" /></button>
          <b>{month.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</b>
          <button className="iconbtn sm" onClick={() => setMonth(new Date(y, m + 1, 1))} aria-label="Next month"><Icon name="right" /></button>
        </div>
        <div className="cal-g">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => <span key={i} className="cal-dow">{d}</span>)}
          {cells.map((d, i) => d === null ? <span key={i} /> :
            (() => { const k = key(d), st = status(k); return <button key={i} className={"cal-d" + (k === sel ? " sel" : "") + (k === now ? " today" : "")} onClick={() => choose(k)} aria-label={d + (st ? ", " + st : "")}>
              {d}{st && <i className={st} />}
            </button>; })())}
        </div>
        <p className="small muted" style={{ margin: "10px 2px 0" }}><span className="cal-dot posted" />Posted <span className="cal-dot scheduled" style={{ marginLeft: 10 }} />Scheduled · click a date to see or edit it. Days without a schedule get a new idea from the books automatically every 2 days{plan ? " (this month " + plan.title + " runs its dated plan instead)" : ""}.</p>
        {season && <p className="small seasonnote">{seasonLabel(season.id, customS)} season{sel ? " (" + season.start.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + " – " + season.end.toLocaleDateString("en-IN", { day: "numeric", month: "short" }) + ")" : ""}: {seasonBooks.length ? "automatic ideas come from " + seasonBooks.map(b => b.title).join(", ") + "." : "no books are ticked for " + (inS.length > 1 ? "these seasons" : "this season") + " yet, so all-year books are used. Tick seasons on a book in Books."}</p>}
      </div>

      <div className="card">
        <p className="small muted" style={{ marginTop: 0 }}>{new Date(sel + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        {!entry && <>
          {(() => { const st = status(sel); return st ? <span className={"dstat " + st}>{st === "posted" ? (sel === now ? "Posted today" : "Posted") : "Scheduled"}</span> : <span className="dstat">Automatic</span>; })()}
          {shown && (saved || sel <= now) ? <div className="dview">
            {(shown.image || (shownBook && shownBook.cover)) && <img src={assetUrl(shown.image || shownBook.cover)} alt="" />}
            <div>
              <h3>{shown.idea.title}</h3>
              <p className="muted small">{shown.kind === "custom" ? "Written by you" + (shown.idea.ref ? " · " + shown.idea.ref : "") : (shownBook ? shownBook.title : "") + " · idea " + shown.idea.n}</p>
              <p className="muted small">{shown.source === "scheduled" ? "Set in this calendar." : shown.source === "plan" ? "From the book’s dated reading plan." : shown.source === "season" ? "Picked automatically for the " + seasonLabel(shown.season, customS) + " season." : "Picked automatically."}</p>
            </div>
          </div> : <p className="muted small">Nothing is scheduled, so the app will pick the idea itself{shown ? (shown.source === "season" ? " from the " + seasonLabel(shown.season, customS) + " books" : "") + " (currently: " + shown.idea.title + ")" : ""}.</p>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            {(saved || sel <= now) && shown ? <>
              <button className="abtn primary" onClick={startEdit}><Icon name="pen" />Edit</button>
              {saved && <button className="abtn ghost" onClick={clearDay} disabled={busy}>Make automatic</button>}
            </> : <>
              <button className="abtn" onClick={startPick} disabled={!books.length}><Icon name="book" />Pick from a book</button>
              <button className="abtn" onClick={startCustom}><Icon name="pen" />Write your own</button>
            </>}
          </div>
          {shown && shown.kind === "idea" && !saved && sel <= now && <p className="small muted" style={{ marginTop: 10 }}>Edit replaces this day’s idea with your choice. To change the idea’s own words, edit it in Books.</p>}
        </>}
        {entry && <>
          <div className="chips" style={{ marginBottom: 6 }}>
            <button className={"chip" + (entry.type === "idea" ? " on" : "")} onClick={startPick}>From a book</button>
            <button className={"chip" + (entry.type === "custom" ? " on" : "")} onClick={() => entry.type !== "custom" && startCustom()}>Write your own</button>
          </div>
          {entry.type === "idea" ? <>
            <Field label="Book"><Select value={(entry.ideaId || "").split(":")[0]} onChange={v => setD("ideaId", v + ":1")} options={books.map(b => [b.id, b.title])} /></Field>
            <Field label="Idea">{(() => { const b = books.find(x => x.id === (entry.ideaId || "").split(":")[0]); return b
              ? <Select value={entry.ideaId} onChange={v => setD("ideaId", v)} options={b.ideas.map(i => [i.id, i.n + ". " + i.title])} />
              : <p className="muted small">{ideaTitle(entry.ideaId)}</p>; })()}</Field>
            <Field label="Idea image (optional)" hint={entry.type === "idea" ? "A 16:9 creative for this idea, e.g. 1600 × 900. Shown on the Today’s idea card. Without one, the idea’s own image from Books is used, or else the book cover." : "A 16:9 creative for this idea, e.g. 1600 × 900. Shown on the Today’s idea card; without one the card uses the brand colours."}>
              <ImageField fallback={entry.type === "idea" ? (() => { const b = content.books.find(x => x.id === (entry.ideaId || "").split(":")[0]) || {}; const it = (b.ideas || []).find(x => x.id === entry.ideaId) || {}; return it.image || b.cover || ""; })() : ""}
                fallbackLabel={entry.type === "idea" ? "Used now" : ""} value={entry.image || ""} onChange={v => setD("image", v)} kind="share" folder="daily" name={"idea-" + sel} uploads={uploads} setUploads={setUploads} toast={toast} aspect="16/9" />
            </Field>
          </> : <>
            <Field label="Title" required><Text value={entry.title} onChange={v => setD("title", v)} /></Field>
            <Field label="Bible reference"><Text value={entry.ref} onChange={v => setD("ref", v)} /></Field>
            <Field label="Idea image (optional)" hint={entry.type === "idea" ? "A 16:9 creative for this idea, e.g. 1600 × 900. Shown on the Today’s idea card. Without one, the idea’s own image from Books is used, or else the book cover." : "A 16:9 creative for this idea, e.g. 1600 × 900. Shown on the Today’s idea card; without one the card uses the brand colours."}>
              <ImageField fallback={entry.type === "idea" ? (() => { const b = content.books.find(x => x.id === (entry.ideaId || "").split(":")[0]) || {}; const it = (b.ideas || []).find(x => x.id === entry.ideaId) || {}; return it.image || b.cover || ""; })() : ""}
                fallbackLabel={entry.type === "idea" ? "Used now" : ""} value={entry.image || ""} onChange={v => setD("image", v)} kind="share" folder="daily" name={"idea-" + sel} uploads={uploads} setUploads={setUploads} toast={toast} aspect="16/9" />
            </Field>
            <Field label="Text" required hint="The first sentence shows on the home card; the full text opens when readers tap it.">
              <MarkdownEditor value={entry.text || ""} onChange={v => setD("text", v)} rows={9} uploads={uploads} setUploads={setUploads} toast={toast} folder="daily" name={"idea-" + sel} placeholder={"Start with one clear sentence. It shows on the home card.\n\nThen go deeper. Use **bold**, lists, quotes or a ## subheading."} />
            </Field>
            <Field label="Reflection question"><RichText value={entry.question} onChange={v => setD("question", v)} rows={2} /></Field>
          </>}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 14 }}>
            <button className="abtn primary" onClick={saveDay} disabled={busy || !draft}>{busy ? "Saving…" : "Save"}</button>
            <button className="abtn ghost" onClick={() => { setDraft(null); setUploads({}); }}>Cancel</button>
          </div>
        </>}
      </div>
    </div>
    <SeasonsAdmin ctx={ctx} books={books} />
  </div>;
}
