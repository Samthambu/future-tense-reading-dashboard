import { useState, useMemo } from "react";
import { Icon } from "../ui";
import { Field, Section } from "./fields";
import { TRACKERS, extractId, parseCustom } from "../../lib/tracking";

/* Admin → Analytics: paste the ID for each tracking tool, switch it on or off,
   edit or remove it. Saved in content/settings.json under "tracking". */
export function AnalyticsAdmin({ ctx }) {
  const { files, toast, save, content } = ctx;
  const original = (files["content/settings.json"] || {}).tracking || {};
  const [t, setT] = useState(() => JSON.parse(JSON.stringify(original)));
  const [editing, setEditing] = useState(null);
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(null);
  const initial = useMemo(() => JSON.stringify(original), []);
  const dirty = JSON.stringify(t) !== initial;
  const consent = t.consent !== false;

  const persist = async (next, msg) => {
    setBusy(true);
    try {
      const settings = { ...(files["content/settings.json"] || {}), tracking: next };
      await save([{ path: "content/settings.json", json: settings }], msg);
      setT(next); toast(ctx.saveNote);
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const startEdit = d => { setEditing(d.key); setVal((t[d.key] && t[d.key].id) || ""); setRemoving(null); };
  const saveOne = d => {
    const id = extractId(d, val);
    if (!id) { toast("Couldn’t find a " + d.name + " " + d.field.toLowerCase() + " in that (it looks like " + d.placeholder + "). Paste the ID or the tool’s full code."); return; }
    setEditing(null);
    persist({ ...t, [d.key]: { id, enabled: true } }, (t[d.key] ? "Update " : "Add ") + d.name);
  };
  const toggle = d => persist({ ...t, [d.key]: { ...t[d.key], enabled: !t[d.key].enabled } }, (t[d.key].enabled ? "Turn off " : "Turn on ") + d.name);
  const remove = d => { const n = { ...t }; delete n[d.key]; setRemoving(null); persist(n, "Remove " + d.name); };
  const groups = [...new Set(TRACKERS.map(d => d.group))];
  const activeCount = TRACKERS.filter(d => t[d.key] && t[d.key].enabled).length;

  return <div>
    <div className="ahead"><div><h1>Analytics</h1><p className="muted">Connect Google, Meta and Microsoft tools by pasting their ID. {activeCount ? activeCount + " active." : "None active yet."}</p></div></div>

    <Section title="Visitor consent">
      <label className="acheck" style={{ alignItems: "flex-start" }}>
        <input type="checkbox" checked={consent} disabled={busy} onChange={() => persist({ ...t, consent: !consent }, consent ? "Turn off cookie consent banner" : "Turn on cookie consent banner")} />
        <span><b>Ask visitors before tracking</b> (recommended)<br /><span className="small muted">Shows a small Accept / Decline banner. Analytics, Pixel and Clarity load only after a visitor accepts. Verification codes always apply, since they don’t track anyone.</span></span>
      </label>
    </Section>

    {groups.map(g => <Section key={g} title={g}>
      <div className="alist">{TRACKERS.filter(d => d.group === g).map(d => {
        const cur = t[d.key];
        const on = cur && cur.enabled;
        return <div key={d.key} className="trk">
          <div className="trk-row">
            <div className="arow-main">
              <b>{d.name}</b>
              <span className="small muted">{cur ? d.field + ": " : "Not connected"}{cur && <code>{cur.id}</code>}</span>
            </div>
            {cur && <span className={"abadge " + (on ? "s-available" : "s-draft")}>{on ? "Active" : "Off"}</span>}
            {cur && editing !== d.key && <>
              <button className="abtn ghost sm" onClick={() => toggle(d)} disabled={busy}>{on ? "Turn off" : "Turn on"}</button>
              <button className="abtn ghost sm" onClick={() => startEdit(d)} disabled={busy}><Icon name="pen" />Edit</button>
              {removing === d.key
                ? <><button className="abtn danger sm" onClick={() => remove(d)} disabled={busy}>Remove</button><button className="abtn ghost sm" onClick={() => setRemoving(null)}>Cancel</button></>
                : <button className="iconbtn sm" onClick={() => setRemoving(d.key)} aria-label={"Remove " + d.name}><Icon name="trash" /></button>}
            </>}
            {!cur && editing !== d.key && <button className="abtn sm" onClick={() => startEdit(d)} disabled={busy}><Icon name="plus" />Add</button>}
          </div>
          {editing === d.key && <div className="trk-edit">
            <Field label={d.field + " or code"} hint={<>{d.help} <b>Or paste the full code snippet</b> the tool gives you; the {d.field.toLowerCase()} is found in it automatically.</>}>
              <div className="trk-input">
                <textarea className="ai trk-ta" rows={val.length > 60 || val.includes("\n") ? 6 : 1} value={val} onChange={e => setVal(e.target.value)} placeholder={d.placeholder + "   or paste the code"} autoFocus onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey && !val.includes("<")) { e.preventDefault(); saveOne(d); } }} />
                <button className="abtn primary" onClick={() => saveOne(d)} disabled={busy || !val.trim()}>Save &amp; activate</button>
                <button className="abtn ghost" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </Field>
          </div>}
        </div>;
      })}</div>
    </Section>)}

    <CustomCode t={t} persist={persist} busy={busy} toast={toast} />

    <p className="af-hint">Changes go live in about 2 minutes. Once Google Analytics or Meta Pixel is active, the site also sends: <b>book_now_click</b> (with the book’s title and page), <b>whatsapp_click</b>, and <b>idea_read</b> (with the book’s title). You’ll find them under Events in those tools.</p>
  </div>;
}

/* Any other tool: paste its code snippet as it is. */
function CustomCode({ t, persist, busy, toast }) {
  const list = t.custom || [];
  const [edit, setEdit] = useState(null); // index, or "new"
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [removing, setRemoving] = useState(null);
  const open = i => { setEdit(i); setRemoving(null); const c = i === "new" ? { name: "", code: "" } : list[i]; setName(c.name); setCode(c.code); };
  const saveIt = () => {
    const p = parseCustom(code);
    if (!name.trim()) { toast("Give this code a name, e.g. “LinkedIn Insight Tag”."); return; }
    if (!p.inline.length && !p.src.length) { toast("Couldn’t find any <script> in that code. Paste the full snippet, including the <script> tags."); return; }
    const item = { name: name.trim(), code: code.trim(), enabled: true };
    const next = edit === "new" ? [...list, item] : list.map((c, i) => i === edit ? { ...c, ...item } : c);
    setEdit(null);
    persist({ ...t, custom: next }, (edit === "new" ? "Add" : "Update") + " custom code: " + item.name);
  };
  const toggle = i => persist({ ...t, custom: list.map((c, j) => j === i ? { ...c, enabled: !c.enabled } : c) }, (list[i].enabled ? "Turn off" : "Turn on") + " custom code: " + list[i].name);
  const remove = i => { setRemoving(null); persist({ ...t, custom: list.filter((_, j) => j !== i) }, "Remove custom code: " + list[i].name); };
  const editor = <div className="trk-edit">
    <Field label="Name"><input className="ai" value={name} onChange={e => setName(e.target.value)} placeholder="e.g. LinkedIn Insight Tag" /></Field>
    <Field label="Code" hint="Paste the snippet exactly as the tool gives it, including the <script> tags. It loads on every public page (after the visitor accepts, if consent is on), never in the admin.">
      <textarea className="ai trk-ta" rows={8} value={code} onChange={e => setCode(e.target.value)} placeholder={"<script>\n  …\n</script>"} spellCheck={false} />
    </Field>
    <div className="trk-input"><button className="abtn primary" onClick={saveIt} disabled={busy}>Save &amp; activate</button><button className="abtn ghost" onClick={() => setEdit(null)}>Cancel</button></div>
  </div>;
  return <Section title="Other tools (custom code)" aside={edit === null && <button className="abtn sm" onClick={() => open("new")} disabled={busy}><Icon name="plus" />Add code</button>}>
    <p className="af-hint" style={{ marginTop: 0 }}>For any tool not listed above (LinkedIn, Hotjar, TikTok and others). Only paste code from tools you trust: it runs on your public site.</p>
    <div className="alist">
      {list.map((c, i) => <div key={i} className="trk">
        <div className="trk-row">
          <div className="arow-main"><b>{c.name}</b><span className="small muted">{parseCustom(c.code).inline.length + parseCustom(c.code).src.length} script part(s)</span></div>
          <span className={"abadge " + (c.enabled ? "s-available" : "s-draft")}>{c.enabled ? "Active" : "Off"}</span>
          {edit !== i && <>
            <button className="abtn ghost sm" onClick={() => toggle(i)} disabled={busy}>{c.enabled ? "Turn off" : "Turn on"}</button>
            <button className="abtn ghost sm" onClick={() => open(i)} disabled={busy}><Icon name="pen" />Edit</button>
            {removing === i
              ? <><button className="abtn danger sm" onClick={() => remove(i)} disabled={busy}>Remove</button><button className="abtn ghost sm" onClick={() => setRemoving(null)}>Cancel</button></>
              : <button className="iconbtn sm" onClick={() => setRemoving(i)} aria-label={"Remove " + c.name}><Icon name="trash" /></button>}
          </>}
        </div>
        {edit === i && editor}
      </div>)}
      {edit === "new" && <div className="trk">{editor}</div>}
      {!list.length && edit !== "new" && <p className="small muted" style={{ margin: 0 }}>No custom code yet.</p>}
    </div>
  </Section>;
}
