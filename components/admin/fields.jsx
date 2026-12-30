import { useState, useRef } from "react";
import { Icon } from "../ui";
import { Markdown, plainText } from "../site/Markdown";
import { assetUrl } from "../../data/books";
import { prepareImage, registerAsset } from "../../lib/admin/images";

export function Field({ label, hint, children, count, min, max, required }) {
  const n = typeof count === "string" ? count.length : null;
  const tone = n === null ? "" : n === 0 ? "" : (min && n < min) || (max && n > max) ? " warn" : " ok";
  return <div className="af">
    <div className="af-l"><span>{label}{required && <i className="req" aria-hidden="true"> *</i>}</span>
      {n !== null && <span className={"af-count" + tone}>{n}{max ? " / " + (min ? min + "–" : "") + max : ""}</span>}</div>
    {children}
    {hint && <div className="af-hint">{hint}</div>}
  </div>;
}

export const Text = ({ value, onChange, ...p }) =>
  <input className="ai" value={value ?? ""} onChange={e => onChange(e.target.value)} {...p} />;
export const Area = ({ value, onChange, rows = 3, ...p }) =>
  <textarea className="ai" rows={rows} value={value ?? ""} onChange={e => onChange(e.target.value)} {...p} />;
export const Select = ({ value, onChange, options, ...p }) =>
  <select className="ai" value={value ?? ""} onChange={e => onChange(e.target.value)} {...p}>
    {options.map(o => Array.isArray(o) ? <option key={o[0]} value={o[0]}>{o[1]}</option> : <option key={o} value={o}>{o}</option>)}
  </select>;

/* One item per line <-> array */
export function Lines({ value, onChange, rows = 3, ...p }) {
  const [raw, setRaw] = useState((value || []).join("\n"));
  return <textarea className="ai" rows={rows} value={raw} {...p}
    onChange={e => { setRaw(e.target.value); onChange(e.target.value.split("\n").map(s => s.trim()).filter(Boolean)); }} />;
}

/* Image upload. `uploads` collects files to save with the next commit. */
export function ImageField({ value, onChange, kind, folder, name, uploads, setUploads, toast, aspect = "auto", disabled, fallback, fallbackLabel }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const pick = async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    setBusy(true);
    try {
      const img = await prepareImage(f, kind);
      const file = (name || "image").replace(/[^a-z0-9-]/gi, "-").toLowerCase().slice(0, 50) + "-" + Date.now().toString(36) + "." + img.ext;
      const repoPath = "public/uploads/" + folder + "/" + file;
      registerAsset(repoPath, img.dataUrl);
      setUploads(u => ({ ...u, [repoPath]: { base64: img.base64, dataUrl: img.dataUrl } }));
      onChange("/uploads/" + folder + "/" + file);
      toast && toast("Image ready (" + Math.round(img.bytes / 1024) + " KB). Save to publish it.");
    } catch (err) { toast && toast(err.message || "Couldn’t read that image."); }
    setBusy(false);
  };
  return <div className="aimg">
    <div className="aimg-box" style={{ aspectRatio: aspect }}>
      {value ? <img src={assetUrl(value)} alt="" /> : fallback ? <><img src={assetUrl(fallback)} alt="" /><span className="aimg-tag">{fallbackLabel || "Default image"}</span></> : <span className="muted small"><Icon name="image" />No image</span>}
    </div>
    <div className="aimg-actions">
      <button type="button" className="abtn" disabled={busy || disabled} onClick={() => input.current.click()}>{busy ? "Preparing…" : value ? "Replace" : "Upload"}</button>
      {value && <button type="button" className="abtn ghost" disabled={disabled} onClick={() => onChange("")}>Remove</button>}
      <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={pick} />
    </div>
  </div>;
}

/* Markdown writing space with a formatting toolbar and live preview. */
export function MarkdownEditor({ value, onChange, rows = 16, uploads, setUploads, toast, folder = "blog", name, placeholder, compact, disabled }) {
  const ta = useRef(null);
  const file = useRef(null);
  const [tab, setTab] = useState("write");
  const wrap = (before, after = before, fallback = "text") => {
    const el = ta.current; const s = el.selectionStart, e = el.selectionEnd;
    const sel = value.slice(s, e) || fallback;
    const next = value.slice(0, s) + before + sel + after + value.slice(e);
    onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + before.length, s + before.length + sel.length); });
  };
  const line = prefix => {
    const el = ta.current; const s = el.selectionStart;
    const start = value.lastIndexOf("\n", s - 1) + 1;
    const next = value.slice(0, start) + prefix + value.slice(start);
    onChange(next);
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(s + prefix.length, s + prefix.length); });
  };
  const insert = text => {
    const el = ta.current; const s = el ? el.selectionStart : value.length;
    onChange(value.slice(0, s) + text + value.slice(s));
  };
  const link = () => {
    const el = ta.current; const s = el.selectionStart, e = el.selectionEnd;
    const sel = value.slice(s, e) || "link text";
    onChange(value.slice(0, s) + "[" + sel + "](https://)" + value.slice(e));
  };
  const pickImage = async e => {
    const f = e.target.files[0]; e.target.value = "";
    if (!f) return;
    try {
      const img = await prepareImage(f, "blog");
      const fname = (name || "post").replace(/[^a-z0-9-]/gi, "-").toLowerCase().slice(0, 40) + "-" + Date.now().toString(36) + "." + img.ext;
      const repoPath = "public/uploads/" + folder + "/" + fname;
      registerAsset(repoPath, img.dataUrl);
      setUploads(u => ({ ...u, [repoPath]: { base64: img.base64, dataUrl: img.dataUrl } }));
      insert("\n\n![Describe this image](/uploads/" + folder + "/" + fname + ")\n\n");
      toast && toast("Image added. Replace “Describe this image” with alt text for SEO.");
    } catch (err) { toast && toast(err.message); }
  };
  value = value || "";
  const words = plainText(value).split(" ").filter(Boolean).length;
  const tools = compact ? [
    ["B", "Bold", () => wrap("**")], ["I", "Italic", () => wrap("*")], ["🔗", "Link", link],
    ["•", "Bulleted list", () => line("- ")], ["1.", "Numbered list", () => line("1. ")], ["❝", "Quote", () => line("> ")]
  ] : [
    ["H2", "Heading", () => line("## ")], ["H3", "Subheading", () => line("### ")],
    ["B", "Bold", () => wrap("**")], ["I", "Italic", () => wrap("*")],
    ["🔗", "Link", link], ["•", "Bulleted list", () => line("- ")], ["1.", "Numbered list", () => line("1. ")],
    ["❝", "Quote", () => line("> ")], ["—", "Divider", () => insert("\n\n---\n\n")]
  ];
  return <div className={"md" + (compact ? " md-compact" : "")}>
    <div className="md-bar">
      <div className="md-tabs">
        <button type="button" className={tab === "write" ? "on" : ""} onClick={() => setTab("write")}>Write</button>
        <button type="button" className={tab === "preview" ? "on" : ""} onClick={() => setTab("preview")}>Preview</button>
      </div>
      {tab === "write" && <div className="md-tools">
        {tools.map(([t, l, fn]) => <button type="button" key={l} title={l} aria-label={l} onClick={fn}>{t}</button>)}
        {setUploads && <button type="button" title="Insert image" aria-label="Insert image" onClick={() => file.current.click()}><Icon name="image" /></button>}
        <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={pickImage} />
      </div>}
      <span className="md-count">{words} words</span>
    </div>
    {tab === "write"
      ? <textarea ref={ta} className="ai md-ta" rows={rows} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} disabled={disabled} />
      : <div className="md-preview">{value.trim() ? <Markdown source={value} /> : <p className="muted">Nothing to preview yet.</p>}</div>}
  </div>;
}

/* Rich text box for shorter writing (idea text, questions, prayers, page text):
   bold, italic, links, lists and quotes, with a preview. Saved as Markdown and
   shown formatted on the site. Names, titles and references stay plain fields. */
export function RichText({ value, onChange, rows = 3, placeholder, disabled }) {
  return <MarkdownEditor value={value} onChange={onChange} rows={rows} placeholder={placeholder} compact disabled={disabled} />;
}

export function Section({ title, children, aside }) {
  return <section className="asec">
    <div className="asec-h"><h2>{title}</h2>{aside}</div>
    {children}
  </section>;
}
