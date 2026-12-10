import { useState, useMemo } from "react";
import { Icon } from "../ui";
import { Field, Text, Area, Lines, ImageField, Section } from "./fields";
import { href } from "../../lib/links";

/* Admin → Pages: the home page hero, Donate and About Me (content/pages.json). */
export function PagesAdmin({ ctx }) {
  const { files, toast, save } = ctx;
  const original = files["content/pages.json"] || {};
  const initial = useMemo(() => JSON.stringify(original), []);
  const [form, setForm] = useState(() => JSON.parse(JSON.stringify({ home: {}, donate: {}, about: {}, ...original })));
  const [uploads, setUploads] = useState({});
  const [busy, setBusy] = useState(false);
  const set = (page, k, v) => setForm(f => ({ ...f, [page]: { ...f[page], [k]: v } }));
  const dirty = JSON.stringify(form) !== initial;
  const H = form.home, D = form.donate, A = form.about;
  const urlOk = u => !u || /^https:\/\//i.test(u.trim());

  const doSave = async () => {
    if (!urlOk(D.url)) { toast("The Donate link must start with https://"); return; }
    if (!urlOk(A.moreUrl)) { toast("The Read more link must start with https://"); return; }
    setBusy(true);
    try {
      const used = JSON.stringify(form);
      await save([{ path: "content/pages.json", json: form },
        ...Object.entries(uploads).filter(([p]) => used.includes(p.replace(/^public/, ""))).map(([path, u]) => ({ path, ...u }))], "Update pages");
      toast(ctx.saveNote);
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const view = p => <a className="abtn ghost sm" href={href(p)} target="_blank" rel="noopener noreferrer"><Icon name="ext" />View</a>;

  return <div className="aedit">
    <div className="ahead sticky">
      <div><h1>Pages</h1><p className="muted">Home page heading, Donate and About Me.</p></div>
      <div className="ahead-actions"><button className="abtn primary" onClick={doSave} disabled={busy || !dirty}>{busy ? "Saving…" : "Save pages"}</button></div>
    </div>

    <Section title="Home page heading" aside={view("/")}>
      <div className="agrid">
        <Field label="Small line above"><Text value={H.eyebrow || ""} onChange={v => set("home", "eyebrow", v)} /></Field>
        <Field label="Headline"><Text value={H.title || ""} onChange={v => set("home", "title", v)} /></Field>
        <Field label="Text under the headline"><Text value={H.text || ""} onChange={v => set("home", "text", v)} /></Field>
        <Field label="Button" hint="Opens the Books page."><Text value={H.button || ""} onChange={v => set("home", "button", v)} /></Field>
      </div>
    </Section>

    <Section title="Donate page" aside={view("/donate/")}>
      <Field label="Donate button link" hint="Where both donate buttons go: a payment page, UPI link or WhatsApp chat. For WhatsApp, add ?text=… to start the chat with a message. Must start with https://">
        <Text value={D.url || ""} onChange={v => set("donate", "url", v.trim())} placeholder="https://…" />
      </Field>
      {!urlOk(D.url) && <div className="anote warn">This link must start with https://</div>}
      <div className="agrid">
        <Field label="Headline" hint="Words in CAPITALS (like WORD) are shown in gold."><Text value={D.title || ""} onChange={v => set("donate", "title", v)} /></Field>
        <Field label="Button text"><Text value={D.button || ""} onChange={v => set("donate", "button", v)} /></Field>
      </div>
      <Field label="Opening sentence"><Area rows={2} value={D.lead || ""} onChange={v => set("donate", "lead", v)} /></Field>
      <Field label="Paragraphs" hint="Leave an empty line between paragraphs."><Area rows={5} value={D.text || ""} onChange={v => set("donate", "text", v)} /></Field>
      <div className="agrid">
        <Field label="List heading"><Text value={D.giftTitle || ""} onChange={v => set("donate", "giftTitle", v)} /></Field>
        <Field label="Line under the heading"><Text value={D.giftLead || ""} onChange={v => set("donate", "giftLead", v)} /></Field>
      </div>
      <Field label="What gifts help with" hint="One per line. Shown as cards (four fit best)."><Lines rows={4} value={D.gifts || []} onChange={v => set("donate", "gifts", v)} /></Field>
      <div className="agrid">
        <Field label="Closing tagline"><Text value={D.closingTag || ""} onChange={v => set("donate", "closingTag", v)} /></Field>
        <Field label="Closing question"><Text value={D.closingQuestion || ""} onChange={v => set("donate", "closingQuestion", v)} /></Field>
      </div>
      <Field label="Closing sentence"><Area rows={2} value={D.closingText || ""} onChange={v => set("donate", "closingText", v)} /></Field>
    </Section>

    <Section title="About Me page" aside={view("/about/")}>
      <div className="agrid">
        <Field label="Photo" hint="Square photo works best. Shown in a circle. Leave empty to show initials.">
          <ImageField value={A.photo || ""} onChange={v => set("about", "photo", v)} kind="cover" folder="about" name="photo" uploads={uploads} setUploads={setUploads} toast={toast} aspect="1/1" />
        </Field>
        <div>
          <Field label="Name"><Text value={A.name || ""} onChange={v => set("about", "name", v)} /></Field>
          <Field label="Opening line"><Area rows={2} value={A.lead || ""} onChange={v => set("about", "lead", v)} /></Field>
        </div>
      </div>
      <Field label="About text" hint="Leave an empty line between paragraphs."><Area rows={3} value={A.text || ""} onChange={v => set("about", "text", v)} /></Field>
      <Field label="Interests" hint="One per line. Shown as small tags."><Lines rows={4} value={A.interests || []} onChange={v => set("about", "interests", v)} /></Field>
      <div className="agrid">
        <Field label="Quote label"><Text value={A.convictionLabel || ""} onChange={v => set("about", "convictionLabel", v)} /></Field>
        <Field label="Beliefs heading"><Text value={A.beliefsTitle || ""} onChange={v => set("about", "beliefsTitle", v)} /></Field>
      </div>
      <Field label="Quote"><Area rows={2} value={A.conviction || ""} onChange={v => set("about", "conviction", v)} /></Field>
      <Field label="Line under the beliefs heading" hint="Optional."><Text value={A.beliefsLead || ""} onChange={v => set("about", "beliefsLead", v)} /></Field>
      <Field label="Beliefs" hint="One per line. Shown as cards."><Lines rows={5} value={A.beliefs || []} onChange={v => set("about", "beliefs", v)} /></Field>
      <div className="agrid">
        <Field label="“Know more” heading"><Text value={A.moreTitle || ""} onChange={v => set("about", "moreTitle", v)} /></Field>
        <Field label="Button text"><Text value={A.moreButton || ""} onChange={v => set("about", "moreButton", v)} /></Field>
      </div>
      <Field label="“Know more” text"><Text value={A.moreText || ""} onChange={v => set("about", "moreText", v)} /></Field>
      <Field label="“Know more” link"><Text value={A.moreUrl || ""} onChange={v => set("about", "moreUrl", v.trim())} placeholder="https://…" /></Field>
    </Section>
  </div>;
}
