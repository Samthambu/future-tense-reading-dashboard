import { useState, useMemo, useRef } from "react";
import { Icon } from "../ui";
import { Field, Text, Area, ImageField, Section, RichText } from "./fields";
import { href } from "../../lib/links";
import { slugify } from "../../lib/content";
import { assetUrl } from "../../data/books";
import { prepareImage, registerAsset } from "../../lib/admin/images";

/* Admin → Buy page (content/buy.json): the hero text and its three covers,
   the book covers in the order they show, and the "How to order" steps. */
const HERO_SLOTS = ["Left", "Front (middle)", "Right"];

/* Small "Change cover" button for a row (same image handling as the other uploads). */
function CoverButton({ name, onChange, setUploads, toast, disabled }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      const img = await prepareImage(f, "cover");
      const file = (name || "cover").replace(/[^a-z0-9-]/gi, "-").toLowerCase().slice(0, 50) + "-" + Date.now().toString(36) + "." + img.ext;
      const repoPath = "public/uploads/buy/" + file;
      registerAsset(repoPath, img.dataUrl);
      setUploads(u => ({ ...u, [repoPath]: { base64: img.base64, dataUrl: img.dataUrl } }));
      onChange("/uploads/buy/" + file);
      toast("Cover ready (" + Math.round(img.bytes / 1024) + " KB). Save to publish it.");
    } catch (err) { toast(err.message || "Couldn’t read that image."); }
    setBusy(false);
  };
  return <>
    <button type="button" className="abtn sm" disabled={busy || disabled} onClick={() => input.current.click()}><Icon name="image" />{busy ? "Preparing…" : "Change cover"}</button>
    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={pick} />
  </>;
}

export function BuyAdmin({ ctx }) {
  const { files, toast, save } = ctx;
  const original = files["content/buy.json"] || {};
  const start = () => JSON.parse(JSON.stringify({ books: [], hero: [], steps: [], ...original }));
  const initial = useMemo(() => JSON.stringify(start()), []);
  const [form, setForm] = useState(start);
  const [uploads, setUploads] = useState({});
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(null);         // { title, cover } for a new book
  const [del, setDel] = useState(null);
  const [dragId, setDragId] = useState(null);
  const listRef = useRef(null);
  const justDragged = useRef(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const books = form.books || [];
  const dirty = JSON.stringify(form) !== initial;
  const urlOk = u => !u || /^https:\/\//i.test(u.trim());

  const setBooks = fn => setForm(f => ({ ...f, books: fn(f.books || []) }));
  const move = (i, d) => { if (i + d < 0 || i + d >= books.length) return; setBooks(a => { a = [...a]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); return a; }); };
  const setBook = (id, k, v) => setBooks(a => a.map(b => b.id === id ? { ...b, [k]: v } : b));
  const removeBook = id => { setBooks(a => a.filter(b => b.id !== id)); setForm(f => ({ ...f, hero: (f.hero || []).map(h => h === id ? "" : h) })); setDel(null); };
  const addBook = () => {
    const title = (adding.title || "").trim();
    if (!title) { toast("Give the book a title."); return; }
    if (!adding.cover) { toast("Upload the cover first."); return; }
    let id = slugify(title) || "book", n = 2;
    while (books.some(b => b.id === id)) id = slugify(title) + "-" + n++;
    setBooks(a => [...a, { id, title, cover: adding.cover }]);
    setAdding(null);
  };
  const setHero = (i, id) => setForm(f => { const h = [...(f.hero || [])]; while (h.length < 3) h.push(""); h[i] = id; return { ...f, hero: h }; });
  const setStep = (i, k, v) => setForm(f => { const s = [...(f.steps || [])]; while (s.length < 3) s.push({ title: "", text: "" }); s[i] = { ...s[i], [k]: v }; return { ...f, steps: s }; });

  /* Drag and drop, as in Books: drag a row with the mouse, or the dotted handle
     on touch screens; the handle also moves with the up/down arrow keys. */
  const startDrag = (e, id, viaHandle) => {
    if (busy || (e.pointerType !== "mouse" && !viaHandle) || e.button > 0) return;
    if (!viaHandle && e.target.closest("button, input, select, textarea, label, a")) return;
    if (viaHandle) e.preventDefault();
    const d = { y: e.clientY, moved: false };
    d.onMove = ev => {
      if (!d.moved && Math.abs(ev.clientY - d.y) < 6) return;
      if (!d.moved) { d.moved = true; setDragId(id); document.body.classList.add("dragging-row"); }
      ev.preventDefault();
      const rows = [...listRef.current.querySelectorAll("[data-id]")];
      const over = rows.find(r => { const b = r.getBoundingClientRect(); return ev.clientY >= b.top && ev.clientY <= b.bottom; });
      const target = over && over.dataset.id;
      if (target && target !== id) setBooks(a => { a = [...a]; const to = a.findIndex(b => b.id === target), from = a.findIndex(b => b.id === id); const [x] = a.splice(from, 1); a.splice(to, 0, x); return a; });
      if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
    };
    d.onUp = () => {
      window.removeEventListener("pointermove", d.onMove); window.removeEventListener("pointerup", d.onUp); window.removeEventListener("pointercancel", d.onUp);
      document.body.classList.remove("dragging-row");
      if (d.moved) { justDragged.current = true; setTimeout(() => { justDragged.current = false; }, 50); }
      setDragId(null);
    };
    window.addEventListener("pointermove", d.onMove, { passive: false });
    window.addEventListener("pointerup", d.onUp); window.addEventListener("pointercancel", d.onUp);
  };

  const doSave = async () => {
    if (!urlOk(form.url)) { toast("The order link must start with https://"); return; }
    if (adding) { toast("Finish adding the new book, or cancel it."); return; }
    setBusy(true);
    try {
      const clean = { ...form, hero: (form.hero || []).filter(id => books.some(b => b.id === id)) };
      const used = JSON.stringify(clean);
      await save([{ path: "content/buy.json", json: clean },
        ...Object.entries(uploads).filter(([p]) => used.includes(p.replace(/^public/, ""))).map(([path, u]) => ({ path, ...u }))], "Update Buy page");
      setForm(clean); setUploads({}); toast(ctx.saveNote);
    } catch (e) { toast(e.message); }
    setBusy(false);
  };

  const hero = [0, 1, 2].map(i => (form.hero || [])[i] || "");
  const steps = [0, 1, 2].map(i => (form.steps || [])[i] || { title: "", text: "" });

  return <div className="aedit">
    <div className="ahead sticky">
      <div><h1>Buy page</h1><p className="muted">{books.length} book covers · <a href={href("/buy/")} target="_blank" rel="noopener noreferrer">View page</a></p></div>
      <div className="ahead-actions">
        {dirty && <button className="abtn ghost" onClick={() => { setForm(JSON.parse(initial)); setUploads({}); setAdding(null); }} disabled={busy}>Discard changes</button>}
        <button className="abtn primary" onClick={doSave} disabled={busy || !dirty}>{busy ? "Saving…" : "Save Buy page"}</button>
      </div>
    </div>

    <Section title="Top banner">
      <div className="agrid">
        <Field label="Headline"><Text value={form.title || ""} onChange={v => set("title", v)} /></Field>
        <Field label="Button text" hint="Used for both buttons on the page."><Text value={form.button || ""} onChange={v => set("button", v)} /></Field>
      </div>
      <Field label="Text under the headline"><RichText rows={2} value={form.text || ""} onChange={v => set("text", v)} /></Field>
      <Field label="Order link" hint="Where the buttons go, e.g. your WhatsApp catalogue. Must start with https://">
        <Text value={form.url || ""} onChange={v => set("url", v.trim())} placeholder="https://wa.me/c/…" />
      </Field>
      {!urlOk(form.url) && <div className="anote warn">This link must start with https://</div>}
      <Field label="Banner covers" hint="Pick three books and where each one sits. The middle one is in front.">
        <div className="herosel">{HERO_SLOTS.map((label, i) => {
          const b = books.find(x => x.id === hero[i]);
          return <div key={i} className={"hs" + (i === 1 ? " front" : "")}>
            <div className="hs-img">{b ? <img src={assetUrl(b.cover)} alt="" /> : <span className="muted small">None</span>}</div>
            <span className="small"><b>{label}</b></span>
            <select className="ai" value={hero[i]} onChange={e => setHero(i, e.target.value)} aria-label={"Banner cover: " + label}>
              <option value="">None</option>
              {books.map(x => <option key={x.id} value={x.id}>{x.title}</option>)}
            </select>
          </div>;
        })}</div>
      </Field>
    </Section>

    <Section title="Book covers">
      <div className="agrid">
        <Field label="Heading"><Text value={form.collectionTitle || ""} onChange={v => set("collectionTitle", v)} /></Field>
        <Field label="Line under the heading"><Text value={form.collectionLead || ""} onChange={v => set("collectionLead", v)} /></Field>
      </div>
      <p className="af-hint" style={{ margin: "4px 0 10px" }}>Drag the covers into the order they should appear on the page (left to right, row by row). On a phone, drag by the dotted handle. Titles aren’t shown on the page; they’re used for the banner choices and for screen readers.</p>
      <div className="alist" ref={listRef}>{books.map((b, i) => <div key={b.id} data-id={b.id} className={"arow-wrap can-drag" + (dragId === b.id ? " is-dragging" : "")}>
        <div className="ord">
          <span className="ord-n">{i + 1}</span>
          <button className="grip" onPointerDown={e => startDrag(e, b.id, true)} disabled={busy}
            onKeyDown={e => { if (e.key === "ArrowUp") { e.preventDefault(); move(i, -1); } if (e.key === "ArrowDown") { e.preventDefault(); move(i, 1); } }}
            aria-label={"Reorder " + b.title + ", position " + (i + 1) + " of " + books.length + ". Drag, or use the up and down arrow keys."}><Icon name="grip" /></button>
        </div>
        <div className="arow buyrow" onPointerDown={e => startDrag(e, b.id, false)}>
          <img className="buyrow-img" src={assetUrl(b.cover)} alt="" draggable="false" />
          <div className="arow-main">
            <input className="ai" value={b.title} onChange={e => setBook(b.id, "title", e.target.value)} aria-label={"Title of book " + (i + 1)} />
            {hero.includes(b.id) && <span className="small muted">In the banner ({HERO_SLOTS[hero.indexOf(b.id)].toLowerCase()})</span>}
          </div>
          <div className="buyrow-act">
            <CoverButton name={b.id} onChange={v => setBook(b.id, "cover", v)} setUploads={setUploads} toast={toast} disabled={busy} />
            {del === b.id
              ? <span className="adel">Remove? <button className="abtn danger sm" onClick={() => removeBook(b.id)}>Yes</button> <button className="abtn ghost sm" onClick={() => setDel(null)}>No</button></span>
              : <button className="abtn ghost sm" onClick={() => setDel(b.id)} aria-label={"Remove " + b.title}><Icon name="x" />Remove</button>}
          </div>
        </div>
      </div>)}</div>
      {adding ? <div className="season-form" style={{ marginTop: 14 }}>
        <div className="agrid">
          <Field label="Cover"><ImageField value={adding.cover || ""} onChange={v => setAdding(a => ({ ...a, cover: v }))} kind="cover" folder="buy" name={slugify(adding.title || "") || "new-book"} uploads={uploads} setUploads={setUploads} toast={toast} aspect="2/3" /></Field>
          <Field label="Title"><Text value={adding.title || ""} onChange={v => setAdding(a => ({ ...a, title: v }))} placeholder="Book title" /></Field>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className="abtn primary" onClick={addBook}><Icon name="plus" />Add to the list</button>
          <button className="abtn ghost" onClick={() => setAdding(null)}>Cancel</button>
        </div>
        <p className="small muted" style={{ margin: 0 }}>It’s added at the end. Press “Save Buy page” to publish.</p>
      </div> : <button className="abtn" style={{ marginTop: 14 }} onClick={() => setAdding({ title: "", cover: "" })}><Icon name="plus" />Add a book cover</button>}
    </Section>

    <Section title="How to order">
      <Field label="Heading"><Text value={form.stepsTitle || ""} onChange={v => set("stepsTitle", v)} /></Field>
      {steps.map((s, i) => <div key={i} className="agrid">
        <Field label={"Step " + (i + 1)}><Text value={s.title} onChange={v => setStep(i, "title", v)} /></Field>
        <Field label={"Step " + (i + 1) + " text"}><Text value={s.text} onChange={v => setStep(i, "text", v)} /></Field>
      </div>)}
    </Section>
  </div>;
}
