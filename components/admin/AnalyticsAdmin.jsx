import { useState, useMemo } from "react";
import { Icon } from "../ui";
import { Field, Section } from "./fields";
import { TRACKERS } from "../../lib/tracking";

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
    const id = val.trim().replace(/^.*content=["']?([^"'>\s]+).*$/i, "$1");
    if (!d.pattern.test(id)) { toast("That doesn’t look like a " + d.name + " " + d.field.toLowerCase() + " (e.g. " + d.placeholder + ")."); return; }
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
            <Field label={d.field} hint={d.help}>
              <div className="trk-input">
                <input className="ai" value={val} onChange={e => setVal(e.target.value)} placeholder={d.placeholder} autoFocus onKeyDown={e => e.key === "Enter" && saveOne(d)} />
                <button className="abtn primary" onClick={() => saveOne(d)} disabled={busy || !val.trim()}>Save &amp; activate</button>
                <button className="abtn ghost" onClick={() => setEditing(null)}>Cancel</button>
              </div>
            </Field>
          </div>}
        </div>;
      })}</div>
    </Section>)}

    <p className="af-hint">Changes go live in about 2 minutes. Once Google Analytics or Meta Pixel is active, the site also sends: <b>book_now_click</b> (with the book’s title and page), <b>whatsapp_click</b>, and <b>idea_read</b> (with the book’s title). You’ll find them under Events in those tools.</p>
  </div>;
}
