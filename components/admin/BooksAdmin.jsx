import { useState, useMemo, useRef } from "react";
import { Icon, BookCover } from "../ui";
import { Field, Text, Area, Select, Lines, ImageField, MarkdownEditor, Section, RichText } from "./fields";
import { SeoPanel } from "./SeoPanel";
import { can } from "../../lib/admin/roles";
import { slugify, whatsappUrl, formatPrice, STATUSES, todayKey } from "../../lib/content";
import { href } from "../../lib/links";
import { allSeasons, seasonLabel } from "../../lib/seasons";

const STATUS_LABEL = { available: "Live", soon: "Coming soon", draft: "Hidden draft" };
const blankBook = order => ({
  title: "", subtitle: "", headline: "", author: "", category: "", price: null, status: "draft",
  featured: false, sample: false, order, unitLabel: "", calendar: null, cover: "", coverAlt: "",
  palette: { bg: "#4A120B", fg: "#F5A536", sun: "#DA7028", sun2: "#FBE9C9" },
  blurb: "", description: "", seo: { title: "", description: "", keyword: "", image: "" }, ideas: [],
  added: todayKey()   /* used for "Discover your next read" (newest books) on the home page */
});
const blankIdea = () => ({ title: "", ref: "", text: "", question: "" });

export function StatusBadge({ s }) {
  return <span className={"abadge s-" + s}>{STATUS_LABEL[s] || s}</span>;
}

export function BooksAdmin({ ctx }) {
  const [editing, setEditing] = useState(null); // id, or "new"
  const [filter, setFilter] = useState("all");
  const [order, setOrder] = useState(null); // list of book ids while reordering
  const [busy, setBusy] = useState(false);
  const { content } = ctx;
  const canOrder = can(ctx.role, "books.status");
  const listRef = useRef(null);
  const drag = useRef(null);       // the drag in progress
  const justDragged = useRef(false);
  const [dragId, setDragId] = useState(null);
  if (editing) return <BookEditor ctx={ctx} id={editing === "new" ? null : editing} onDone={() => setEditing(null)} />;
  const ids = order || content.books.map(b => b.id);
  const ordered = ids.map(id => content.books.find(b => b.id === id)).filter(Boolean);
  const list = ordered.filter(b => filter === "all" || b.status === filter);
  const reorder = filter === "all" && canOrder;
  const move = (i, d) => { if (i + d < 0 || i + d >= ids.length) return; const a = [...ids]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); setOrder(a); };
  /* Drag and drop: with a mouse, drag the whole row; on touch screens, drag the
     handle on the left (so the list still scrolls normally). The handle also
     works with the keyboard: focus it and press the up/down arrow keys. */
  const startDrag = (e, id, viaHandle) => {
    if (!reorder || busy || (e.pointerType !== "mouse" && !viaHandle) || e.button > 0) return;
    if (viaHandle) e.preventDefault();
    const d = { id, y: e.clientY, moved: false };
    d.onMove = ev => {
      if (!d.moved && Math.abs(ev.clientY - d.y) < 6) return;
      if (!d.moved) { d.moved = true; setDragId(id); document.body.classList.add("dragging-row"); }
      ev.preventDefault();
      const rows = [...listRef.current.querySelectorAll("[data-id]")];
      const over = rows.find(r => { const b = r.getBoundingClientRect(); return ev.clientY >= b.top && ev.clientY <= b.bottom; })
        || (ev.clientY < rows[0].getBoundingClientRect().top ? rows[0] : ev.clientY > rows[rows.length - 1].getBoundingClientRect().bottom ? rows[rows.length - 1] : null);
      const target = over && over.dataset.id;
      if (target && target !== id) setOrder(prev => {
        const a = [...(prev || content.books.map(b => b.id))];
        const to = a.indexOf(target); a.splice(a.indexOf(id), 1); a.splice(to, 0, id); return a;
      });
      if (ev.clientY < 70) window.scrollBy(0, -14); else if (ev.clientY > window.innerHeight - 70) window.scrollBy(0, 14);
    };
    d.onUp = () => {
      window.removeEventListener("pointermove", d.onMove); window.removeEventListener("pointerup", d.onUp); window.removeEventListener("pointercancel", d.onUp);
      document.body.classList.remove("dragging-row");
      if (d.moved) { justDragged.current = true; setTimeout(() => { justDragged.current = false; }, 50); }
      setDragId(null); drag.current = null;
    };
    drag.current = d;
    window.addEventListener("pointermove", d.onMove, { passive: false });
    window.addEventListener("pointerup", d.onUp); window.addEventListener("pointercancel", d.onUp);
  };
  const openBook = id => {
    if (justDragged.current) return;
    if (order) { ctx.toast("Save or cancel the new order first."); return; }
    setEditing(id);
  };
  const saveOrder = async () => {
    setBusy(true);
    try {
      const changes = ordered.map((b, i) => ({ path: "content/books/" + b.id + ".json", json: { ...ctx.files["content/books/" + b.id + ".json"], order: i + 1 } }))
        .filter(c => ctx.files[c.path] && ctx.files[c.path].order !== c.json.order);
      if (changes.length) await ctx.save(changes, "Reorder books");
      setOrder(null); ctx.toast(changes.length ? ctx.saveNote : "Nothing changed.");
    } catch (e) { ctx.toast(e.message); }
    setBusy(false);
  };
  return <div>
    <div className="ahead">
      <div><h1>Books</h1><p className="muted">{content.books.length} books · {content.books.filter(b => b.status === "available").length} live</p></div>
      <button className="abtn primary" onClick={() => setEditing("new")}><Icon name="plus" />Add a book</button>
    </div>
    <div className="chips" style={{ marginBottom: 14 }}>
      {[["all", "All"], ...STATUSES.map(s => [s, STATUS_LABEL[s]])].map(([v, l]) =>
        <button key={v} className={"chip" + (filter === v ? " on" : "")} onClick={() => setFilter(v)}>{l}</button>)}
    </div>
    {reorder && <p className="af-hint" style={{ margin: "0 0 10px" }}>Drag books into the order they should appear across the site (library, home page and book lists), then save. The first live book is also the one new visitors see first. On a phone, drag by the dotted handle.</p>}
    {order && <div className="orderbar" role="status"><b>New order not saved yet</b><button className="abtn ghost sm" onClick={() => setOrder(null)} disabled={busy}>Cancel</button><button className="abtn primary sm" onClick={saveOrder} disabled={busy}>{busy ? "Saving…" : "Save order"}</button></div>}
    {list.length === 0 ? <div className="empty"><h3>No books here</h3><p>Add a book to get started.</p></div> :
      <div className="alist" ref={listRef}>{list.map((b, i) => <div key={b.id} data-id={b.id} className={"arow-wrap" + (dragId === b.id ? " is-dragging" : "") + (reorder ? " can-drag" : "")}>
        {reorder && <div className="ord">
          <span className="ord-n">{i + 1}</span>
          <button className="grip" onPointerDown={e => startDrag(e, b.id, true)} disabled={busy}
            onKeyDown={e => { if (e.key === "ArrowUp") { e.preventDefault(); move(i, -1); } if (e.key === "ArrowDown") { e.preventDefault(); move(i, 1); } }}
            aria-label={"Reorder " + b.title + ", position " + (i + 1) + " of " + list.length + ". Drag, or use the up and down arrow keys."}><Icon name="grip" /></button>
        </div>}
        <button className="arow" onClick={() => openBook(b.id)} onPointerDown={e => startDrag(e, b.id, false)}>
        <BookCover book={b} />
        <div className="arow-main">
          <b>{b.title}</b>
          <span className="small muted">{[b.category, b.author, b.ideas.length + " ideas", ...(b.seasons || []).map(id => seasonLabel(id, ctx.content.settings.seasons))].filter(Boolean).join(" · ")}</span>
        </div>
        <span className="arow-price">{formatPrice(b.price, ctx.content.settings.currency) || <span className="muted small">No price</span>}</span>
        <StatusBadge s={b.status} />
        <Icon name="right" />
      </button></div>)}</div>}
  </div>;
}

function BookEditor({ ctx, id, onDone }) {
  const { content, role, toast, save } = ctx;
  const settings = content.settings;
  const original = id ? ctx.files["content/books/" + id + ".json"] : null;
  const [form, setForm] = useState(() => JSON.parse(JSON.stringify(original || blankBook(content.books.length + 1))));
  const [slug, setSlug] = useState(id || "");
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [uploads, setUploads] = useState({});
  const [open, setOpen] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [delIdea, setDelIdea] = useState(null);
  const initial = useMemo(() => JSON.stringify(original || blankBook(content.books.length + 1)), []);
  const dirty = JSON.stringify(form) !== initial || !id;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setTitle = v => { set("title", v); if (!slugTouched) setSlug(slugify(v)); };
  const canStatus = can(role, "books.status");
  const cats = [...new Set([...(settings.categories || []), form.category].filter(Boolean))];
  const ideas = form.ideas || [];
  const setIdea = (i, k, v) => set("ideas", ideas.map((x, j) => j === i ? { ...x, [k]: v } : x));
  const moveIdea = (i, d) => { const a = [...ideas]; const [x] = a.splice(i, 1); a.splice(i + d, 0, x); set("ideas", a); setOpen(i + d); };

  const problems = [];
  if (!form.title.trim()) problems.push("Add a title.");
  (form.ads || []).forEach((ad, k) => {
    if (!ad.image) problems.push("Ad " + (k + 1) + " needs an image (or remove it).");
    if (ad.url && !/^https:\/\//i.test(ad.url)) problems.push("Ad " + (k + 1) + "’s link must start with https://");
  });
  if (!id && !/^[a-z0-9][a-z0-9-]*$/.test(slug)) problems.push("Add a page address using lowercase letters, numbers and hyphens.");
  if (!id && content.books.some(b => b.id === slug)) problems.push("Another book already uses the address /books/" + slug + "/.");
  if (!form.category) problems.push("Choose a category.");
  if (form.price !== null && form.price !== "" && (isNaN(Number(form.price)) || Number(form.price) < 0)) problems.push("Price must be a number.");
  if (form.status === "available" && !ideas.length) problems.push("A live book needs at least one reading idea. Use “Coming soon” until ideas are added.");
  ideas.forEach((x, i) => { if (!x.title.trim() || !x.text.trim()) problems.push("Idea " + (i + 1) + " needs a title and text."); });

  const doSave = async () => {
    if (problems.length) { toast(problems[0]); return; }
    setBusy(true);
    try {
      const data = { ...form, price: form.price === "" || form.price === null ? null : Number(form.price) };
      const used = JSON.stringify(data);
      const changes = [{ path: "content/books/" + slug + ".json", json: data },
        ...Object.entries(uploads).filter(([p]) => used.includes(p.replace(/^public/, ""))).map(([path, u]) => ({ path, ...u }))];
      await save(changes, (id ? "Update" : "Add") + " book: " + data.title);
      toast(ctx.saveNote);
      onDone();
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const doDelete = async () => {
    setBusy(true);
    try { await save([{ path: "content/books/" + id + ".json", delete: true }], "Delete book: " + form.title); toast("Book deleted."); onDone(); }
    catch (e) { toast(e.message); setBusy(false); }
  };
  const preview = { ...form, id: slug || "new", ideas: [] };
  const wa = whatsappUrl(settings, { title: form.title || "Book title", whatsappProduct: form.whatsappProduct });

  return <div className="aedit">
    <div className="ahead sticky">
      <div>
        <button className="linkbtn" onClick={() => { if (!dirty) onDone(); else setLeaving(true); }}>← All books</button>
        <h1>{id ? form.title || "Untitled book" : "New book"}</h1>
      </div>
      <div className="ahead-actions">
        {id && form.status !== "draft" && <a className="abtn ghost" href={href("/books/" + id + "/")} target="_blank" rel="noopener"><Icon name="eye" />View page</a>}
        <button className="abtn primary" onClick={doSave} disabled={busy || (!dirty && !!id)}>{busy ? "Saving…" : id ? "Save changes" : "Save book"}</button>
      </div>
    </div>
    {leaving && <div className="anote warn">You have unsaved changes. <button className="abtn danger" onClick={onDone}>Discard them</button> <button className="abtn ghost" onClick={() => setLeaving(false)}>Keep editing</button></div>}
    {problems.length > 0 && dirty && <div className="anote warn">{problems.map((p, k) => <div key={k}>• {p}</div>)}</div>}

    <Section title="Book details">
      <div className="agrid">
        <Field label="Title" required><Text value={form.title} onChange={setTitle} maxLength={120} /></Field>
        <Field label="Page address" hint={id ? "Fixed once the book is created, so links and readers’ progress keep working." : "Used in the link: /books/" + (slug || "your-book") + "/"}>
          <div className="aprefix"><span>/books/</span><input className="ai" value={slug} disabled={!!id} onChange={e => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} /></div>
        </Field>
        <Field label="Headline" hint="One punchy line shown under the title on the book page."><Text value={form.headline} onChange={v => set("headline", v)} maxLength={140} placeholder="e.g. Twenty-five days to rediscover Christmas" /></Field>
        <Field label="Subtitle"><Text value={form.subtitle} onChange={v => set("subtitle", v)} maxLength={120} /></Field>
        <Field label="Author"><Text value={form.author} onChange={v => set("author", v)} maxLength={80} /></Field>
        <Field label="Category" required><Select value={form.category} onChange={v => set("category", v)} options={[["", "Choose…"], ...cats.map(c => [c, c])]} /></Field>
        <Field label={"Price (" + (settings.currency || "INR") + ")"} hint="Leave empty to hide the price."><Text type="number" min="0" step="1" value={form.price ?? ""} onChange={v => set("price", v === "" ? null : v)} placeholder="e.g. 299" /></Field>
        <Field label="Status" hint={canStatus ? "Hidden drafts don’t appear anywhere on the site." : "Only an admin can make a book live or hide it."}>
          <Select value={form.status} onChange={v => set("status", v)} disabled={!canStatus} options={STATUSES.map(s => [s, STATUS_LABEL[s]])} />
        </Field>
      </div>
      <label className="acheck"><input type="checkbox" checked={!!form.sample} onChange={e => set("sample", e.target.checked)} /> Show a “Sample content” label on the reading cards</label>
      <Field label="Seasons for Today’s idea" hint="During a ticked season, the automatic Today’s idea is picked only from books ticked for it. Outside its seasons, a ticked book isn’t auto-posted. Leave all empty for all-year books. Add your own seasons in Today’s idea.">
        <div className="aseasons">{allSeasons(settings.seasons).map(s => <label key={s.id} className="acheck">
          <input type="checkbox" checked={(form.seasons || []).includes(s.id)} onChange={e => set("seasons", e.target.checked ? [...(form.seasons || []), s.id] : (form.seasons || []).filter(x => x !== s.id))} />
          {s.label} <span className="muted small">({s.hint})</span></label>)}</div>
      </Field>
    </Section>

    <Section title="Cover">
      <div className="acover">
        <div>
          <Field label="Cover image" hint="Upload the front cover (portrait, about 2:3). It’s resized automatically.">
            <ImageField value={form.cover} onChange={v => set("cover", v)} kind="cover" folder="covers" name={slug} uploads={uploads} setUploads={setUploads} toast={toast} aspect="2/3" />
          </Field>
          <Field label="Cover alt text" hint="Describes the cover for screen readers and Google Images."><Text value={form.coverAlt} onChange={v => set("coverAlt", v)} placeholder={form.title ? form.title + " book cover" : ""} /></Field>
          {!form.cover && <Field label="Colours for the designed cover" hint="Used when there’s no cover image.">
            <div className="acolors">{[["bg", "Background"], ["fg", "Title"], ["sun", "Circle"], ["sun2", "Small circle"]].map(([k, l]) =>
              <label key={k}><input type="color" value={(form.palette || {})[k] || "#000000"} onChange={e => set("palette", { ...form.palette, [k]: e.target.value })} />{l}</label>)}</div>
          </Field>}
        </div>
        <div className="acover-prev"><span className="small muted">Preview</span><BookCover book={preview} large /></div>
      </div>
    </Section>

    <Section title="Description">
      <Field label="Short description" count={form.blurb} max={220} hint="One or two sentences for book cards and the library.">
        <RichText value={form.blurb} onChange={v => set("blurb", v)} rows={3} />
      </Field>
      <Field label="Full description" hint="Shown on the book page under “About this book”. Aim for 150+ words for SEO.">
        <MarkdownEditor value={form.description || ""} onChange={v => set("description", v)} rows={10} uploads={uploads} setUploads={setUploads} toast={toast} folder="books" name={slug}
          placeholder={"Who is this book for? What will readers take away?\n\n## What’s inside\n- …"} />
      </Field>
    </Section>

    <Section title="Book now button">
      <Field label="WhatsApp catalogue item (optional)" hint="In WhatsApp Business, open this book in your catalogue, tap Share → Copy link, and paste it here (it starts with https://wa.me/p/). Leave empty to open your whole catalogue.">
        <Text value={form.whatsappProduct} onChange={v => set("whatsappProduct", v.trim())} placeholder="https://wa.me/p/…" />
      </Field>
      {form.whatsappProduct && !/^https:\/\/wa\.me\/p\//i.test(form.whatsappProduct) && <div className="anote warn">This doesn’t look like a WhatsApp catalogue item link. It should start with https://wa.me/p/</div>}
      <div className="anote">{wa ? <><b>Book now opens:</b> <a href={wa} target="_blank" rel="noopener noreferrer" className="wrap">{wa}</a></> : "Add a WhatsApp link in Settings to show the Book now button."}</div>
    </Section>

    <Section title={"Reading ideas (" + ideas.length + ")"} aside={<div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}><button className="abtn" onClick={() => set("ads", [...(form.ads || []), { image: "", url: "" }])}><Icon name="plus" />Add Ad</button><button className="abtn" onClick={() => { set("ideas", [...ideas, blankIdea()]); setOpen(ideas.length); }}><Icon name="plus" />Add idea</button></div>}>
      <Field label="Name for each reading" hint="e.g. “Day” for a daily plan. Leave empty for “Idea”.">
        <Text value={form.unitLabel} onChange={v => set("unitLabel", v)} placeholder="Idea" style={{ maxWidth: 220 }} />
      </Field>
      {ideas.length > 0 && <p className="af-hint">Moving or deleting ideas in a live book changes readers’ saved progress for that book.</p>}
      <div className="ideas">{ideas.map((x, i) => <div key={i} className={"idea" + (open === i ? " open" : "")}>
        <div className="idea-h">
          <button className="idea-t" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
            <span className="idea-n">{i + 1}</span><b>{x.title || "Untitled idea"}</b><span className="small muted">{x.ref}</span>
          </button>
          <button className="iconbtn sm" onClick={() => moveIdea(i, -1)} disabled={i === 0} aria-label="Move up"><Icon name="up" /></button>
          <button className="iconbtn sm" onClick={() => moveIdea(i, 1)} disabled={i === ideas.length - 1} aria-label="Move down"><Icon name="down" /></button>
          {delIdea === i
            ? <><button className="abtn danger sm" onClick={() => { set("ideas", ideas.filter((_, j) => j !== i)); setOpen(null); setDelIdea(null); }}>Delete</button><button className="abtn ghost sm" onClick={() => setDelIdea(null)}>Cancel</button></>
            : <button className="iconbtn sm" onClick={() => setDelIdea(i)} aria-label="Delete idea"><Icon name="trash" /></button>}
        </div>
        {open === i && <div className="idea-b">
          <div className="agrid">
            <Field label="Title" required><Text value={x.title} onChange={v => setIdea(i, "title", v)} /></Field>
            <Field label="Bible reference"><Text value={x.ref} onChange={v => setIdea(i, "ref", v)} placeholder="e.g. John 1:14" /></Field>
            <Field label="Greek word (optional)"><Text value={x.greek} onChange={v => setIdea(i, "greek", v)} /></Field>
            <Field label="Section name (optional)"><Text value={x.part} onChange={v => setIdea(i, "part", v)} /></Field>
          </div>
          <Field label="Idea image (optional)" hint="A 16:9 creative for this idea, e.g. 1600 × 900. Shown on the home page’s Today’s idea card when this idea is posted; without one the book cover is used.">
            <ImageField value={x.image || ""} onChange={v => setIdea(i, "image", v)} kind="share" folder="ideas" name={slug + "-" + (i + 1)} uploads={uploads} setUploads={setUploads} toast={toast} aspect="16/9" fallback={form.cover || ""} fallbackLabel="Book cover (used now)" />
          </Field>
          <Field label="Text" required count={x.text || ""} hint={(x.text || "").trim().split(/\s+/).filter(Boolean).length + " words · aim for 50–80"}><RichText value={x.text} onChange={v => setIdea(i, "text", v)} rows={5} /></Field>
          <Field label="Reflection question"><RichText value={x.question} onChange={v => setIdea(i, "question", v)} rows={2} /></Field>
          <Field label="Apply (optional)" hint="One action per line."><Lines key={"p" + i} value={x.practice} onChange={v => setIdea(i, "practice", v)} /></Field>
          <Field label="Prayer (optional)"><RichText value={x.prayer} onChange={v => setIdea(i, "prayer", v)} rows={3} /></Field>
          <Field label="Extra journaling prompts (optional)" hint="One per line."><Lines key={"j" + i} value={x.prompts} onChange={v => setIdea(i, "prompts", v)} /></Field>
        </div>}
      </div>)}</div>

      {/* Ads: shown to readers after every 5 ideas, in this order (then repeating). */}
      <div className="adsadmin">
        <h3>Ads in this book</h3>
        <p className="af-hint">Readers see an ad after ideas 5, 10, 15… Ad 1 shows first, then Ad 2 and so on, starting again when they run out. Readers can tap it (if it has a link) and share it. {ideas.length <= 5 ? "This book has 5 ideas or fewer, so ads won’t show until it has more." : ""}</p>
        {(form.ads || []).length === 0 && <p className="muted small">No ads yet. Use “Add Ad” above.</p>}
        {(form.ads || []).map((ad, k) => <div key={k} className="adrow">
          <span className="idea-n">Ad {k + 1}</span>
          <div className="adrow-img"><ImageField value={ad.image || ""} onChange={v => set("ads", form.ads.map((x, j) => j === k ? { ...x, image: v } : x))} kind="share" folder="ads" name={slug + "-ad-" + (k + 1)} uploads={uploads} setUploads={setUploads} toast={toast} aspect="auto" /></div>
          <div className="adrow-main">
            <Field label="Link (optional)" hint="Where the ad goes when tapped. Must start with https://"><Text value={ad.url || ""} onChange={v => set("ads", form.ads.map((x, j) => j === k ? { ...x, url: v.trim() } : x))} placeholder="https://…" /></Field>
            {ad.url && !/^https:\/\//i.test(ad.url) && <div className="anote warn">This link must start with https://</div>}
            <div style={{ display: "flex", gap: 6 }}>
              <button className="iconbtn sm" onClick={() => { const a = [...form.ads]; [a[k - 1], a[k]] = [a[k], a[k - 1]]; set("ads", a); }} disabled={k === 0} aria-label="Move up"><Icon name="up" /></button>
              <button className="iconbtn sm" onClick={() => { const a = [...form.ads]; [a[k + 1], a[k]] = [a[k], a[k + 1]]; set("ads", a); }} disabled={k === form.ads.length - 1} aria-label="Move down"><Icon name="down" /></button>
              <button className="abtn ghost sm" onClick={() => set("ads", form.ads.filter((_, j) => j !== k))}><Icon name="trash" />Remove ad</button>
            </div>
          </div>
        </div>)}
      </div>
    </Section>

    <Section title="SEO">
      <SeoPanel kind="book" seo={form.seo} setSeo={v => set("seo", v)} title={form.title} slug={slug} path={"/books/" + (slug || "") + "/"}
        settings={settings} body={[form.headline, form.blurb, form.description].join("\n\n")} intro={[form.headline, form.blurb].filter(Boolean).join(" ")}
        imageAlt={form.coverAlt || (form.cover ? form.title + " book cover" : "")} hasImage={!!form.cover} uploads={uploads} setUploads={setUploads} toast={toast} />
    </Section>

    <div className="afoot">
      {id && can(role, "books.delete") && (!confirmDel
        ? <button className="abtn danger ghost" onClick={() => setConfirmDel(true)}><Icon name="trash" />Delete book</button>
        : <span className="adel">Delete “{form.title}” for good? <button className="abtn danger" onClick={doDelete} disabled={busy}>Yes, delete</button> <button className="abtn ghost" onClick={() => setConfirmDel(false)}>Keep it</button></span>)}
      <span style={{ flex: 1 }} />
      <button className="abtn primary" onClick={doSave} disabled={busy || (!dirty && !!id)}>{busy ? "Saving…" : id ? "Save changes" : "Save book"}</button>
    </div>
  </div>;
}
