import { useState, useMemo } from "react";
import { Icon } from "../ui";
import { Field, Text, Area, Select, ImageField, Section } from "./fields";
import { whatsappUrl, isWaCatalogue } from "../../lib/content";

export function SettingsAdmin({ ctx }) {
  const { files, toast, save } = ctx;
  const original = files["content/settings.json"] || {};
  const initial = useMemo(() => JSON.stringify(original), []);
  const [form, setForm] = useState(() => JSON.parse(JSON.stringify({ ...ctx.content.settings, ...original, seo: { ...ctx.content.settings.seo, ...(original.seo || {}) } })));
  const [uploads, setUploads] = useState({});
  const [busy, setBusy] = useState(false);
  const [newCat, setNewCat] = useState("");
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const setSeo = (k, v) => setForm(f => ({ ...f, seo: { ...f.seo, [k]: v } }));
  const dirty = JSON.stringify(form) !== initial;
  const inUse = c => ctx.content.books.filter(b => b.category === c).length;
  const waOk = /^https:\/\/(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com)\//i.test(form.whatsappLink || "");
  const sample = whatsappUrl(form, { title: "Advent Devotions" });

  const doSave = async () => {
    if (!form.siteName.trim()) { toast("Add the site name."); return; }
    if (!/^https:\/\/[^/]+/.test(form.siteUrl || "")) { toast("The site address must start with https://"); return; }
    if (form.whatsappLink && !/^https:\/\//.test(form.whatsappLink)) { toast("The WhatsApp link must start with https://"); return; }
    setBusy(true);
    try {
      const used = JSON.stringify(form);
      await save([{ path: "content/settings.json", json: form },
        ...Object.entries(uploads).filter(([p]) => used.includes(p.replace(/^public/, ""))).map(([path, u]) => ({ path, ...u }))], "Update site settings");
      toast(ctx.saveNote);
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const addCat = () => {
    const c = newCat.trim();
    if (!c) return;
    if ((form.categories || []).includes(c)) { toast("That category already exists."); return; }
    set("categories", [...(form.categories || []), c]); setNewCat("");
  };

  return <div className="aedit">
    <div className="ahead sticky">
      <div><h1>Settings</h1><p className="muted">Logo, WhatsApp ordering, categories and site-wide SEO.</p></div>
      <div className="ahead-actions"><button className="abtn primary" onClick={doSave} disabled={busy || !dirty}>{busy ? "Saving…" : "Save settings"}</button></div>
    </div>

    <Section title="Brand">
      <div className="agrid">
        <Field label="Logo" hint="Square works best (PNG with a transparent background). Leave empty to use the letter mark.">
          <ImageField value={form.logo} onChange={v => set("logo", v)} kind="logo" folder="brand" name="logo" uploads={uploads} setUploads={setUploads} toast={toast} aspect="1/1" />
        </Field>
        <div>
          <Field label="Site name" required><Text value={form.siteName} onChange={v => set("siteName", v)} /></Field>
          <Field label="Publisher name"><Text value={form.publisher} onChange={v => set("publisher", v)} /></Field>
          <Field label="Tagline"><Text value={form.tagline} onChange={v => set("tagline", v)} /></Field>
          <Field label="Site address" hint="Used for links in Google and the sitemap."><Text value={form.siteUrl} onChange={v => set("siteUrl", v)} /></Field>
        </div>
      </div>
    </Section>

    <Section title="Book now (WhatsApp)">
      <label className="acheck" style={{ marginBottom: 12 }}><input type="checkbox" checked={form.showBuyButtons !== false} onChange={e => set("showBuyButtons", e.target.checked)} /> <b>Show Book now / Buy Now buttons on the website</b></label>
      {form.showBuyButtons === false && <div className="anote" style={{ marginBottom: 12 }}>Hidden everywhere: book pages (button and “Order” card), the Books page, the Library book sheet, and the “Want to go deeper?” card after a book’s last idea. Tick the box and save to bring them all back.</div>}
      <div className="agrid">
        <Field label="WhatsApp link" hint={<>Your WhatsApp catalogue (<code>https://wa.me/c/91…</code>) or a chat link (<code>https://wa.me/91…</code>, country code + number). Each book can also link to its own catalogue item.</>}>
          <Text value={form.whatsappLink} onChange={v => set("whatsappLink", v.trim())} placeholder="https://wa.me/91XXXXXXXXXX" />
        </Field>
        <Field label="Message" hint={isWaCatalogue(form.whatsappLink) ? "Not used: WhatsApp catalogue links open the catalogue without a message." : "{title} is replaced with the book’s title."}><Text value={form.whatsappMessage} onChange={v => set("whatsappMessage", v)} disabled={isWaCatalogue(form.whatsappLink)} /></Field>
        <Field label="Currency"><Select value={form.currency} onChange={v => set("currency", v)} options={[["INR", "INR (₹)"], ["USD", "USD ($)"], ["GBP", "GBP (£)"], ["EUR", "EUR (€)"]]} /></Field>
      </div>
      {form.whatsappLink === "https://wa.me/910000000000" && <div className="anote warn">This is a placeholder number. Replace it with your real WhatsApp link before going live.</div>}
      {form.whatsappLink && !waOk && <div className="anote warn">This doesn’t look like a WhatsApp link. It should start with https://wa.me/</div>}
      {sample && <div className="anote"><b>Test:</b> <a href={sample} target="_blank" rel="noopener noreferrer">{isWaCatalogue(form.whatsappLink) ? "Open your WhatsApp catalogue" : "Open the Book now link for “Advent Devotions”"}</a></div>}
    </Section>

    <Section title="Categories">
      <p className="af-hint" style={{ marginTop: 0 }}>The Library and Books pages group books by category in this order. Use the arrows to reorder.</p>
      <div className="acats">{(form.categories || []).map((c, i, all) => <span key={c} className="acat">
        <button aria-label={"Move " + c + " earlier"} disabled={i === 0} onClick={() => { const a = [...all]; a.splice(i - 1, 0, a.splice(i, 1)[0]); set("categories", a); }}><Icon name="left" /></button>
        {c} <span className="muted small">({inUse(c)})</span>
        <button aria-label={"Move " + c + " later"} disabled={i === all.length - 1} onClick={() => { const a = [...all]; a.splice(i + 1, 0, a.splice(i, 1)[0]); set("categories", a); }}><Icon name="right" /></button>
        <button aria-label={"Remove " + c} disabled={inUse(c) > 0} title={inUse(c) ? "Move its books to another category first" : "Remove"} onClick={() => set("categories", form.categories.filter(x => x !== c))}><Icon name="x" /></button></span>)}</div>
      <div style={{ display: "flex", gap: 8, marginTop: 10, maxWidth: 420 }}>
        <input className="ai" value={newCat} onChange={e => setNewCat(e.target.value)} onKeyDown={e => e.key === "Enter" && addCat()} placeholder="New category" maxLength={40} />
        <button className="abtn" onClick={addCat}><Icon name="plus" />Add</button>
      </div>
    </Section>

    <Section title="Site SEO (home page and defaults)">
      <Field label="Home page search title" count={form.seo.title} min={30} max={60}><Text value={form.seo.title} onChange={v => setSeo("title", v)} /></Field>
      <Field label="Home page meta description" count={form.seo.description} min={120} max={160}><Area value={form.seo.description} onChange={v => setSeo("description", v)} rows={3} /></Field>
      <Field label="Default social share image" hint="Used when a page has no image of its own. Best at 1200 × 630.">
        <ImageField value={form.seo.image} onChange={v => setSeo("image", v)} kind="social" folder="social" name="site" uploads={uploads} setUploads={setUploads} toast={toast} aspect="1200/630" />
      </Field>
    </Section>
  </div>;
}
