import { Icon, Sheet } from "./ui";
import VERSES from "../data/verses.generated.json";
import { BIBLE_VERSION, parseRef, refKey, onlineUrl } from "../lib/scripture";

/* KJV marks words added by the translators with [brackets]; show them in italics. */
const Verse = ({ t }) => String(t).split(/(\[[^\]]*\])/).map((s, i) => s.startsWith("[") ? <i key={i}>{s.slice(1, -1)}</i> : s);

/* The scripture reference under an idea. Tapping it opens the verse(s). */
export function ScriptureRef({ refText, onOpen }) {
  if (!refText) return null;
  const ok = parseRef(refText).length > 0;
  if (!ok) return <div className="ref"><Icon name="book" />{refKey(refText)}</div>;
  return <button className="ref ref-btn" onClick={() => onOpen(refText)} aria-label={"Read " + refKey(refText)}>
    <Icon name="book" /><span>{refKey(refText)}</span><span className="ref-hint">Read verse<Icon name="right" /></span>
  </button>;
}

export function VersePopup({ refText, onClose }) {
  const key = refKey(refText);
  const passages = VERSES[key] || parseRef(key).map(p => ({ ...p, verses: [] }));
  return <Sheet onClose={onClose} label={key}>
    <div className="sheet-head">
      <div><span className="small muted">Scripture</span><h2 style={{ fontSize: 24 }}>{passages.map(p => p.label).join("; ") || key}</h2></div>
      <button className="iconbtn" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
    </div>
    <div className="verses">
      {passages.map((p, i) => <section key={i}>
        {passages.length > 1 && <h3>{p.label}</h3>}
        {p.verses.length
          ? <p>{p.verses.map(([n, t]) => <span key={n}><sup>{n}</sup><Verse t={t} /> </span>)}</p>
          : <p className="muted">This passage will appear here after the next update. You can read it online meanwhile.</p>}
        <a className="verse-more" href={onlineUrl(p)} target="_blank" rel="noopener noreferrer">Read {p.label} in context<Icon name="ext" /></a>
      </section>)}
    </div>
    <p className="bible-version">{BIBLE_VERSION.name} ({BIBLE_VERSION.short}) · {BIBLE_VERSION.note}</p>
  </Sheet>;
}
