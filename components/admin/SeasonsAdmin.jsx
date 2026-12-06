import { useState } from "react";
import { Icon } from "../ui";
import { Field, Text } from "./fields";
import { SEASONS, customSeasons, nextDates } from "../../lib/seasons";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const fmt = d => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const pad = n => String(n).padStart(2, "0");
const split = s => { const m = /^(\d{1,2})-(\d{1,2})$/.exec(s || ""); return m ? [Number(m[1]), Number(m[2])] : [10, 1]; };
const slug = s => "c-" + s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30);

function DayMonth({ value, onChange, label }) {
  const [m, d] = split(value);
  const max = new Date(2024, m, 0).getDate();
  return <span className="dm" role="group" aria-label={label}>
    <select value={d} onChange={e => onChange(pad(m) + "-" + pad(e.target.value))} aria-label={label + " day"}>
      {Array.from({ length: max }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
    </select>
    <select value={m} onChange={e => { const nm = Number(e.target.value), nd = Math.min(d, new Date(2024, nm, 0).getDate()); onChange(pad(nm) + "-" + pad(nd)); }} aria-label={label + " month"}>
      {MONTHS.map((n, i) => <option key={i} value={i + 1}>{n}</option>)}
    </select>
  </span>;
}

/* Admin → Today's idea → Seasons: built-in church seasons with this year's
   dates, and your own yearly seasons (e.g. Harvest Festival). */
export function SeasonsAdmin({ ctx, books }) {
  const { content, toast, save } = ctx;
  const list = content.settings.seasons || [];
  const [edit, setEdit] = useState(null);       // { index (-1 = new), label, from, to }
  const [del, setDel] = useState(null);
  const [busy, setBusy] = useState(false);
  const ticked = id => books.filter(b => (b.seasons || []).includes(id));

  const persist = async (next, msg) => {
    setBusy(true);
    try {
      const cur = ctx.files["content/settings.json"] || content.settings;
      await save([{ path: "content/settings.json", json: { ...cur, seasons: next } }], msg);
      setEdit(null); setDel(null); toast(ctx.saveNote);
    } catch (e) { toast(e.message); }
    setBusy(false);
  };
  const submit = () => {
    const label = edit.label.trim();
    if (!label) { toast("Give the season a name."); return; }
    const id = edit.index >= 0 ? list[edit.index].id : slug(label);
    if (edit.index < 0 && (list.some(s => s.id === id) || SEASONS.some(s => s.label.toLowerCase() === label.toLowerCase()))) { toast("A season with that name already exists."); return; }
    const item = { id, label, from: edit.from, to: edit.to };
    const next = edit.index >= 0 ? list.map((s, i) => i === edit.index ? item : s) : [...list, item];
    persist(next, (edit.index >= 0 ? "Update" : "Add") + " season: " + label);
  };
  const remove = i => persist(list.filter((_, j) => j !== i), "Remove season: " + list[i].label);

  const row = (s, extra) => {
    const [a, b] = nextDates(s), on = a <= new Date() && b >= new Date(), bs = ticked(s.id);
    return <tr key={s.id} className={on ? "on" : ""}>
      <td><b>{s.label}</b>{on && <span className="dstat posted" style={{ margin: "0 0 0 8px" }}>Now</span>}<div className="muted small">{s.hint}</div></td>
      <td className="small">{fmt(a)} – {fmt(b)}</td>
      <td className="small">{bs.length ? bs.map(x => x.title).join(", ") : <span className="muted">No books ticked</span>}</td>
      <td className="small">{extra}</td>
    </tr>;
  };
  const custom = customSeasons(list);
  const hasHarvest = list.some(s => /harvest/i.test(s.label));

  return <div className="card seasons-card">
    <h2 style={{ marginTop: 0 }}>Seasons</h2>
    <p className="muted small">During a season the automatic idea comes from the books ticked for it (tick seasons on each book in Books). If a date is in two seasons, your own season is used first, then the shorter one. Seasons with no books ticked are skipped.</p>
    <div className="seasons-wrap"><table className="seasons-t">
      <thead><tr><th>Season</th><th>Dates</th><th>Books</th><th></th></tr></thead>
      <tbody>
        {SEASONS.map(s => row(s, <span className="muted">Automatic</span>))}
        {custom.map(s => { const i = list.findIndex(x => x.id === s.id); return row(s, del === i
          ? <span className="adel">Remove? <button className="abtn danger sm" disabled={busy} onClick={() => remove(i)}>Yes</button> <button className="abtn ghost sm" onClick={() => setDel(null)}>No</button></span>
          : <span style={{ display: "flex", gap: 6 }}><button className="abtn sm" onClick={() => setEdit({ index: i, ...list[i] })}><Icon name="pen" />Edit</button><button className="abtn ghost sm" onClick={() => setDel(i)} aria-label={"Remove " + s.label}><Icon name="x" /></button></span>); })}
      </tbody>
    </table></div>

    {edit ? <div className="season-form">
      <Field label="Name"><Text value={edit.label} onChange={v => setEdit({ ...edit, label: v })} placeholder="e.g. Harvest Festival" /></Field>
      <div className="agrid">
        <Field label="From"><DayMonth label="From" value={edit.from} onChange={v => setEdit({ ...edit, from: v })} /></Field>
        <Field label="To"><DayMonth label="To" value={edit.to} onChange={v => setEdit({ ...edit, to: v })} /></Field>
      </div>
      <p className="small muted" style={{ margin: 0 }}>Repeats every year. It can run over New Year (e.g. 28 December to 3 January).</p>
      <div style={{ display: "flex", gap: 8 }}>
        <button className="abtn primary" onClick={submit} disabled={busy}><Icon name="check" />{edit.index >= 0 ? "Save" : "Add season"}</button>
        <button className="abtn ghost" onClick={() => setEdit(null)} disabled={busy}>Cancel</button>
      </div>
    </div> : <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
      <button className="abtn" onClick={() => setEdit({ index: -1, label: "", from: "08-01", to: "08-31" })}><Icon name="plus" />Add your own season</button>
      {!hasHarvest && <button className="abtn ghost" onClick={() => setEdit({ index: -1, label: "Harvest Festival", from: "10-01", to: "10-31" })}><Icon name="plus" />Harvest Festival</button>}
    </div>}
  </div>;
}
